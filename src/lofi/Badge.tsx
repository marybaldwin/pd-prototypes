import type { CSSProperties, ReactNode } from 'react';
import { lofi } from './tokens';

type BadgeVariant = 'default' | 'accent' | 'success' | 'warning' | 'error';

interface BadgeProps {
	children: ReactNode;
	/** Visual variant. Default: "default" */
	variant?: BadgeVariant;
	/** Optional icon rendered before the text */
	icon?: ReactNode;
	/** Additional inline styles */
	style?: CSSProperties;
}

const variantStyles: Record<BadgeVariant, { border: string; background: string; color: string }> = {
	default: {
		border: `1px dashed ${lofi.color.border}`,
		background: 'transparent',
		color: lofi.color.textMuted,
	},
	accent: {
		border: `1px solid ${lofi.color.accent}`,
		background: `${lofi.color.accent}14`,
		color: lofi.color.accent,
	},
	success: {
		border: `1px solid ${lofi.color.success}44`,
		background: `${lofi.color.success}0a`,
		color: lofi.color.success,
	},
	warning: {
		border: `1px solid ${lofi.color.warning}44`,
		background: `${lofi.color.warning}0a`,
		color: lofi.color.warning,
	},
	error: {
		border: `1px solid ${lofi.color.error}44`,
		background: `${lofi.color.error}0a`,
		color: lofi.color.error,
	},
};

export function Badge({ children, variant = 'default', icon, style }: BadgeProps) {
	const v = variantStyles[variant];

	const s: CSSProperties = {
		display: 'inline-flex',
		alignItems: 'center',
		gap: icon ? 3 : undefined,
		fontFamily: lofi.font.family,
		fontSize: lofi.font.sm,
		fontWeight: lofi.font.weight.medium,
		lineHeight: 1,
		padding: `2px ${lofi.space.sm}px`,
		borderRadius: 3,
		border: v.border,
		background: v.background,
		color: v.color,
		...style,
	};

	return (
		<span style={s}>
			{icon}
			{children}
		</span>
	);
}
