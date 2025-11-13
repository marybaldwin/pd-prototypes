# Prototype-Specific Custom Icons

Place your **prototype-specific** custom SVG icons here. These icons will be bundled with YOUR prototype deployment only.

## Usage

1. **Add your SVG file** to this directory:
   ```
   public/custom-icons/my-custom-icon.svg
   ```

2. **Sync icons** for local development:
   ```bash
   npm run sync-icons
   ```

3. **Use in your components**:
   ```tsx
   <Icon name="my-custom-icon" />
   ```

4. **Deploy**: Custom icons here are automatically included in your prototype build

## What Gets Deployed Where

- **Grafana's ~1,462 icons** → Shared at root `/build/img/icons/` (all prototypes use these)
- **Your custom icons** → Bundled with your prototype `/{user}/{proto}/build/img/icons/custom/`

## Icon Requirements

- **Format**: SVG
- **Naming**: Use kebab-case (e.g., `my-icon.svg`)
- **Size**: Icons should be designed at 24×24px base size
- **Color**: Use `currentColor` for stroke/fill to respect theme colors

## Notes

- These icons are committed to git
- Each prototype can have its own custom icons
- Won't conflict with other prototypes' custom icons
- Shared Grafana icons are still available to all prototypes
