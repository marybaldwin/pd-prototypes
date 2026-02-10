import type { CSSProperties, ReactNode } from 'react';
import { type SpaceKey, lofi, resolveSpace } from './tokens';

interface BoxProps {
	children?: ReactNode;
	/** Flex direction. Default: "column" */
	direction?: 'row' | 'column';
	/** Gap between children — token key or px number */
	gap?: SpaceKey | number;
	/** Padding — token key or px number */
	padding?: SpaceKey | number;
	/** Show dashed wireframe border */
	border?: boolean;
	/** flex: 1 — fill available space */
	fill?: boolean;
	/** Align items (cross axis) */
	align?: CSSProperties['alignItems'];
	/** Justify content (main axis) */
	justify?: CSSProperties['justifyContent'];
	/** Flex wrap */
	wrap?: boolean;
	/** Additional inline styles */
	style?: CSSProperties;
}

export function Box({
	children,
	direction = 'column',
	gap,
	padding,
	border = false,
	fill = false,
	align,
	justify,
	wrap = false,
	style,
}: BoxProps) {
	const s: CSSProperties = {
		display: 'flex',
		flexDirection: direction,
		fontFamily: lofi.font.family,
		...(gap !== undefined && { gap: resolveSpace(gap) }),
		...(padding !== undefined && { padding: resolveSpace(padding) }),
		...(border && {
			border: `1px dashed ${lofi.color.border}`,
		}),
		...(fill && { flex: 1 }),
		...(align && { alignItems: align }),
		...(justify && { justifyContent: justify }),
		...(wrap && { flexWrap: 'wrap' }),
		...style,
	};

	return <div style={s}>{children}</div>;
}
