import { motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import { lofi } from './tokens';

interface ButtonProps {
	children: ReactNode;
	/** Primary accent style */
	primary?: boolean;
	/** Disabled state */
	disabled?: boolean;
	/** Click handler */
	onClick?: () => void;
	/** Additional inline styles */
	style?: CSSProperties;
}

export function Button({
	children,
	primary = false,
	disabled = false,
	onClick,
	style,
}: ButtonProps) {
	const s: CSSProperties = {
		fontFamily: lofi.font.family,
		fontSize: lofi.font.md,
		fontWeight: lofi.font.weight.medium,
		lineHeight: 1,
		padding: `${lofi.space.sm}px ${lofi.space.md}px`,
		border: primary ? `1px solid ${lofi.color.accent}` : `1px dashed ${lofi.color.border}`,
		background: primary ? lofi.color.accent : 'transparent',
		color: primary ? lofi.color.accentText : lofi.color.text,
		cursor: disabled ? 'not-allowed' : 'pointer',
		opacity: disabled ? 0.5 : 1,
		...style,
	};

	return (
		<motion.button
			type="button"
			style={s}
			onClick={disabled ? undefined : onClick}
			disabled={disabled}
			whileHover={disabled ? undefined : { scale: 1.02 }}
			whileTap={disabled ? undefined : { scale: 0.98 }}
			transition={{ duration: 0.1 }}
		>
			{children}
		</motion.button>
	);
}
