# Prototyping

A local prototyping setup to quickly build and share interactive prototypes. Develop locally and share live previews deployed to GitHub Pages with a single click.

## ⚡ Quick Start (2 Minutes)

**New here? Copy-paste these commands:**

```bash
# 1. Install Volta (automatic Node version management) - one time only
curl https://get.volta.sh | bash
# ⚠️ Restart your terminal after this step

# 2. Clone and setup
git clone https://github.com/<org>/<repo>.git
cd <repo>
npm install

# 3. Start developing
npm start
# Opens at http://localhost:5200
```

**First time?** The app will guide you through creating a GitHub token (takes 30 seconds).

**Having issues?** Run `npm run doctor` to diagnose problems.

---

<details>
<summary>📚 <strong>Full Documentation</strong> (click to expand)</summary>

## Features

- **Quick Setup**: One-time GitHub token configuration
- **Instant Sharing**: Create PR and deploy preview with one button
- **Isolated Deploys**: Each prototype gets its own URL path
- **Dev-Only Overlay**: Share controls only appear in development mode

## Prerequisites

- **Node.js 24+** and npm
  - **Recommended**: Use [Volta](https://volta.sh/) for automatic Node version management
    - Install: `curl https://get.volta.sh | bash`
    - Volta automatically uses the correct Node/npm versions from `package.json`
- **Git** installed locally
- **GitHub account** with repository access

## Quick Start

1. **Clone and Install**
   ```bash
   git clone https://github.com/<org>/<repo>.git
   cd <repo>
   npm install
   ```

2. **Start Development**
   ```bash
   npm run dev
   ```
   This starts both the Vite dev server (default localhost:5200) and the local backend (localhost:3200).

3. **Setup GitHub Token** (First Time Only)
   - The overlay will prompt you to create a GitHub Personal Access Token
   - Click "Create token" (opens pre-filled form with `repo` scope)
   - Copy the generated token and paste it in the overlay
   - Click "Save" to validate and store it

4. **Build Your Prototype**
   - Edit files in `src/prototype/` to create your prototype
   - All your prototype code lives in the safe-to-edit sandbox
   - Changes auto-reload in the browser

5. **Share Your Prototype**
   - Enter a prototype name (e.g., `onboarding-flow`)
   - Click "Share prototype"
   - The overlay shows your PR link and preview URL
   - Preview URL: `https://<org>.github.io/<repo>/<username>/<prototype-name>/`

## How It Works

1. **Sharing** creates a branch named `{username}__{prototype-name}`
2. **GitHub Actions** automatically builds and deploys to `gh-pages`
3. **Each prototype** gets deployed to `/{username}/{prototype-name}/`
4. **User index page** is automatically generated at `/{username}/` listing all your prototypes
5. **Updates** to the same prototype name update the existing PR and deployment

### User Index Pages

Each user automatically gets an index page listing all their prototypes:

- **Your index URL**: `https://<org>.github.io/<repo>/<username>/`
- **Automatically updated** whenever you deploy a new prototype
- **Lightweight design** with direct links to each prototype
- **Example**: If `alice` creates prototypes `onboarding-flow` and `dashboard-redesign`, visiting `https://<org>.github.io/<repo>/alice/` shows both prototypes with clickable links

## Project Structure

```
src/
├── prototype/        # ✏️  Safe-to-edit sandbox - Your prototype code goes here
│   ├── Prototype.tsx # Main prototype entry point - EDIT THIS!
│   ├── README.md     # Sandbox documentation
│   └── ...           # All your custom components
│
├── overlay/          # 🔒 Infrastructure - Sharing overlay
│   ├── PrototypeOverlay.tsx
│   ├── SetupWizard.tsx
│   ├── ShareForm.tsx
│   ├── dev-only.tsx  # Dev mode detection
│   └── api.ts
│
├── App.tsx           # 🔒 Infrastructure - Wrapper component
├── main.tsx          # 🔒 Infrastructure - App initialization
└── styles.css        # Global styles

server/               # 🔒 Infrastructure - Backend API
├── index.ts          # Express server with API endpoints
├── git.ts            # Git operations (branch, commit, push)
└── github.ts         # GitHub API (PR creation, validation)
```

**✏️  Safe to Edit** - Make all your changes here  
**🔒 Infrastructure** - Only edit if modifying the prototyping system itself

## Scripts

### Development
- `npm start` / `npm run dev` - Start both Vite and server in watch mode
- `npm run build` - Build production bundle
- `npm run preview` - Preview production build locally

### Code Quality
- `npm run ci` - Run all checks (lint, typecheck, test) - **run before pushing**
- `npm run lint` - Check code with Biome
- `npm run lint:fix` - Auto-fix linting issues
- `npm run format:fix` - Auto-format code
- `npm run typecheck` - Type-check frontend and backend
- `npm test` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage report

### Utilities
- `npm run doctor` - Diagnose setup and configuration issues
- `npm run sync-icons` - Sync Grafana icons and copy custom icons (runs automatically on install)

## Development Workflow

### Testing

This project uses **Vitest** for testing with separate environments for frontend and backend:

- **Backend tests** (Node.js environment): `server/**/*.test.ts`
- **Frontend tests** (jsdom environment): `src/**/*.test.{ts,tsx}`

```bash
npm test              # Watch mode (auto-runs on file changes)
npm test -- --run     # Run once
npm run test:server   # Backend tests only
npm run test:frontend # Frontend tests only
npm run test:coverage # Generate coverage report
```

### Code Quality Automation

**Pre-push Hook**: On non-prototype branches, Biome automatically formats and lints your code before pushing. If issues are found, they're auto-fixed and the push is blocked to let you review the changes.

**Prototype branches** (branches with `__` in the name) skip the hook for fast iteration.

**CI Pipeline**: Every PR runs:
- ✅ Lint check (Biome)
- ✅ Type check (TypeScript)
- ✅ Test suite (Vitest)

All checks must pass before merging.

### Manual Quality Checks

Before pushing to non-prototype branches:
```bash
npm run ci  # Runs lint, typecheck, and tests
```

## Icon Management

Grafana icons are **downloaded automatically** during `npm install` and are **not committed to git**. This approach:

- **Reduces repository size** by treating icons as dependencies (like `node_modules`)
- **Always fetches the latest icons** from the official Grafana repository
- **Speeds up branching and cloning** since icons aren't duplicated across prototype branches

### Local Development

Icons are stored in `public/build/img/icons/` (served at `/build/img/icons/`) and are automatically synced:
- During `npm install` (via postinstall hook)
- On-demand via `npm run sync-icons`

### Production Deployment

Icons are **shared across all prototypes** to reduce duplication:

- **Shared assets workflow** deploys icons once to `/build/img/icons/` at the root of GitHub Pages
- **Prototype builds** reference the shared icons via absolute paths
- **Benefit**: ~1,462 icons (~5-10MB) deployed once instead of per-prototype

The shared assets workflow (`deploy-shared-assets.yml`) runs:
- Automatically on pushes to `main` branch
- Manually via "Actions" → "Deploy Shared Assets" → "Run workflow"

**First-time setup**: Run the shared assets workflow once before deploying prototypes.

### Prototype-Specific Custom Icons

Add your own custom icons that are specific to YOUR prototype:

1. Place SVG files in `public/custom-icons/`
2. For local dev: Run `npm run sync-icons` to make them available
3. Use them in components: `<Icon name="my-custom-icon" />`

**How it works:**
- **Grafana's ~1,462 icons** → Shared at root (all prototypes use these)
- **Your custom icons** → Bundled only with your prototype

Custom icons are:
- Committed to git (safe in your prototype branch)
- Automatically bundled in your prototype's deployment
- Won't conflict with other prototypes' custom icons
- Grafana's shared icons are still available to your prototype

See `public/custom-icons/README.md` for details.

## Branch Naming Convention

All prototype branches follow the pattern: `{github-username}__{prototype-name}`

Example: `alice__onboarding-flow`

## Security Notes

- GitHub tokens are stored in `.env.local` (gitignored)
- Tokens require `repo` scope for creating branches and PRs
- Never commit `.env.local` to version control
- Tokens expire after 90 days by default

## Repository Configuration

For this to work, ensure:
1. GitHub Pages is enabled from the `gh-pages` branch
2. GitHub Actions have "Read and write permissions" in Settings → Actions
3. The `gh-pages` branch is protected (Actions-only pushes)

## Troubleshooting

**Overlay not showing?**
- Make sure you're running `npm run dev` (not `npm run build`)
- The overlay only appears in development mode

**Share button not working?**
- Check that your GitHub token is valid and has `repo` scope
- Ensure the backend server is running (defaults to localhost:3200)
- Check browser console for errors

**Deploy not working?**
- Verify GitHub Actions are enabled in repository settings
- Check Actions tab for workflow run logs
- Ensure GitHub Pages is configured to use `gh-pages` branch

**Need help?**
- Run `npm run doctor` for a comprehensive health check

## License

Private - Internal Use Only

</details>
