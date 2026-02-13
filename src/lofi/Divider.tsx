import type { CSSProperties } from 'react';
import { lofi, resolveSpace, type SpaceKey } from './tokens';

interface DividerProps {
	/** Vertical margin around the divider. Default: "sm" (8px). Pass 0 for no spacing. */
	spacing?: SpaceKey | number;
	/** Additional inline styles */
	style?: CSSProperties;
}

export function Divider({ spacing = 'sm', style }: DividerProps) {
	const margin = resolveSpace(spacing);

	const s: CSSProperties = {
		border: 'none',
		borderTop: `1px dashed ${lofi.color.border}`,
		margin: `${margin}px 0`,
		...style,
	};

	return <hr style={s} />;
}
