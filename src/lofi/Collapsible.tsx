import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import { useState } from 'react';
import { lofi } from './tokens';

interface CollapsibleProps {
	/** Header content — rendered next to the chevron */
	title: ReactNode;
	/** Collapsible body */
	children: ReactNode;
	/** Initial open state. Default: false */
	defaultOpen?: boolean;
	/** Animation duration in seconds. Default: 0.15 */
	duration?: number;
	/** Additional inline styles on the outer wrapper */
	style?: CSSProperties;
}

/**
 * Collapsible section with animated chevron and height transition.
 * Renders a clickable header row and an animated content region.
 */
export function Collapsible({
	title,
	children,
	defaultOpen = false,
	duration = 0.15,
	style,
}: CollapsibleProps) {
	const [open, setOpen] = useState(defaultOpen);

	return (
		<div style={style}>
			<button
				type="button"
				onClick={() => setOpen((o) => !o)}
				style={{
					display: 'flex',
					alignItems: 'center',
					gap: 4,
					padding: 0,
					cursor: 'pointer',
					fontFamily: lofi.font.family,
					fontSize: lofi.font.sm,
					color: lofi.color.textMuted,
				}}
			>
				<motion.div
					animate={{ rotate: open ? 90 : 0 }}
					transition={{ duration }}
					style={{ display: 'flex', alignItems: 'center' }}
				>
					<ChevronRight size={12} />
				</motion.div>
				{title}
			</button>
			<AnimatePresence initial={false}>
				{open && (
					<motion.div
						initial={{ opacity: 0, height: 0 }}
						animate={{ opacity: 1, height: 'auto' }}
						exit={{ opacity: 0, height: 0 }}
						transition={{ duration }}
						style={{ overflow: 'hidden' }}
					>
						{children}
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
