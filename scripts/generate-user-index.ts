#!/usr/bin/env node
/**
 * Generates an index.html page for a user that lists all their prototypes
 * Usage: tsx scripts/generate-user-index.ts <username> <owner/repo>
 */

import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

const username = process.argv[2];
const repository = process.argv[3];

if (!username || !repository) {
  console.error('Usage: tsx scripts/generate-user-index.ts <username> <owner/repo>');
  process.exit(1);
}

const [repoOwner, repoName] = repository.split('/');
if (!repoOwner || !repoName) {
  console.error('Invalid repository format. Expected: owner/repo');
  process.exit(1);
}

interface Prototype {
  name: string;
  url: string;
  lastModified?: string;
}

/**
 * Fetches list of prototypes for a user from gh-pages branch
 */
function getPrototypes(): Prototype[] {
  try {
    // Check if gh-pages branch exists locally
    execSync('git fetch origin gh-pages:gh-pages 2>/dev/null || true', { stdio: 'pipe' });
    
    // List directories in username folder on gh-pages
    const result = execSync(
      `git ls-tree -d --name-only gh-pages:${username}/ 2>/dev/null || echo ""`,
      { encoding: 'utf-8', stdio: 'pipe' }
    );
    
    const prototypes = result
      .split('\n')
      .filter(Boolean)
      .map((name) => ({
        name,
        url: `https://${repoOwner}.github.io/${repoName}/${username}/${name}/`,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    
    return prototypes;
  } catch (error) {
    // No prototypes yet or gh-pages doesn't exist
    console.log('No existing prototypes found (this might be the first one)');
    return [];
  }
}

/**
 * Generates HTML for the user index page
 */
function generateHTML(prototypes: Prototype[]): string {
  const prototypesList = prototypes.length > 0
    ? prototypes
        .map(
          (p) => `
        <li class="prototype-item">
          <a href="${p.url}" class="prototype-link">
            <span class="prototype-name">${escapeHtml(p.name)}</span>
            <svg class="arrow-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M6 4L10 8L6 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </a>
        </li>`
        )
        .join('')
    : '<li class="empty-state">No prototypes yet. Create your first prototype to see it listed here.</li>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Prototypes by ${escapeHtml(username)}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.5;
      color: #1f1f1f;
      background: #f7f8fa;
      padding: 24px;
    }
    
    .container {
      max-width: 800px;
      margin: 0 auto;
    }
    
    .header {
      background: white;
      padding: 32px;
      border-radius: 8px;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
      margin-bottom: 24px;
    }
    
    h1 {
      font-size: 28px;
      font-weight: 500;
      color: #1f1f1f;
      margin-bottom: 8px;
    }
    
    .subtitle {
      font-size: 14px;
      color: #6e6e6e;
    }
    
    .prototypes-list {
      background: white;
      border-radius: 8px;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
      overflow: hidden;
    }
    
    ul {
      list-style: none;
    }
    
    .prototype-item {
      border-bottom: 1px solid #e8e9ed;
    }
    
    .prototype-item:last-child {
      border-bottom: none;
    }
    
    .prototype-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 24px;
      text-decoration: none;
      color: #1f1f1f;
      transition: background-color 150ms ease-in-out;
    }
    
    .prototype-link:hover {
      background-color: #f7f8fa;
    }
    
    .prototype-link:focus-visible {
      outline: 2px solid #3871dc;
      outline-offset: -2px;
    }
    
    .prototype-name {
      font-size: 14px;
      font-weight: 500;
    }
    
    .arrow-icon {
      color: #6e6e6e;
      flex-shrink: 0;
    }
    
    .empty-state {
      padding: 48px 24px;
      text-align: center;
      color: #6e6e6e;
      font-size: 14px;
    }
    
    .footer {
      margin-top: 24px;
      text-align: center;
      font-size: 12px;
      color: #8e8e8e;
    }
    
    @media (max-width: 544px) {
      body {
        padding: 16px;
      }
      
      .header {
        padding: 24px;
      }
      
      h1 {
        font-size: 24px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Prototypes by ${escapeHtml(username)}</h1>
      <p class="subtitle">Interactive prototypes and demos</p>
    </div>
    
    <div class="prototypes-list">
      <ul>
        ${prototypesList}
      </ul>
    </div>
    
    <div class="footer">
      Generated ${new Date().toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })}
    </div>
  </div>
</body>
</html>
`;
}

/**
 * Escapes HTML to prevent XSS
 */
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

/**
 * Main execution
 */
function main() {
  console.log(`Generating index page for user: ${username}`);
  
  const prototypes = getPrototypes();
  console.log(`Found ${prototypes.length} prototype(s)`);
  
  const html = generateHTML(prototypes);
  
  // Create output directory
  const outputDir = path.join(process.cwd(), 'dist-user-index');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  // Write index.html
  const outputPath = path.join(outputDir, 'index.html');
  fs.writeFileSync(outputPath, html);
  
  console.log(`✓ Generated user index at: ${outputPath}`);
  console.log(`  Will be deployed to: https://${repoOwner}.github.io/${repoName}/${username}/`);
}

main();
