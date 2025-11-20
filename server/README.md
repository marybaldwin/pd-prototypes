# Tests

This project uses **Vitest** for both server and frontend tests.

## Running Tests

```bash
# Run all tests (server + frontend)
npm run test:run

# Run tests in watch mode (for development)
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

## Test Structure

Tests are colocated with source files:
- Server: `.test.ts` files (Node environment)
- Frontend: `.test.tsx` files (jsdom environment)

### Server Tests

```
server/
├── git.ts → git.test.ts
├── github.ts → github.test.ts
├── middleware/
│   ├── auth.ts → auth.test.ts
│   └── error-handler.ts → error-handler.test.ts
└── utils/
    ├── command.ts → command.test.ts
    └── mcp-helpers.ts → mcp-helpers.test.ts
```

### Frontend Tests

```
src/
├── App.tsx → App.test.tsx
└── components/
    └── Button.tsx → Button.test.tsx
```

## Coverage

**Server tests** focus on:
- ✅ Pure utility functions (command, mcp-helpers)
- ✅ Middleware (auth, error-handler)
- ✅ Static methods (GitOperations, GitHubOperations)

**Frontend tests** can include:
- ✅ Component rendering
- ✅ User interactions
- ✅ UI state management

Integration tests for routes and full workflows are intentionally excluded to keep the suite lightweight.

## First Run

Before running tests for the first time:

```bash
npm install
```

This will install Vitest, Testing Library, jsdom, and related dependencies.
