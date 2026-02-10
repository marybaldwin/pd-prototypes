# Prototyping

An AI-centric tool for building and sharing interactive Grafana prototypes. Develop locally and share live previews deployed to GitHub Pages.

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

## Skins

Prototypes have a **skin** that determines the component kit and styling rules:

| Skin | What you get | Create with |
|------|-------------|-------------|
| **default** | `@grafana/ui` components, `useStyles2()`, Grafana theme tokens, `@grafana/ui` icons | `npx prototype create <name>` |
| **lofi** | `@/lofi` wireframe components, `lucide-react` icons, inline styles, `motion/react` animations | `npx prototype create <name> --lofi` |

Lo-fi prototypes use a wireframe aesthetic (dashed borders, light background, no Grafana theming) for communicating concepts and layout ideas without visual polish. Motion is included by default for transitions and interaction feedback.

## CLI Reference

### Create & Manage

| Command | Description |
|---------|-------------|
| `npx prototype create <name>` | Create new prototype branch |
| `npx prototype create <name> --lofi` | Create lo-fi wireframe prototype |
| `npx prototype fork <user/name>` | Fork a prototype with lineage tracking |
| `npx prototype delete <name>` | Delete prototype (confirms first, `--force` to skip) |

### Browse & Find

| Command | Description |
|---------|-------------|
| `npx prototype list` | List your prototypes |
| `npx prototype list --all` | List all prototypes |
| `npx prototype list --user <query>` | Find by name, username, or email |
| `npx prototype list --filter <keyword>` | Filter by keyword |
| `npx prototype switch [name]` | Switch to prototype (interactive picker if no name) |
| `npx prototype switch --all` | Interactive picker showing all prototypes |
| `npx prototype switch --user <query>` | Interactive picker filtered by user |
| `npx prototype switch --filter <keyword>` | Interactive picker filtered by keyword |

### Develop

| Command | Description |
|---------|-------------|
| `npx prototype status` | Show current branch, changes, deployment |
| `npx prototype update` | Pull latest kit from main |

### Share

| Command | Description |
|---------|-------------|
| `npx prototype publish` | Format, push, and create/update PR |
| `npx prototype publish --tags "a,b"` | Publish with tags for discovery |
| `npx prototype publish --description "..."` | Publish with description (attached to PR) |
| `npx prototype open` | Open preview URL in browser |

## AI Agent Setup

This project includes configuration for AI coding assistants:

- **AGENTS.md** - CLI commands and workflow guidance for AI agents
- **Prompts** (`prompts/`) - Project-specific coding guidelines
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
