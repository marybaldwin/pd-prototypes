# Instructions for AI Agents

## MANDATORY Pre-Implementation Checklist

Before making ANY code changes, you MUST:

1. **State what you're about to do** in plain language
2. **List the specific PRINCIPLES.md rules that apply** to this task
3. **Follow the rules in PROTOTYPING.md** when prototyping
4. **Adhere to the coding rules**/quality standards outlined in @prompts/CODE.md
5. **Confirm you're following those rules** (cite specific do's and don'ts)
6. **Only then proceed** with implementation

If you cannot follow a rule, you MUST explain why and get user approval.

## Non-Negotiable Rules

- MUST: Ensure new files are created with only a single newline at the end
- MUST: Follow ALL instructions in @prompts/PRINCIPLES.md - these are not optional
- MUST: Check @prompts/PROTOTYPING.md and @prompts/CODE.md - these are important
- MUST: Warn the user immediately if they ask for something that contradicts PRINCIPLES.md or CODE.md
- MUST: For UI code on the **default skin**, confirm you're using `useStyles2()` and theme tokens before implementing. Icons must come from `@grafana/ui` (`Icon`, `IconButton`) — do NOT use `lucide-react`
- MUST: For UI code on the **lofi skin**, import from `@/lofi` and use inline styles with lo-fi tokens. Icons must come from `lucide-react` — do NOT use `@grafana/ui` `Icon` or theme tokens
- MUST: Run `npm run format:fix` before committing to apply Biome formatting. The pre-push hook will catch unformatted code, but formatting should be included in the commit itself, not left as a separate diff.

## Enforcement

**You are not allowed to skip the pre-implementation checklist.** If you make changes without going through these steps, you are failing at your job.

---

## Prototype CLI

All prototype management goes through `npm run prototype <command>`. Do not use raw git commands for prototype operations — the CLI handles branching, stashing, publishing, and metadata correctly.

> **Note:** `npx prototype <command>` also works but is slower (~1.5s vs ~0.3s). Prefer `npm run prototype` when running from the project root.

### Prerequisites

- `gh` CLI installed and authenticated (`gh auth login`)
- Node.js (managed by Volta)
- Git

Run `npm run doctor` to verify the environment is set up correctly.

### Before You Act

Before running any CLI command, orient yourself:

