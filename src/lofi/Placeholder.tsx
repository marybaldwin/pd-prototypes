import type { CSSProperties } from 'react';
import { lofi } from './tokens';

interface PlaceholderProps {
	/** Descriptive label for what goes here */
	label: string;
	/** Height in px. Default: 200 */
	height?: number;
	/** Width in px. Defaults to auto (fills container) */
	width?: number;
	/** Additional inline styles */
	style?: CSSProperties;
}

export function Placeholder({ label, height = 200, width, style }: PlaceholderProps) {
	const s: CSSProperties = {
		height,
		...(width !== undefined && { width }),
		background: `repeating-linear-gradient(
			-45deg,
			transparent,
			transparent 8px,
			${lofi.color.border}18 8px,
			${lofi.color.border}18 9px
		)`,
		border: `2px dashed ${lofi.color.border}`,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		color: lofi.color.textMuted,
		fontSize: lofi.font.sm,
		fontFamily: lofi.font.family,
		fontWeight: lofi.font.weight.medium,
		letterSpacing: '0.02em',
		textTransform: 'uppercase' as const,
		...style,
	};

	return <div style={s}>{label}</div>;
}
