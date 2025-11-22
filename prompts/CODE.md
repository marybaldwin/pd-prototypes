# An outline of code enforcement/standards for quality/maintainability

## These apply when you are working in feature or non-prototype branches (i.e. not named like "^p/*").

Guidelines for feature development:

### **Important!**: When you finish writing the majority of a feature, be sure to check your work:
- ensure the code created adheres to and can pass typechecking `npm run typecheck`
- ensure the code created is formatted and linted with `npm run lint:fix`
  - this should fix most linting problems, but if there are still issues, try to fix them yourself (e.g. no nested ternaries)
- ensure the code created passes the relevant unit tests
  - backend changes: `npm run test:server -- --run`
  - frontend changes: `npm run test:frontend -- --run`
- please continue until there are no warnings or errors or until I ask you to stop

### React

When creating components, create them with a reasonable amount of modularity
- prefer neither many sub-components nor very big components. err on the side of readability
- start to design for reuse when you begin creating/using very similar components repeatedly (DRY)
- when component state becomes complex, move state into custom, co-located hooks
- when style definitions become lengthy/complex, move to their own file and import into component
- avoid hardcoded strings for union types. prefer typescript enums instead
- if toasts are required, use sonner (the Toaster/provider) is already set up
