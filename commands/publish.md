Publish the current prototype.

1. Run `npm run prototype status` to confirm you're on a prototype branch with changes to publish
2. Check `prototype.json` for existing tags and description
3. If tags or description are missing, scan `src/prototype/` and generate:
   - **3-5 tags** based on components used, UI patterns, and domain concepts
   - **One-sentence description** summarizing what the prototype demonstrates
4. Show the user the proposed tags and description before publishing
5. After confirmation, run:
   `npm run prototype publish -- --tags "<tags>" --description "<description>"`
6. Share the preview URL from the output

Do not overwrite existing tags/description in prototype.json unless the user asks.

$ARGUMENTS
