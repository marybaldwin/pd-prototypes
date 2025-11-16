import { writeFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface PrototypeMetadata {
  name: string;
  buildTime: string;
  branch?: string;
  username?: string;
}

// Get prototype info from environment variable (set by CI) or git branch
const getPrototypeInfo = (): { name: string; username?: string } => {
  // CI can set PROTOTYPE_NAME env var (highest priority)
  if (process.env.PROTOTYPE_NAME) {
    return { 
      name: process.env.PROTOTYPE_NAME,
      username: process.env.USERNAME // CI can also set USERNAME
    };
  }
  
  // Fallback: try to extract from git branch
  try {
    const branch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
    
    // If main/master/develop, return template
    if (['main', 'master', 'develop', 'development'].includes(branch)) {
      return { name: 'template' };
    }
    
    // Check for prototype branch pattern: {username}__{prototype-name}
    // e.g. "ma__my-prototype" -> name: "my-prototype", username: "ma"
    if (branch.includes('__')) {
      const parts = branch.split('__');
      return {
        name: parts.slice(1).join('__'), // Everything after the first __
        username: parts[0] // First part is username
      };
    }
    
    // Regular branches: return full name
    // e.g. "ma/fixing-broken-things" -> "ma/fixing-broken-things"
    return { name: branch };
  } catch {
    return { name: 'template' };
  }
};

const info = getPrototypeInfo();
const metadata: PrototypeMetadata = {
  name: info.name,
  buildTime: new Date().toISOString(),
  branch: process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME || undefined,
  username: info.username,
};

const outputPath = join(__dirname, '..', 'public', 'metadata.json');
writeFileSync(outputPath, JSON.stringify(metadata, null, 2));

console.log(`✓ Generated metadata: ${metadata.name}`);
