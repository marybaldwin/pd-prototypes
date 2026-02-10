import type { CSSProperties, ReactNode } from 'react';
import { lofi } from './tokens';

interface BadgeProps {
	children: ReactNode;
	/** Accent variant uses the accent color */
	variant?: 'default' | 'accent';
	/** Additional inline styles */
	style?: CSSProperties;
}

export function Badge({ children, variant = 'default', style }: BadgeProps) {
	const isAccent = variant === 'accent';

	const s: CSSProperties = {
		display: 'inline-flex',
		alignItems: 'center',
		fontFamily: lofi.font.family,
		fontSize: lofi.font.sm,
		fontWeight: lofi.font.weight.medium,
		lineHeight: 1,
		padding: `2px ${lofi.space.sm}px`,
		border: `1px ${isAccent ? 'solid' : 'dashed'} ${isAccent ? lofi.color.accent : lofi.color.border}`,
		background: isAccent ? `${lofi.color.accent}14` : 'transparent',
		color: isAccent ? lofi.color.accent : lofi.color.textMuted,
		...style,
	};

	return <span style={s}>{children}</span>;
}
