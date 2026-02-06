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

## Enforcement

**You are not allowed to skip the pre-implementation checklist.** If you make changes without going through these steps, you are failing at your job.

## CLI Commands

This project uses a CLI tool for managing prototypes. All commands use `npx prototype` or `npm run prototype`.

### Prerequisites

- `gh` CLI installed and authenticated (`gh auth login`)
- Node.js >= 24 (managed by Volta)
- Git

### Prototype Lifecycle

```bash
# Create a new prototype
npx prototype create my-dashboard

# Develop locally
npm run dev

# Check status
npx prototype status

# Publish (push + create PR + deploy to GitHub Pages)
npx prototype publish --tags "dashboard,nav" --description "Sidebar redesign"

# Open deployed preview
npx prototype open
```

### All Commands

| Command | Description |
|---------|-------------|
| `npx prototype create <name>` | Create new prototype branch |
| `npx prototype list [--all] [--user X] [--filter Y]` | List prototypes with filters |
| `npx prototype switch <name>` | Switch to prototype (stashes current work) |
| `npx prototype status` | Show current branch, changes, deployment |
| `npx prototype publish [--tags X] [--description Y]` | Push and create/update PR |
| `npx prototype delete <name>` | Delete prototype (local + close PR) |
| `npx prototype fork <user/name> [new-name]` | Fork with lineage tracking |
| `npx prototype update` | Pull latest kit from main |
| `npx prototype open` | Open preview URL in browser |

### AI Workflow Examples

**Creating a prototype from a user request:**
```
User: "Build a dashboard with a collapsible sidebar"

1. npx prototype create dashboard-sidebar
2. npm run dev
3. Edit src/prototype/ to implement the design
4. npx prototype publish --tags "dashboard,sidebar" --description "Collapsible sidebar navigation"
```

**Forking and iterating on an existing prototype:**
```
User: "I want to try a different version of Alice's dashboard"

1. npx prototype fork alice/dashboard my-version
2. npm run dev
3. Make changes in src/prototype/
4. npx prototype publish
```

### Error Handling

- **Auth errors**: If `gh auth status` fails, suggest `gh auth login`
- **Branch conflicts**: Check `npx prototype list` before creating
- **Merge conflicts on update**: Guide user through resolution or `git merge --abort`

### Metadata

Prototypes have two metadata files:
- `prototype.json` - User-editable (name, description, tags). Safe to edit on prototype branches.
- `public/metadata.json` - Generated at build/deploy. Do not edit directly.
