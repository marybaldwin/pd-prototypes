# Prototyping

A local prototyping setup to quickly build and share interactive prototypes. Develop locally and share live previews deployed to GitHub Pages with a single click.

## Features

- **Quick Setup**: One-time GitHub token configuration
- **Instant Sharing**: Create PR and deploy preview with one button
- **Isolated Deploys**: Each prototype gets its own URL path
- **Dev-Only Overlay**: Share controls only appear in development mode

## Prerequisites

- Node.js 20+ and npm
- Git installed locally
- GitHub account with repository access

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
   - Enter a prototype name (e.g., `checkout-flow`)
   - Click "Share prototype"
   - The overlay shows your PR link and preview URL
   - Preview URL: `https://<org>.github.io/<repo>/<username>/<prototype-name>/`

## How It Works

1. **Sharing** creates a branch named `{username}-prototype-{name}`
2. **GitHub Actions** automatically builds and deploys to `gh-pages`
3. **Each prototype** gets deployed to `/{username}/{prototype-name}/`
4. **Updates** to the same prototype name update the existing PR and deployment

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

- `npm run dev` - Start both Vite and server in watch mode
- `npm run build` - Build production bundle
- `npm run preview` - Preview production build locally
- `npm run download-icons` - Download latest Grafana icons (runs automatically on install)

## Icon Management

Grafana icons are **downloaded automatically** during `npm install` and are **not committed to git**. This approach:

- **Reduces repository size** by treating icons as dependencies (like `node_modules`)
- **Always fetches the latest icons** from the official Grafana repository
- **Speeds up branching and cloning** since icons aren't duplicated across prototype branches

Icons are stored in `public/build/img/icons/` and are automatically downloaded:
- During `npm install` (via postinstall hook)
- In CI/CD workflows before building
- On-demand via `npm run download-icons`

## Branch Naming Convention

All prototype branches follow the pattern: `{github-username}-prototype-{prototype-name}`

Example: `alice-prototype-checkout-flow`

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

## License

Private - Internal Use Only
