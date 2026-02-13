import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { lofi } from './tokens';

interface SkeletonProps {
	/** Width — number (px) or string (e.g. "60%") */
	width: number | string;
	/** Height in px. Default: 14 */
	height?: number;
	/** Additional inline styles */
	style?: CSSProperties;
}

/**
 * Pulsing placeholder for loading states.
 * Use instead of Placeholder when you need inline skeleton lines
 * (e.g. text that hasn't loaded yet).
 */
export function Skeleton({ width, height = 14, style }: SkeletonProps) {
	return (
		<motion.div
			animate={{ opacity: [0.4, 0.7, 0.4] }}
			transition={{ duration: 1.5, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
			style={{
				width,
				height,
				borderRadius: 4,
				background: lofi.color.border,
				...style,
			}}
		/>
	);
}
