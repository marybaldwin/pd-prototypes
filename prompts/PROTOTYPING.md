Rules for generating prototypes.

## Allowed code changes when prototyping

### 🚨 CRITICAL: when prototyping, only make code changes in allowed areas

Prototype branches look like "p/{username}/{prototype-name}". If you are not on a prototype branch, you can safely ignore these instructions. Otherwise, you MUST follow these rules:

Before writing ANY code, if you are on a prototype branch like , DO NOT ever add code to areas unrelated to prototyping
- ✅ ALLOWED: src/prototype/ public/custom-icons/ package.json package-lock.json
- ❌ FORBIDDEN: everything else

## Organization

Try to keep React components modular, and pull state management and generated styles into separate hooks or styling files to import when they start to become complex.
