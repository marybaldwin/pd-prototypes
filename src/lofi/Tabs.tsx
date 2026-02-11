import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { lofi } from './tokens';

export interface Tab {
	id: string;
	label: string;
}

interface TabsProps {
	/** Tab items to display */
	items: Tab[];
	/** Currently active tab id */
	active: string;
	/** Called when a tab is selected */
	onSelect: (id: string) => void;
	/** Additional inline styles for the bar */
	style?: CSSProperties;
}

/**
 * Minimal monospace tab bar for switching between concepts in a container prototype.
 *
 * Uppercase labels, opacity-based active state, dashed bottom border.
 * Designed to sit at the top of the viewport as the primary concept nav.
 */
export function Tabs({ items, active, onSelect, style }: TabsProps) {
	const bar: CSSProperties = {
		display: 'flex',
		gap: lofi.space.md,
		padding: `${lofi.space.sm}px ${lofi.space.md}px`,
		borderBottom: `1px dashed ${lofi.color.border}`,
		...style,
	};

	const tab = (isActive: boolean): CSSProperties => ({
		fontFamily: lofi.font.mono,
		fontSize: lofi.font.sm,
		fontWeight: lofi.font.weight.medium,
		textTransform: 'uppercase',
		letterSpacing: '0.05em',
		color: isActive ? lofi.color.text : lofi.color.textMuted,
		background: 'none',
		border: 'none',
		padding: `${lofi.space.xs}px 0`,
		cursor: 'pointer',
		opacity: isActive ? 1 : 0.6,
	});

	return (
		<div style={bar}>
			{items.map((item) => (
				<motion.button
					key={item.id}
					type="button"
					style={tab(item.id === active)}
					onClick={() => onSelect(item.id)}
					animate={{ opacity: item.id === active ? 1 : 0.6 }}
					whileHover={{ opacity: 1 }}
					transition={{ duration: 0.15 }}
				>
					{item.label}
				</motion.button>
			))}
		</div>
	);
}
