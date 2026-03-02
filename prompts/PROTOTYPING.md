Rules for generating prototypes.

## Allowed code changes when prototyping

### CRITICAL: when prototyping, only make code changes in allowed areas

Prototype branches look like "p/{username}/{prototype-name}". If you are not on a prototype branch, you can safely ignore these instructions. Otherwise, you MUST follow these rules:

Before writing ANY code, if you are on a prototype branch, DO NOT ever add code to areas unrelated to prototyping:
- ✅ ALLOWED: src/prototype/ public/custom-icons/ package.json package-lock.json prototype.json
- ❌ FORBIDDEN: everything else

## No decorative chrome

Every visible element should be functional or be the concept under test. Don't add non-interactive navigation, sidebars, or headers just to fill out the layout. If a sidebar isn't the thing being prototyped, leave it out.

## Basic responsiveness

Layouts should not require horizontal scrolling. Use flexible grids (`auto-fill`/`auto-fit` with `minmax()`) or flex wrap so content stacks naturally on narrower viewports.

## Skins

Prototypes have a `skin` that determines which component kit and styling rules apply. Set it in `prototype.json` or via the `--lofi` flag on create.

### Default skin (omitted or `"skin": "default"`)

Uses `@grafana/ui` components with `useStyles2()` and Grafana theme tokens. All rules in PRINCIPLES.md apply. This is for production-representative prototypes.

- Icons: use `Icon` / `IconButton` from `@grafana/ui` — do NOT use `lucide-react`

### Lo-fi skin (`"skin": "lofi"`)

Uses the `@/lofi` wireframe component kit — dashed borders, light background, fixed palette. For communicating concepts, layout ideas, and interaction patterns without visual polish.

**Create a lo-fi prototype:**
```bash
npm run prototype create my-concept -- --lofi
```

**Available components** (import from `@/lofi`):
- `Box` — flex layout container with optional dashed border
- `Text` — heading/body/caption with sm/md/lg sizes, `weight` (normal/medium/bold), `truncate` for ellipsis
- `Button` — dashed outline default, accent fill primary, `size` (sm/md). **Already includes `whileHover`/`whileTap` motion — do not wrap in `motion.div`**
- `Input` — labeled text field
- `Card` — dashed-border surface with optional title
- `Checkbox` — dashed-border checkbox with optional label, accent fill when checked
- `Placeholder` — hatched dashed box with label ("Chart goes here") for static placeholder regions
- `Skeleton` — pulsing placeholder for loading states (width, height). Use for inline loading lines, not for static regions
- `Collapsible` — chevron + title with animated expand/collapse. Use instead of hand-rolling `motion.div` height animations
- `Spinner` — rotating loader icon (size, color). Use instead of manually animating `Loader2`
- `List` — general-purpose list panel with selection, secondary text, trailing content
- `Table` — simple table from column/row arrays
- `Badge` — status pill with `variant` (default/accent/success/warning/error) and optional `icon` prop
- `Divider` — dashed horizontal rule with `spacing` prop (SpaceKey or number, default "sm")
- `Tabs` — monospace concept nav bar for container prototypes (see below)
- `Toolbar` — floating bar for metadata, controls, or labels with `Toolbar.Label` and `Toolbar.Separator`

**Token reference** (`import { lofi } from '@/lofi'`):
- `lofi.color.bg` / `surface` / `border` / `text` / `textMuted` / `accent` / `accentText` — core palette
- `lofi.color.success` / `warning` / `error` — semantic status colors
- `lofi.color.valueBg` / `valueBorder` — inline data value highlights
- `lofi.space.xs` (4) / `sm` (8) / `md` (16) / `lg` (24) / `xl` (32) — spacing scale
- `lofi.font.family` / `mono` / `sm` (13) / `md` (15) / `lg` (22) — typography
- `lofi.font.weight.normal` / `medium` / `bold` — font weights
- `lofi.focus.ring` / `lofi.focus.accent` — focus outline styles

**Icons:** Use `lucide-react` for icons — clean line-art that matches the wireframe aesthetic. Do NOT use `@grafana/ui` `Icon` in lo-fi prototypes.
```tsx
import { Search, Settings, ChevronRight, AlertCircle } from 'lucide-react';

<Search size={16} />
<Settings size={20} strokeWidth={1.5} />
```

**Motion is a default in lo-fi prototypes.** Agents should automatically add judicious motion where it naturally fits — you do not need to ask for it. Lo-fi reduces visual fidelity, not interaction fidelity.

Automatically animate:
- Sidebar/panel show/hide → slide + fade (`AnimatePresence` + `motion.div`)
- View/page transitions → crossfade with subtle vertical shift (`AnimatePresence mode="wait"`)
- Lists or card groups appearing → staggered entry (delay per item)
- Primary action buttons → handled by `Button` component (no extra wrapping needed)

Do NOT animate: static content, labels, dividers, or anything that doesn't represent an interaction or state change.

```tsx
import { Box, Card, Text } from '@/lofi';
import { Search, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
```

**What NOT to use in lo-fi:** `useStyles2()`, `useTheme2()`, `@grafana/ui` components (including `Icon`), `@emotion/css`, hardcoded Grafana theme colors. If you need these, use the default skin.

### Container prototypes (concept nav)

When exploring multiple related ideas, use a **container prototype** with the `Tabs` component instead of creating separate prototypes for each variation.

```tsx
import { Tabs, List, Box } from '@/lofi';
import type { Tab } from '@/lofi';

const concepts: Tab[] = [
  { id: 'collapsible', label: 'Collapsible' },
  { id: 'icon-only', label: 'Icon only' },
  { id: 'overlay', label: 'Overlay' },
];

<Tabs items={concepts} active={active} onSelect={setActive} />
```

Each concept tab can include a sidebar `List` for sub-navigation within the concept. Content transitions use `AnimatePresence mode="wait"` with a subtle crossfade.

**When to use container prototypes:**
- Comparing 2-4 approaches to the same problem
- Agentic ideation — autonomously generating multiple concepts around a theme
- Presenting options for review — single URL, no context-switching
- Concepts share the same domain but differ in layout or interaction

**When to use separate prototypes instead:**
- Concepts are unrelated or need different data/setup
- A single concept is complex enough to stand alone
- You need to share individual concepts with different audiences

**Naming:** use `<theme>-concepts` (e.g., `sidebar-concepts`, `alert-grouping-concepts`).

**Tab labels** must describe the variation, not use generic lettering. "Collapsible" is better than "Concept A".

## Metadata

Edit `prototype.json` to update your prototype's name, description, tags, and skin:
```json
{
  "name": "my-dashboard",
  "skin": "lofi",
  "description": "Exploring collapsible sidebar navigation",
  "tags": ["dashboard", "navigation"]
}
```

This metadata is attached to your PR when you publish and used for search/discovery.

## Copy & Content

- **Sentence case** for all titles, headings, labels, and buttons — e.g. "Dashboard templates", not "Dashboard Templates"

## Organization

Try to keep React components modular, and pull state management and generated styles into separate hooks or styling files to import when they start to become complex.

## CLI Workflow

```bash
npm run prototype create <name>              # Create new prototype (default skin)
npm run prototype create <name> -- --lofi    # Create lo-fi wireframe prototype
npm run dev                                  # Develop locally
npm run prototype save                       # Commit locally (no push — checkpoint mid-session)
npm run prototype save -- --message "..."    # Save with a custom commit message
npm run prototype status                     # Check status
npm run prototype publish                    # Deploy to GitHub Pages
npm run prototype open                       # Open deployed preview
```
