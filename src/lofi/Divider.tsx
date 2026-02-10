import type { CSSProperties } from 'react';
import { lofi } from './tokens';

interface DividerProps {
	/** Additional inline styles */
	style?: CSSProperties;
}

export function Divider({ style }: DividerProps) {
	const s: CSSProperties = {
		border: 'none',
		borderTop: `1px dashed ${lofi.color.border}`,
		margin: `${lofi.space.sm}px 0`,
		...style,
	};

	return <hr style={s} />;
}
