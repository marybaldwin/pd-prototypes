import { execSync } from 'child_process';
import { existsSync, readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import * as net from 'net';
import { GitHubOperations } from '../server/github.js';

const projectRoot = process.cwd();

interface CheckResult {
  name: string;
  passed: boolean;
  message: string;
  suggestion?: string;
}

const results: CheckResult[] = [];

function addCheck(result: CheckResult): void {
  results.push(result);
  const icon = result.passed ? '✅' : '❌';
  console.log(`${icon} ${result.name}: ${result.message}`);
  if (!result.passed && result.suggestion) {
    console.log(`   💡 ${result.suggestion}`);
  }
}

function checkPortWithLsof(port: number): boolean {
  // Returns true if port is AVAILABLE, false if port is IN USE
  try {
    // Use lsof to check if anything is listening on the port (more reliable)
    const result = execSync(`lsof -i :${port} -sTCP:LISTEN -t`, { 
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore'] // Suppress stderr
    }).trim();
    
    // If we got output, something is listening
    return result.length === 0; // Empty = available, has PID = in use
  } catch (err) {
    // lsof returns non-zero exit code if nothing found = port available
    return true;
  }
}

async function checkPort(port: number): Promise<boolean> {
  // Try lsof first (most reliable on Unix systems)
  try {
    return checkPortWithLsof(port);
  } catch {
    // Fallback to socket connection test if lsof fails
    return new Promise((resolve) => {
      const client = new net.Socket();
      let resolved = false;
      
      const finish = (available: boolean) => {
        if (!resolved) {
          resolved = true;
          client.destroy();
          resolve(available);
        }
      };
      
      client.setTimeout(1000);
      
      client.on('connect', () => {
        finish(false); // Port IN USE
      });
      
      client.on('error', (err: any) => {
        finish(err.code === 'ECONNREFUSED');
      });
      
      client.on('timeout', () => {
        finish(false);
      });
      
      client.connect({ port, host: '127.0.0.1' });
    });
  }
}

async function main() {
  console.log('\n🔍 Running health check...\n');
  console.log('📋 Core Requirements:\n');

  // 1. Check Node.js version
  const nodeVersion = process.version;
  const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
  const minVersion = 24;
  
  if (majorVersion >= minVersion) {
    addCheck({
      name: 'Node.js version',
      passed: true,
      message: `${nodeVersion} (>= ${minVersion})`
    });
  } else {
    addCheck({
      name: 'Node.js version',
      passed: false,
      message: `${nodeVersion} (need >= ${minVersion})`,
      suggestion: 'Install Volta: curl https://get.volta.sh | bash'
    });
  }

  // 2. Check npm
  try {
    const npmVersion = execSync('npm --version', { encoding: 'utf8' }).trim();
    addCheck({
      name: 'npm',
      passed: true,
      message: `v${npmVersion}`
    });
  } catch {
    addCheck({
      name: 'npm',
      passed: false,
      message: 'Not found',
      suggestion: 'npm should be installed with Node.js'
    });
  }

  // 3. Check Git
  try {
    const gitVersion = execSync('git --version', { encoding: 'utf8' }).trim();
    addCheck({
      name: 'Git',
      passed: true,
      message: gitVersion
    });
  } catch {
    addCheck({
      name: 'Git',
      passed: false,
      message: 'Not found',
      suggestion: 'Download from https://git-scm.com/downloads'
    });
  }

  // 4. Check node_modules
  const nodeModulesPath = join(projectRoot, 'node_modules');
  if (existsSync(nodeModulesPath)) {
    addCheck({
      name: 'Dependencies',
      passed: true,
      message: 'Installed'
    });
  } else {
    addCheck({
      name: 'Dependencies',
      passed: false,
      message: 'Not installed',
      suggestion: 'Run: npm install'
    });
  }

  // 5. Check Grafana icons (across all directories)
  const iconsBasePath = join(projectRoot, 'public', 'build', 'img', 'icons');
  const iconDirs = ['mono', 'solid', 'unicons', 'custom'];
  let totalIconCount = 0;
  
  for (const dir of iconDirs) {
    const dirPath = join(iconsBasePath, dir);
    if (existsSync(dirPath)) {
      const count = readdirSync(dirPath).filter(f => f.endsWith('.svg')).length;
      totalIconCount += count;
    }
  }
  
  if (totalIconCount > 100) {
    addCheck({
      name: 'Grafana icons',
      passed: true,
      message: `${totalIconCount} icons downloaded`
    });
  } else if (totalIconCount > 0) {
    addCheck({
      name: 'Grafana icons',
      passed: false,
      message: `Only ${totalIconCount} icons found (incomplete)`,
      suggestion: 'Run: npm run sync-icons'
    });
  } else {
    addCheck({
      name: 'Grafana icons',
      passed: false,
      message: 'Not downloaded',
      suggestion: 'Run: npm run sync-icons'
    });
  }

  // 6. Check fonts
  const fontsPath = join(projectRoot, 'public', 'fonts', 'inter');
  if (existsSync(fontsPath)) {
    const fontCount = readdirSync(fontsPath).filter(f => f.endsWith('.woff2')).length;
    if (fontCount > 0) {
      addCheck({
        name: 'Fonts',
        passed: true,
        message: `${fontCount} fonts downloaded`
      });
    } else {
      addCheck({
        name: 'Fonts',
        passed: false,
        message: 'Not downloaded',
        suggestion: 'Run: npm run download-fonts'
      });
    }
  } else {
    addCheck({
      name: 'Fonts',
      passed: false,
      message: 'Not downloaded',
      suggestion: 'Run: npm run download-fonts'
    });
  }

  // 7. Check GitHub token
  const envPath = join(projectRoot, '.env.local');
  if (existsSync(envPath)) {
    const envContent = readFileSync(envPath, 'utf8');
    const tokenMatch = envContent.match(/GITHUB_TOKEN=(.+)/);
    if (tokenMatch) {
      const token = tokenMatch[1].trim();
      
      // Try to validate token and get username
      try {
        const github = new GitHubOperations({
          token,
          owner: 'grafana',
          repo: 'grafana'
        });
        const validation = await github.validateToken();
        
        if (validation.valid && validation.username) {
          addCheck({
            name: 'GitHub token',
            passed: true,
            message: `Configured (${validation.username})`
          });
        } else {
          addCheck({
            name: 'GitHub token',
            passed: false,
            message: 'Invalid token',
            suggestion: 'Run "npm start" and follow the setup wizard to reconfigure'
          });
        }
      } catch (error) {
        // If validation fails, still show token is configured but couldn't validate
        addCheck({
          name: 'GitHub token',
          passed: true,
          message: 'Configured (validation failed)'
        });
      }
    } else {
      addCheck({
        name: 'GitHub token',
        passed: false,
        message: 'Not configured',
        suggestion: 'Run "npm start" and follow the setup wizard'
      });
    }
  } else {
    addCheck({
      name: 'GitHub token',
      passed: false,
      message: 'Not configured',
      suggestion: 'Run "npm start" and follow the setup wizard'
    });
  }

  // 8. Check ports and detect if dev server is running
  const port5200Available = await checkPort(5200);
  const port3200Available = await checkPort(3200);
  
  // Detect various server states
  const bothInUse = !port5200Available && !port3200Available;
  const onlyBackendInUse = port5200Available && !port3200Available;
  const onlyFrontendInUse = !port5200Available && port3200Available;
  const devServerRunning = bothInUse; // Track if server is already running
  
  if (bothInUse) {
    // Both ports in use - dev server is running (THIS IS GOOD!)
    console.log('\n✅ Port 5200 (frontend): Running');
    console.log('✅ Port 3200 (backend): Running');
    // Don't add checks - server already running is fine
  } else if (onlyBackendInUse) {
    // Only backend running - this is a PROBLEM
    console.log('\n⚠️  Partial server state detected:\n');
    addCheck({
      name: 'Port 5200 (frontend)',
      passed: false,
      message: 'Vite not running',
      suggestion: 'Check terminal for Vite errors or wait if it\'s still starting'
    });
    console.log('✅ Port 3200 (backend): Running\n');
  } else if (onlyFrontendInUse) {
    // Only frontend running - also a PROBLEM
    console.log('\n⚠️  Partial server state detected:\n');
    console.log('✅ Port 5200 (frontend): Running');
    addCheck({
      name: 'Port 3200 (backend)',
      passed: false,
      message: 'Backend not running',
      suggestion: 'Check terminal for backend errors'
    });
  } else {
    // Both ports available - ready to start server (THIS IS GOOD!)
    addCheck({
      name: 'Port 5200 (frontend)',
      passed: true,
      message: 'Available'
    });
    addCheck({
      name: 'Port 3200 (backend)',
      passed: true,
      message: 'Available'
    });
  }

  // Optional Features Section
  console.log('\n🔧 Optional Features:\n');

  // 9. Check if Volta is available
  try {
    const voltaVersion = execSync('volta --version', { encoding: 'utf8' }).trim();
    console.log(`✅ Volta: v${voltaVersion} (recommended)`);
  } catch {
    console.log(`ℹ️  Volta: Not installed (optional)`);
  }

  // 10. Check Claude CLI (optional - for MCP status)
  try {
    const claudeVersion = execSync('claude --version', { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] }).trim();
    console.log(`✅ Claude CLI: ${claudeVersion}`);
  } catch {
    console.log(`ℹ️  Claude CLI: Not found (optional)`);
  }

  // 11. Check Cursor Agent CLI (optional - for MCP status)
  try {
    // Try to get version first
    try {
      const cursorVersion = execSync('cursor-agent --version', { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'], timeout: 1000 }).trim();
      console.log(`✅ Cursor Agent: ${cursorVersion}`);
    } catch {
      // If version fails, just check if it works
      execSync('cursor-agent mcp list', { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'], timeout: 2000 });
      console.log(`✅ Cursor Agent: Available`);
    }
  } catch {
    console.log(`ℹ️  Cursor Agent: Not available (optional)`);
  }

  // Summary
  const passedCount = results.filter(r => r.passed).length;
  const totalCount = results.length;
  
  console.log('\n' + '─'.repeat(50));
  
  if (passedCount === totalCount) {
    console.log('✅ All checks passed! You\'re ready to prototype.');
    
    // Context-aware next steps
    if (devServerRunning) {
      console.log('\n🌐 Your app is running at http://localhost:5200\n');
    } else {
      console.log('\n🚀 Run "npm start" to begin!\n');
    }
    process.exit(0);
  } else {
    const failedCount = totalCount - passedCount;
    console.log(`⚠️  ${failedCount} check(s) need attention.`);
    console.log('\n💡 Follow the suggestions above to resolve issues.\n');
    process.exit(1);
  }
}

main();
