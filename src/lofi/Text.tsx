import type { CSSProperties, ElementType, ReactNode } from 'react';
import { lofi } from './tokens';

interface TextProps {
	children: ReactNode;
	/** Font size variant. Default: "md" */
	size?: 'sm' | 'md' | 'lg';
	/** Use bold font weight */
	bold?: boolean;
	/** Use muted text color */
	muted?: boolean;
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
	bold = false,
	muted = false,
	element: Element = 'p',
	style,
}: TextProps) {
	const s: CSSProperties = {
		fontFamily: lofi.font.family,
		fontSize: sizeMap[size],
		fontWeight: bold ? lofi.font.weight.bold : lofi.font.weight.normal,
		color: muted ? lofi.color.textMuted : lofi.color.text,
		lineHeight: 1.5,
		margin: 0,
		...style,
	};

	return <Element style={s}>{children}</Element>;
}
