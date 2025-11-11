# Prototype Sandbox

**This is your safe-to-edit workspace.** All prototype development happens here.

## What Goes Here

- Your main `Prototype.tsx` component
- All custom components for your prototype
- Prototype-specific utilities and helpers
- Any files you create for your prototype

## What to Keep Out

Don't edit files outside this directory unless you need to modify the infrastructure:
- `src/App.tsx` - Infrastructure wrapper
- `src/overlay/` - Sharing overlay UI
- `src/main.tsx` - App initialization
- `server/` - Backend API
- Configuration files

## Getting Started

1. **Edit `Prototype.tsx`** to build your prototype
2. **Create new components** in this directory as needed
3. **Import and use them** in your Prototype component

## Examples

```tsx
// Prototype.tsx - Your main prototype entry point
import MyComponent from './MyComponent';

export function Prototype() {
  return <MyComponent />;
}
```

```tsx
// MyComponent.tsx - Your custom component
export default function MyComponent() {
  return <div>Hello from my prototype!</div>;
}
```

## Tips

- **Hot reload works** - Changes appear instantly in the browser
- **Console logs are your friend** - Debug in the browser console
- **Use the overlay** - Share your prototype with the dev overlay (top-right corner)
- **Stay organized** - Group related components in subdirectories as needed

Happy prototyping! 🚀
