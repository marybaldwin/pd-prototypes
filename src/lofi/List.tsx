import type { CSSProperties, ReactNode } from 'react';
import { lofi } from './tokens';

interface ListItem {
	/** Unique key for the item */
	id: string;
	/** Primary label */
	label: string;
	/** Optional secondary text */
	secondary?: string;
	/** Optional trailing content (badge, status, etc.) */
	trailing?: ReactNode;
}

interface ListProps {
	/** List items */
	items: ListItem[];
	/** Currently selected item id */
	selected?: string;
	/** Called when an item is clicked */
	onSelect?: (id: string) => void;
	/** Show dashed border around the list. Default: true */
	border?: boolean;
	/** Additional inline styles */
	style?: CSSProperties;
}

export function List({ items, selected, onSelect, border = true, style }: ListProps) {
	const containerStyle: CSSProperties = {
		display: 'flex',
		flexDirection: 'column',
		background: lofi.color.surface,
		...(border && { border: `1px dashed ${lofi.color.border}` }),
		...style,
	};

	return (
		<div style={containerStyle}>
			{items.map((item, idx) => {
				const isSelected = item.id === selected;
				const isLast = idx === items.length - 1;

				const itemStyle: CSSProperties = {
					fontFamily: lofi.font.family,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: lofi.space.sm,
					padding: `${lofi.space.sm}px ${lofi.space.md}px`,
					background: isSelected ? `${lofi.color.accent}10` : 'transparent',
					border: 'none',
					borderLeft: `2px solid ${isSelected ? lofi.color.accent : 'transparent'}`,
					borderBottom: isLast ? 'none' : `1px dashed ${lofi.color.border}`,
					cursor: onSelect ? 'pointer' : 'default',
					textAlign: 'left',
					width: '100%',
				};

				const labelStyle: CSSProperties = {
					fontSize: lofi.font.md,
					fontWeight: isSelected ? lofi.font.weight.bold : lofi.font.weight.normal,
					color: isSelected ? lofi.color.accent : lofi.color.text,
				};

				const secondaryStyle: CSSProperties = {
					fontSize: lofi.font.sm,
					color: lofi.color.textMuted,
					marginTop: 2,
				};

				return (
					<button key={item.id} type="button" style={itemStyle} onClick={() => onSelect?.(item.id)}>
						<div>
							<div style={labelStyle}>{item.label}</div>
							{item.secondary && <div style={secondaryStyle}>{item.secondary}</div>}
						</div>
						{item.trailing && <div>{item.trailing}</div>}
					</button>
				);
			})}
		</div>
	);
}
