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
}

// Get prototype name from environment variable (set by CI) or git branch
const getPrototypeName = (): string => {
  // CI can set PROTOTYPE_NAME env var (highest priority)
  if (process.env.PROTOTYPE_NAME) {
    return process.env.PROTOTYPE_NAME;
  }
  
  // Fallback: try to extract from git branch
  try {
    const branch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
    
    // If main/master/develop, return template
    if (['main', 'master', 'develop', 'development'].includes(branch)) {
      return 'template';
    }
    
    // Check for prototype branch pattern: {username}__{prototype-name}
    // e.g. "ma__my-prototype" -> "my-prototype"
    if (branch.includes('__')) {
      const parts = branch.split('__');
      return parts.slice(1).join('__'); // Everything after the first __
    }
    
    // Regular branches: return full name
    // e.g. "ma/fixing-broken-things" -> "ma/fixing-broken-things"
    return branch;
  } catch {
    return 'template';
  }
};

const metadata: PrototypeMetadata = {
  name: getPrototypeName(),
  buildTime: new Date().toISOString(),
  branch: process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME || undefined,
};

const outputPath = join(__dirname, '..', 'public', 'metadata.json');
writeFileSync(outputPath, JSON.stringify(metadata, null, 2));

console.log(`✓ Generated metadata: ${metadata.name}`);