1. **Check current state**: Run `npm run prototype status` to understand where you are (branch, changes, deployment status)
2. **Check what exists**: Run `npm run prototype list` (your prototypes) or `npm run prototype list -- --all` (everyone's) before creating or forking
3. **Confirm destructive actions**: Always confirm with the user before running `delete` or `publish`

### Commands

| Command | Description |
|---------|-------------|
| `npm run prototype create <name>` | Create a new prototype branch from main |
| `npm run prototype create <name> -- --lofi` | Create a lo-fi wireframe prototype |
| `npm run prototype list` | List your prototypes |
| `npm run prototype list -- --all` | List all users' prototypes |
| `npm run prototype list -- --user <query>` | Find by username, author name, or email (fuzzy) |
| `npm run prototype list -- --filter <keyword>` | Filter prototypes by keyword |
| `npm run prototype switch` | Interactive picker to switch prototypes |
| `npm run prototype switch <name>` | Switch to a prototype by name |
| `npm run prototype switch -- --all` | Interactive picker showing all users' prototypes |
| `npm run prototype switch -- --user <query>` | Interactive picker filtered by username, name, or email |
| `npm run prototype status` | Show current branch, changes, PR, deployment, kit updates |
| `npm run prototype save` | Format and commit changes locally (no push, no deploy) |
| `npm run prototype save -- --message "..."` | Save with a custom commit message |
| `npm run prototype publish` | Format, commit, push, and create/update PR |
| `npm run prototype publish -- --tags "a,b"` | Publish with tags for discovery |
| `npm run prototype publish -- --description "..."` | Publish with description |
| `npm run prototype delete <name>` | Delete prototype (your own only — confirms, closes PR, removes branches) |
| `npm run prototype delete <name> -- --force` | Delete without interactive confirmation (for AI/scripting use) |
| `npm run prototype fork <user/name>` | Fork a prototype with lineage tracking |
| `npm run prototype fork <user/name> <new-name>` | Fork with a custom name |
| `npm run prototype update` | Merge latest kit changes from main |
| `npm run prototype update -- --abort` | Abort a merge in progress |
| `npm run prototype open` | Open deployed preview URL in browser |

### Decision Tree

Use this to pick the right command based on what the user asks:

| User intent | Action |
|---|---|
| "Build a new prototype" / "Create a ..." | `npm run prototype create <name>` → `npm run dev` |
| "Quick concept" / "Wireframe" / "Lo-fi sketch" | `npm run prototype create <name> -- --lofi` → `npm run dev` |
| "Show me my prototypes" | `npm run prototype list` |
| "What prototypes exist?" | `npm run prototype list -- --all` |
| "Switch to my dashboard prototype" | `npm run prototype switch dashboard` |
| "Switch to a prototype" (unspecified) | `npm run prototype switch` (opens interactive picker) |
| "Work on Alice's dashboard" | Ask: fork it or just view? Fork → `npm run prototype fork alice/dashboard`. View → `npm run prototype switch alice/dashboard` |
| "Save my progress" / "Checkpoint this" / "Commit locally" | `npm run prototype save` |
| "Deploy this" / "Share this" / "Publish" | `npm run prototype publish` (confirm with user first) |
| "Delete my old prototype" | Confirm with user in chat first, then `npm run prototype delete <name> -- --force` |
| "Update to latest kit" | `npm run prototype update` |
| "Something isn't working" | `npm run doctor` then `npm run prototype status` |
| "Open the preview" | `npm run prototype open` |

### Prototype Lifecycle

```bash
# 1. Create
npm run prototype create my-dashboard

# 2. Develop
npm run dev
# Edit files in src/prototype/ only

# 3. Save progress (optional — local checkpoint, no push)
npm run prototype save
npm run prototype save -- --message "Add collapsible sidebar"

# 4. Check status
npm run prototype status

# 5. Publish (push + PR + deploy)
npm run prototype publish -- --tags "dashboard,nav" --description "Sidebar redesign"

# 6. View deployed version
npm run prototype open
```

### Workflow Examples

**Creating a prototype from a user request:**
```
User: "Build a dashboard with a collapsible sidebar"

1. npm run prototype status            # Where am I?
2. npm run prototype create dashboard-sidebar
3. npm run dev
4. Edit src/prototype/ to implement the design
5. npm run prototype publish -- --tags "dashboard,sidebar" --description "Collapsible sidebar navigation"
```

**Forking and iterating on an existing prototype:**
```
User: "I want to try a different version of Alice's dashboard"

1. npm run prototype list -- --all     # Verify it exists
2. npm run prototype fork alice/dashboard my-version
3. npm run dev
4. Make changes in src/prototype/
5. npm run prototype publish
```

**Resuming work on an existing prototype:**
```
User: "Continue working on my sidebar prototype"

1. npm run prototype list              # Find the exact name
2. npm run prototype switch sidebar    # Or just: npm run prototype switch (picker)
3. npm run dev
```

**Checkpointing progress mid-session:**
```
User: "Save what you have so far before refactoring"

1. npm run prototype save -- --message "WIP: initial layout"
   # Local commit only — no push, no PR, no deploy
   # Safe to run at any point during development
2. # Continue working...
3. npm run prototype publish           # When ready to share
```

### Auto-saving on the user's behalf

During longer builds, save proactively at natural milestones — without waiting to be asked. Use `--message` to describe the state meaningfully.

**Save at these moments:**
- Initial scaffold is working and renders without errors
- One concept in a container prototype is complete, before starting the next
- Before a significant structural refactor or layout change
- When the user expresses approval mid-session ("looks good", "now add...", "that's right")

**Don't save:**
- After every small edit or component addition — this creates noisy git history
- On a fixed interval or time schedule
- Instead of `publish` when the user wants to share

**Use a descriptive `--message`** — the agent can do better than the default:
```bash
npm run prototype save -- --message "Scaffold working"
npm run prototype save -- --message "Concept 1: collapsible groups complete"
npm run prototype save -- --message "Before sidebar refactor"
```

### Publishing

When publishing on behalf of the user, **auto-generate tags and a description** if they haven't provided them:

1. Before running `publish`, scan `src/prototype/` to understand what was built
2. Generate **2-4 tags** based on:
   - Domain concepts (alerting, monitoring, observability)
   - UI patterns (navigation, sidebar, settings, onboarding)
   - Components used (dashboard, form, table, chart, modal)
3. Write a **brief description** (one sentence) summarizing what the prototype demonstrates
4. Pass both via flags:

```bash
npm run prototype publish -- --tags "dashboard,sidebar,navigation" --description "Collapsible sidebar with icon-only collapsed state"
```

If `prototype.json` already has tags/description, don't overwrite them unless the user asks.

### Error Handling

| Error | What to do |
|-------|------------|
| Nothing to save | Inform the user — no action needed |
| Auth failure (`gh auth status` fails) | Tell the user to run `gh auth login` |
| Name conflict on create | Check `npm run prototype list`, suggest a different name |
| Merge conflicts on update | Guide through resolution or suggest `npm run prototype update -- --abort` |
| Push failure (diverged branch) | Run `npm run prototype update` to merge, then retry |
| Push failure (network) | Check network, suggest retry |
| PR creation failed after push | Tell user to run `npm run prototype publish` again |
| "Not on a prototype branch" | Run `npm run prototype status`, then `create` or `switch` |
| Nothing new to publish | Inform the user — no action needed |

### Guard Rails

- **Only edit `src/prototype/`** on prototype branches. See `prompts/PROTOTYPING.md` for the full allowed paths list.
- **Never delete another user's prototype.** The CLI enforces this, but don't attempt it.
- **`save` vs `publish`**: Use `save` to checkpoint work locally (no external effects — safe to run anytime mid-session). Use `publish` when the user wants to share or deploy. Do not use `save` as a substitute for `publish` when the user says "share", "deploy", or "publish".
- **Always confirm** before `publish` or `delete`. These have external side effects (PRs, deployments, branch deletion). For `delete`, confirm with the user in chat, then use `--force` to skip the interactive prompt (which can't be answered in a non-interactive shell).
- **Don't run raw git branch/checkout** for prototype operations. The CLI handles stashing, naming conventions, and metadata.

### Skins

Prototypes declare a `skin` in `prototype.json` that determines which components and rules to use:

| Skin | Components | Rules | When to use |
|------|-----------|-------|-------------|
| (omitted) / `"default"` | `@grafana/ui` + `useStyles2()`, icons via `@grafana/ui` `Icon` | Full PRINCIPLES.md enforcement | Production-representative prototypes |
| `"lofi"` | `@/lofi` (wireframe kit), icons via `lucide-react` | No theme enforcement, inline styles OK | Concepts, layout exploration, early conversations |

When `prototype.json` has `"skin": "lofi"`:
- Import components from `@/lofi`: `Box`, `Text`, `Card`, `Button`, `Input`, `List`, `Table`, `Placeholder`, `Skeleton`, `Collapsible`, `Spinner`, `Badge`, `Divider`, `Tabs`, `Toolbar`
- Use `lucide-react` for icons: `import { Settings, ChevronRight } from 'lucide-react'` — do NOT use `@grafana/ui` `Icon`
- Do NOT use `useStyles2()`, `useTheme2()`, or Grafana theme tokens
- Inline styles with the lo-fi token palette are the expected pattern
- Use `Skeleton` for loading placeholders (pulsing inline lines), `Placeholder` for static regions ("Chart goes here")
- Use `Collapsible` for expand/collapse sections instead of hand-rolling `motion.div` height animations
- Use `Spinner` for loading indicators instead of manually wrapping `Loader2` with `motion.div`
- `Badge` supports `variant`: `default`, `accent`, `success`, `warning`, `error` — plus an `icon` prop
- `Text` supports `weight`: `normal`, `medium`, `bold` — and `truncate` for single-line ellipsis
- **Tokens:** `lofi.color` includes semantic colors (`success`, `warning`, `error`), inline value highlights (`valueBg`, `valueBorder`), and `lofi.focus.ring` / `lofi.focus.accent` for focus states
- **Motion is a default** — automatically include `motion/react` animations where they naturally fit. You do not need to be asked. Lo-fi reduces visual fidelity, not interaction fidelity.
  - Sidebar/panel show/hide: slide + fade (`AnimatePresence` + `motion.div`)
  - View/page transitions: crossfade with subtle vertical shift (`AnimatePresence mode="wait"`)
  - Lists or card groups appearing: staggered entry (delay per item)
  - Primary action buttons: `whileHover` / `whileTap` scale feedback
  - Do NOT animate everything — static content, labels, and dividers stay static. Motion should communicate interaction, not decorate.

### Metadata

Prototypes have two metadata files:
- `prototype.json` — User-editable (name, description, tags, skin). Safe to edit on prototype branches. Created by `npm run prototype create`.
- `public/metadata.json` — Generated at build/deploy time (includes author, timestamps, fork lineage, skin). Do not edit directly.

