Fork an existing prototype.

1. If no source was specified, run `npm run prototype list -- --all` to help the user find one
2. Run `npm run prototype fork <user/name>` (with optional custom name as second argument)
3. If a name conflict occurs, suggest a custom name
4. After forking, run `npm run dev` if the user wants to start developing

$ARGUMENTS
