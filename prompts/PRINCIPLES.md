Concise rules for building Grafana interfaces. Use MUST/SHOULD/NEVER to guide decisions.

> **Lo-fi skin:** Prototypes with `"skin": "lofi"` in `prototype.json` are exempt from Theme & Design Token rules below. They use the `@/lofi` wireframe component kit with inline styles instead. See AGENTS.md for lo-fi guidance.

## Foundations

- MUST: UI never competes with data for attention
- MUST: Every design decision makes data easier to understand
- MUST: Beautiful interfaces that are slow are failures
- MUST: Every user deserves equal access to insights
- MUST: Use APCA for contrast
- MUST: Test with keyboard and screen readers
- MUST: Familiar patterns reduce cognitive load
- MUST: Use the same words for the same concepts
- SHOULD: Information density is a feature when done thoughtfully
- SHOULD: Refined details over flashy effects

## Theme & Design Tokens

### 🚨 CRITICAL: Always Use Theme Tokens (unless you absolutely can't)

Before writing ANY code:
- ❌ NO inline styles: style={{...}}
- ❌ NO hardcoded values: '2rem', '#fff', etc.
- ✅ YES: useStyles2() + theme.spacing() + theme colors

- NEVER: Hardcode colors, spacing, typography, borders, or shadows
- MUST: Access via `useTheme2()` or `useStyles2()`
- MUST: Every component works in both light and dark themes
- MUST: Use `theme.spacing()` (multiplies by 8)
- SHOULD: Prefer `spacing(1)` and `spacing(2)` for most cases; `spacing(0.5)` for tight layouts; `spacing(3-4)` for major sections
- MUST: `text.primary` for headings and labels
- MUST: `text.secondary` for descriptions and metadata
- MUST: `text.disabled` only for inactive content
- MUST: `border.weak` (most common) for dividers and cards
- MUST: `border.medium` for emphasis
- MUST: `border.strong` sparingly for high-emphasis states
- MUST: `action.hover` for all interactive elements
- MUST: `action.selected` for active states
- MUST: `action.disabledBackground` for disabled inputs
- MUST: Increase contrast on hover, active, and focus
- MUST: Inter for UI; Roboto Mono for code
- MUST: Type scale: h1 (28px), h2 (24px), h3 (21px), h4 (18px), h5 (16px), h6 (14px)
- SHOULD: Body: sm (12px), md (14px, default), lg (18px)
- SHOULD: Prefer weights 400 and 500
- MUST: Line height 1.5 for readability
- SHOULD: 45-75 character line length for prose
- MUST: Use `font-variant-numeric: tabular-nums` in tables

## Layout & Structure

- MUST: Use Stack with gap prop as primary layout tool
- SHOULD: Prefer container queries over media queries
- NEVER: Use margin cascading—components manage internal spacing only
- MUST: Heights: sm (24px), md (32px, default), lg (48px)
- MUST: Breakpoints: sm (544px), md (769px), lg (992px), xl (1200px)
- MUST: Check existing components in `@grafana/ui` before building custom
- MUST: Use standard props: size (sm/md/lg), variant, loading, disabled, invalid
- MUST: Forward refs for composability
- MUST: Virtualize lists over 100 items
- SHOULD: Use `React.memo` only after profiling

## Buttons & Forms

- SHOULD: Default to secondary variant—primary only for main action per view
- MUST: Fills: solid (default), outline (secondary actions), text (tertiary)
- MUST: Use destructive for dangerous actions
- MUST: Use Button for actions; LinkButton for navigation
- SHOULD: Icons left by default; right for directional cues
- MUST: Show loading label with spinner
- MUST: Icon-only needs descriptive `aria-label`
- MUST: Always wrap inputs in Field component
- MUST: Labels above inputs (left-aligned only for inline forms)
- MUST: Size md (32px) matches button height
- MUST: Controlled inputs always
- MUST: Validate on blur, not onChange
- MUST: Show contextual errors below field
- SHOULD: Placeholders show format with ellipsis

