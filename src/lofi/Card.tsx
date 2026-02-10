import type { CSSProperties, ReactNode } from 'react';
import { type SpaceKey, lofi, resolveSpace } from './tokens';
import { Text } from './Text';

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
