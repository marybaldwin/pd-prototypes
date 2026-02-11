/**
 * Lo-fi wireframe design tokens.
 *
 * Fixed palette — no theming, no indirection.
 * Intentionally minimal: 4 neutrals, 1 accent, 3 font sizes.
 */
export const lofi = {
	color: {
		bg: '#f7f7f8',
		surface: '#ffffff',
		border: '#c4c4c8',
		text: '#27272a',
		textMuted: '#87878c',
		accent: '#3b82f6',
		accentText: '#ffffff',
	},
	space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
	font: {
		family: 'Inter, system-ui, sans-serif',
		mono: "'SF Mono', 'Cascadia Code', 'Fira Code', Menlo, Consolas, monospace",
		sm: 12,
		md: 14,
		lg: 20,
		weight: { normal: '400', medium: '500', bold: '600' },
	},
} as const;

/** Spacing token key */
export type SpaceKey = keyof typeof lofi.space;

/** Resolve a spacing value from a token key or raw number */
export function resolveSpace(value: SpaceKey | number): number {
	return typeof value === 'number' ? value : lofi.space[value];
}
