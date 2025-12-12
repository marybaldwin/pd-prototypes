# Prototyping

A local prototyping setup to quickly build and share interactive prototypes. Develop locally and share live previews deployed to GitHub Pages with a single click.

## ⚡ Quick Start (2 Minutes)

**New here? Copy-paste these commands:**

```bash
# 1. Install Volta (automatic Node version management) - one time only
curl https://get.volta.sh | bash
# ⚠️ Restart your terminal after this step

# 2. Clone and setup
git clone https://github.com/grafana/pd-prototypes.git
cd pd-prototypes
npm install

# 3. Start developing
npm start
# Opens at http://localhost:5200
```
---

**First time?** The app will guide you through creating a GitHub token (takes 30 seconds). When creating a token, make sure to authorize it for use in the `grafana` org. Then copy/paste it in your locally-running app.

<img src="./img/authorize_pat.png" width=450 />

---

**Having issues?** Run `npm run doctor` to diagnose problems.

## Project Structure

**Tip**: Edit files in `src/prototype/` for your prototypes. The rest is infrastructure.

```
src/prototype/     # ✏️ Your code goes here - safe to edit
src/overlay/       # 🔒 Infrastructure - sharing controls
server/            # 🔒 Infrastructure - backend API
```

## AI Agent Setup

This project includes preloaded configuration for AI coding assistants:

- **Prompts** (`prompts/`) - Project-specific coding guidelines and best practices (read by both `CLAUDE.md` and `AGENTS.md`)
- **Claude/Cursor** - Configured with MCP (Model Context Protocol) servers
  - `.claude/settings.json` - Claude Code configuration
  - `.cursor/mcp.json` - Cursor IDE configuration
  - `.mcp.json` - Shared MCP server definitions

**MCP Servers** (when set up) provide AI agents with real-time access to Figma resources, Grafana UI components, documentation, and design tokens. No additional setup required—should work automatically if you use Claude Code or Cursor.

---

<details>
<summary>Developing (project infrastructure)</summary>

## Core Commands

```bash
npm start             # Start dev server (Vite + backend)
npm run ci            # Run all checks (lint + typecheck + test)
npm run doctor        # Diagnose setup issues
```

## Code Quality

### Automatic (Pre-push Hook)
On non-prototype branches (branches not starting with `p/`), code is automatically formatted and linted before pushing:
- ✅ Biome formats and checks your code
- ⚠️ If issues are found, they're auto-fixed and push is blocked
- 📝 Review the changes, then commit and push again

**Prototype branches skip this** for fast iteration.

### Manual Checks
```bash
npm run lint          # Check for issues (formatting, linting, import sorting)
npm run lint:fix      # Auto-fix issues
npm run format:fix    # Auto-format code
npm run typecheck     # Type-check TypeScript
```

## Testing

```bash
npm test              # Watch mode (re-runs on changes)
npm test -- --run     # Run once
npm run test:coverage # Generate coverage report
```

Tests use **Vitest** with:
- **Backend tests** (`server/**/*.test.ts`) - Node.js environment
- **Frontend tests** (`src/**/*.test.{ts,tsx}`) - jsdom environment

## CI Pipeline

Every PR automatically runs:
1. ✅ **Lint** - Biome checks
2. ✅ **Typecheck** - TypeScript validation  
3. ✅ **Test** - Full test suite

All must pass before merging. Run `npm run ci` locally to verify before pushing.

</details>
