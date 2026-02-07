# Prototyping

A CLI-first tool for building and sharing interactive Grafana UI prototypes. Develop locally and share live previews deployed to GitHub Pages.

## Quick Start

```bash
# 1. Install Volta (automatic Node version management) - one time only
curl https://get.volta.sh | bash
# ⚠️ Restart your terminal after this step

# 2. Install GitHub CLI and authenticate
brew install gh
gh auth login

# 3. Clone and setup
git clone https://github.com/grafana/pd-prototypes.git
cd pd-prototypes
npm install

# 4. Create your first prototype
npx prototype create my-dashboard

# 5. Start developing
npm run dev
# Opens at http://localhost:5200
```

**Having issues?** Run `npm run doctor` to diagnose problems.

## CLI Reference

| Command | Description |
|---------|-------------|
| `npx prototype create <name>` | Create new prototype branch |
| `npx prototype list` | List your prototypes |
| `npx prototype list --all` | List all prototypes |
| `npx prototype list --user <query>` | Find prototypes by name, username, or email |
| `npx prototype list --filter <keyword>` | Filter prototypes by keyword |
| `npx prototype switch [name]` | Switch to prototype (interactive picker if no name) |
| `npx prototype switch --all` | Interactive picker showing all prototypes |
| `npx prototype switch --user <query>` | Interactive picker filtered by user |
| `npx prototype status` | Show current branch, changes, deployment |
| `npx prototype publish` | Format, push, and create/update PR |
| `npx prototype delete <name>` | Delete prototype (confirms first, `--force` to skip) |
| `npx prototype fork <user/name>` | Fork a prototype with lineage tracking |
| `npx prototype update` | Pull latest kit from main |
| `npx prototype open` | Open preview URL in browser |
| `npx prototype --help` | Show all commands |

### Publishing with Metadata

```bash
npx prototype publish --tags "dashboard,nav" --description "Collapsible sidebar navigation"
```

Tags and description are stored in `prototype.json` and attached to the PR.

### Finding Prototypes

The `--user` flag searches across GitHub username, git author name, and email:

```bash
npx prototype list --user alice          # matches by name or username
npx prototype list --user grafana.com    # matches by email domain
npx prototype switch --user alice        # interactive picker filtered to Alice
```

## Project Structure

```
src/prototype/     # ✏️ Your code goes here - safe to edit
scripts/           # CLI tool and build scripts
prompts/           # AI agent guidelines
prototype.json     # ✏️ Your prototype metadata (name, description, tags)
```

## AI Agent Setup

This project includes configuration for AI coding assistants:

- **Prompts** (`prompts/`) - Project-specific coding guidelines
- **AGENTS.md** - CLI commands and workflow guidance for AI agents
- **Slash commands** (`commands/`) - Shared between Cursor and Claude Code. Available: `/create`, `/list`, `/status`, `/publish`, `/fork`, `/doctor`
- **MCP servers** - Pre-configured for Figma, Grafana UI components, and [Agentation](https://agentation.dev/) (AI feedback annotations). Auto-discovered by Cursor and Claude Code — no extra setup required.
- **Agentation** - Dev-only annotation toolbar. Click any element to leave feedback for your AI agent. With MCP, the agent sees annotations in real-time — no copy-paste needed. Excluded from production builds.

---

<details>
<summary>Developing (project infrastructure)</summary>

## Core Commands

```bash
npm run dev           # Start Vite dev server
npm run ci            # Run all checks (lint + typecheck + test)
npm run doctor        # Diagnose setup issues
```

## Code Quality

### Automatic (Pre-push Hook)
On non-prototype branches, code is automatically formatted and linted before pushing:
- Biome formats and checks your code
- If issues are found, they're auto-fixed and push is blocked
- Review the changes, then commit and push again

**Prototype branches skip this** for fast iteration.

### Manual Checks
```bash
npm run lint          # Check for issues
npm run lint:fix      # Auto-fix issues
npm run format:fix    # Auto-format code
npm run typecheck     # Type-check TypeScript
```

## Testing

```bash
npm test              # Watch mode
npm test -- --run     # Run once
npm run test:coverage # Coverage report
```

</details>
