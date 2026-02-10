Create a new prototype.

1. Run `npm run prototype status` to check current state
2. If user provided a name, use it. Otherwise, infer a short kebab-case name from the description (e.g., "collapsible sidebar" → `collapsible-sidebar`)
3. Determine skin: if the user mentions "lo-fi", "lofi", "wireframe", "concept", or "sketch" — or explicitly passes `--lofi` — append `-- --lofi` to the create command
4. Run `npm run prototype create <name>` (or `npm run prototype create <name> -- --lofi` for lo-fi)
5. Run `npm run dev`
6. Confirm the prototype is ready, note the skin, and you're set to start building in `src/prototype/`

$ARGUMENTS