## Tables, Lists & Data Visualization

- MUST: Use InteractiveTable with built-in virtualization, sorting, and keyboard navigation
- MUST: Sticky headers always
- MUST: Subtle row hover with `action.hover`
- MUST: Checkbox first column for multi-select
- MUST: Sort icons in headers
- MUST: Full keyboard support (Tab, Enter, Space)
- SHOULD: Hide non-essential columns on mobile
- MUST: Use `theme.visualization.palette` not UI colors
- MUST: One metric = one consistent color
- MUST: Add shape + color for accessibility (3:1 contrast minimum)

## Navigation & Overlays

- MUST: Active item: primary color + bold
- MUST: External links get icon + `aria-label`
- SHOULD: New tab only for external sites or PDFs
- MUST: Skip to main content link for keyboard users
- MUST: Show full path with clickable segments in breadcrumbs
- MUST: Follow logical tab order: top nav, side nav, breadcrumbs, content
- MUST: Focus trap—Tab cycles within; Escape closes
- MUST: Return focus on close
- MUST: Move focus to first interactive element on open
- SHOULD: Click outside to close (configurable)
- MUST: Lock body scroll when modal open
- MUST: Use semantic ARIA roles
- SHOULD: 300-500ms transitions

## Interaction & Accessibility

- MUST: Everything keyboard accessible
- MUST: Visible focus indicators (2px ring) with `:focus-visible`
- MUST: Logical tab order following visual layout
- MUST: Standard shortcuts: Escape closes, Enter submits, Arrow keys navigate
- MUST: Minimum 24px desktop, 44px mobile
- MUST: Use padding to expand small hit areas
- MUST: No dead zones—if it looks interactive, it must be
- MUST: Prefer native elements: `<button>` over `<div role="button">`
- MUST: Single `<main>` per page; `<nav>` for navigation
- MUST: Contextual labels: "Delete dashboard 'Sales Q4'" not "Delete"
- MUST: `aria-live="polite"` for status updates; `"assertive"` for errors
- MUST: Announce state changes with `aria-pressed`, `aria-expanded`
- MUST: Alt text describes function
- MUST: Test with NVDA or VoiceOver before shipping
- MUST: 4.5:1 minimum contrast using APCA
- NEVER: Trap focus accidentally—users can Tab or Escape out

## Motion & Animation

- SHOULD: Default to no animation
- MUST: Micro-interactions: 100-150ms; state changes: 200-300ms; page transitions: 300-500ms
- MUST: Only animate `transform` and `opacity`
- NEVER: Animate `width`, `height`, `padding`, or `margin`
- MUST: Check reduced motion with `theme.transitions.handleMotion()`
- MUST: List exact properties; not `transition: all`

## Loading, Errors & Empty States

- MUST: Show spinner after 150ms delay
- MUST: Keep loading states 300ms minimum once shown
- MUST: Skeleton screens match exact layout
- SHOULD: Determinate progress for tasks over 2 seconds
- MUST: Contextual messages: "Loading dashboards…" not "Loading…"
- SHOULD: In-place loading preferred over full-screen overlay
- SHOULD: Optimistic updates with rollback on error
- MUST: Disable interactions during load
- MUST: Show errors next to cause
- MUST: Problem + solution format: "API key expired. Generate a new key in settings."
- SHOULD: Use `error.text` with borders sparingly
- MUST: Persist until addressed—no auto-dismiss
- MUST: Plain language in UI; log technical details
- MUST: Positive framing: "Create your first dashboard" not "No dashboards found"
- MUST: One clear action
- MUST: Permission-aware CTAs
- SHOULD: Different messaging for first-time vs filtered empty states

## Content & Writing

- MUST: Progressive disclosure—essentials first, details on demand
- MUST: Scannable text with headings, bullets, short paragraphs
- MUST: Action-oriented CTAs: "Create dashboard" not "Click here"
- SHOULD: Tooltips for brief context
- SHOULD: Inline guidance better than separate docs
- MUST: Consistent terminology throughout
