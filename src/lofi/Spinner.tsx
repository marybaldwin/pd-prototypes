import { Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { lofi } from './tokens';

interface SpinnerProps {
	/** Icon size in px. Default: 12 */
	size?: number;
	/** Spinner color. Default: lofi.color.textMuted */
	color?: string;
	/** Additional inline styles on the wrapper */
	style?: CSSProperties;
}

/**
 * Rotating loader spinner. Wraps lucide's Loader2 with a continuous
 * rotation animation.
 */
export function Spinner({ size = 12, color = lofi.color.textMuted, style }: SpinnerProps) {
	return (
		<motion.div
			animate={{ rotate: 360 }}
			transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: 'linear' }}
			style={{
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				width: size,
				height: size,
				flexShrink: 0,
				...style,
			}}
		>
			<Loader2 size={size} color={color} />
		</motion.div>
	);
}
