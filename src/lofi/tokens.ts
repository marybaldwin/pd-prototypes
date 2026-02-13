/**
 * Lo-fi wireframe design tokens.
 *
 * Fixed palette — no theming, no indirection.
 * Intentionally minimal: neutrals, 1 accent, semantic status colors,
 * and a small type scale.
 */
export const lofi = {
	color: {
		/** Page background */
		bg: '#f7f7f8',
		/** Card / elevated surface */
		surface: '#ffffff',
		/** Dashed borders, dividers */
		border: '#c4c4c8',
		/** Primary text */
		text: '#27272a',
		/** Secondary / muted text */
		textMuted: '#87878c',
		/** Interactive accent (blue) */
		accent: '#3b82f6',
		/** Text on accent background */
		accentText: '#ffffff',

		/* ── Semantic status colors ── */
		success: '#16a34a',
		warning: '#d97706',
		error: '#dc2626',

		/* ── Inline value highlight (for DataValue-style elements) ── */
		valueBg: '#f0f0f2',
		valueBorder: '#e4e4e8',
	},
	space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
	font: {
		family: 'Inter, system-ui, sans-serif',
		mono: "'SF Mono', 'Cascadia Code', 'Fira Code', Menlo, Consolas, monospace",
		sm: 13,
		md: 15,
		lg: 22,
		weight: { normal: '400', medium: '500', bold: '600' },
	},

	/** Focus ring style — use with outline or boxShadow */
	focus: {
		ring: '2px solid rgba(100, 120, 200, 0.55)',
		/** Accent-colored solid ring for interactive element focus */
		accent: '1px solid #3b82f6',
	},
} as const;

/** Spacing token key */
export type SpaceKey = keyof typeof lofi.space;

/** Resolve a spacing value from a token key or raw number */
export function resolveSpace(value: SpaceKey | number): number {
	return typeof value === 'number' ? value : lofi.space[value];
}
