import type { CSSProperties, ReactNode } from 'react';
import { lofi } from './tokens';

interface ToolbarProps {
	/** Toolbar content — any combination of children */
	children: ReactNode;
	/** Position on screen. Default: "bottom-center" */
	position?: 'bottom-center' | 'bottom-left' | 'bottom-right' | 'top-center';
	/** Additional inline styles for the container */
	style?: CSSProperties;
}

const positionStyles: Record<string, CSSProperties> = {
	'bottom-center': { bottom: 16, left: '50%', transform: 'translateX(-50%)' },
	'bottom-left': { bottom: 16, left: 16 },
	'bottom-right': { bottom: 16, right: 16 },
	'top-center': { top: 16, left: '50%', transform: 'translateX(-50%)' },
};

/** Floating bar for metadata, controls, or labels. */
export function Toolbar({ children, position = 'bottom-center', style }: ToolbarProps) {
	const container: CSSProperties = {
		position: 'fixed',
		...positionStyles[position],
		display: 'flex',
		alignItems: 'center',
		gap: lofi.space.sm,
		padding: `${lofi.space.xs}px ${lofi.space.md}px`,
		background: lofi.color.surface,
		border: `1px dashed ${lofi.color.border}`,
		boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
		zIndex: 100,
		fontFamily: lofi.font.family,
		fontSize: lofi.font.sm,
		...style,
	};

	return <div style={container}>{children}</div>;
}

// ─── Composable sub-components ──────────────────────────────

/** Muted label text within a Toolbar. */
Toolbar.Label = function ToolbarLabel({
	children,
	style,
}: {
	children: ReactNode;
	style?: CSSProperties;
}) {
	return (
		<span style={{ color: lofi.color.textMuted, whiteSpace: 'nowrap', ...style }}>{children}</span>
	);
};

/** Visual separator between toolbar sections. */
Toolbar.Separator = function ToolbarSeparator() {
	return (
		<span
			style={{
				width: 1,
				height: 14,
				background: lofi.color.border,
				flexShrink: 0,
			}}
		/>
	);
};
