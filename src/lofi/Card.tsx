import type { CSSProperties, ReactNode } from 'react';
import { Text } from './Text';
import { lofi, resolveSpace, type SpaceKey } from './tokens';

interface CardProps {
	children?: ReactNode;
	/** Optional card title */
	title?: string;
	/** Padding — token key or px number. Default: "md" */
	padding?: SpaceKey | number;
	/** Additional inline styles */
	style?: CSSProperties;
}

export function Card({ children, title, padding = 'md', style }: CardProps) {
	const s: CSSProperties = {
		border: `1px dashed ${lofi.color.border}`,
		background: lofi.color.surface,
		padding: resolveSpace(padding),
		display: 'flex',
		flexDirection: 'column',
		gap: lofi.space.sm,
		...style,
	};

	return (
		<div style={s}>
			{title && (
				<Text size="md" bold>
					{title}
				</Text>
			)}
			{children}
		</div>
	);
}
