Save the current prototype as a local checkpoint.

1. Run `npm run prototype status` to confirm you're on a prototype branch with changes
2. If the user provided a message via `$ARGUMENTS`, use it. Otherwise, write a short, descriptive commit message based on what was recently built or changed (e.g., "Add collapsible sidebar", "Scaffold working", "Before layout refactor")
3. Run `npm run prototype save -- --message "<message>"`
4. Confirm the checkpoint was saved and remind the user this is local only — run `/publish` when ready to share

$ARGUMENTS
