import type { CSSProperties, ElementType, ReactNode } from 'react';
import { lofi } from './tokens';

interface TextProps {
	children: ReactNode;
	/** Font size variant. Default: "md" */
	size?: 'sm' | 'md' | 'lg';
	/** Font weight. Default: "normal". `bold` prop is a shorthand for weight="bold". */
	weight?: 'normal' | 'medium' | 'bold';
	/** Shorthand for weight="bold" */
	bold?: boolean;
	/** Use muted text color */
	muted?: boolean;
	/** Truncate with ellipsis (single line) */
	truncate?: boolean;
	/** HTML element to render. Default: "p" */
	element?: ElementType;
	/** Additional inline styles */
	style?: CSSProperties;
}

const sizeMap = {
	sm: lofi.font.sm,
	md: lofi.font.md,
	lg: lofi.font.lg,
} as const;

export function Text({
	children,
	size = 'md',
	weight,
	bold = false,
	muted = false,
	truncate = false,
	element: Element = 'p',
	style,
}: TextProps) {
	let resolvedWeight: string = lofi.font.weight.normal;
	if (weight) {
		resolvedWeight = lofi.font.weight[weight];
	} else if (bold) {
		resolvedWeight = lofi.font.weight.bold;
	}

	const s: CSSProperties = {
		fontFamily: lofi.font.family,
		fontSize: sizeMap[size],
		fontWeight: resolvedWeight,
		color: muted ? lofi.color.textMuted : lofi.color.text,
		lineHeight: 1.5,
		margin: 0,
		...(truncate && {
			overflow: 'hidden',
			textOverflow: 'ellipsis',
			whiteSpace: 'nowrap',
		}),
		...style,
	};

	return <Element style={s}>{children}</Element>;
}
