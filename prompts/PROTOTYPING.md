Rules for generating prototypes.

## Allowed code changes when prototyping

### CRITICAL: when prototyping, only make code changes in allowed areas

Prototype branches look like "p/{username}/{prototype-name}". If you are not on a prototype branch, you can safely ignore these instructions. Otherwise, you MUST follow these rules:

Before writing ANY code, if you are on a prototype branch, DO NOT ever add code to areas unrelated to prototyping:
- ✅ ALLOWED: src/prototype/ public/custom-icons/ package.json package-lock.json prototype.json
- ❌ FORBIDDEN: everything else

## Metadata

Edit `prototype.json` to update your prototype's name, description, and tags:
```json
{
  "name": "my-dashboard",
  "description": "Exploring collapsible sidebar navigation",
  "tags": ["dashboard", "navigation"]
}
```

This metadata is attached to your PR when you publish and used for search/discovery.

## Organization

Try to keep React components modular, and pull state management and generated styles into separate hooks or styling files to import when they start to become complex.

## CLI Workflow

```bash
npm run prototype create <name>  # Create new prototype
npm run dev                      # Develop locally
npm run prototype status         # Check status
npm run prototype publish        # Deploy to GitHub Pages
npm run prototype open           # Open deployed preview
```
