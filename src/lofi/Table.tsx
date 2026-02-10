import type { CSSProperties } from 'react';
import { lofi } from './tokens';

interface TableProps {
	/** Column header labels */
	columns: string[];
	/** Row data — each row is an array of cell strings */
	rows: string[][];
	/** Additional inline styles */
	style?: CSSProperties;
}

export function Table({ columns, rows, style }: TableProps) {
	const tableStyle: CSSProperties = {
		width: '100%',
		borderCollapse: 'collapse',
		fontFamily: lofi.font.family,
		fontSize: lofi.font.md,
		color: lofi.color.text,
		...style,
	};

	const thStyle: CSSProperties = {
		textAlign: 'left',
		fontWeight: lofi.font.weight.bold,
		fontSize: lofi.font.sm,
		color: lofi.color.textMuted,
		textTransform: 'uppercase',
		letterSpacing: '0.04em',
		padding: `${lofi.space.sm}px ${lofi.space.sm}px`,
		borderBottom: `1px dashed ${lofi.color.border}`,
	};

	const tdStyle: CSSProperties = {
		padding: `${lofi.space.sm}px ${lofi.space.sm}px`,
		borderBottom: `1px dashed ${lofi.color.border}`,
	};

	return (
		<table style={tableStyle}>
			<thead>
				<tr>
					{columns.map((col) => (
						<th key={col} style={thStyle}>
							{col}
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{rows.map((row, rowIdx) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: stable row data
					<tr key={rowIdx}>
						{row.map((cell, cellIdx) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: stable cell data
							<td key={cellIdx} style={tdStyle}>
								{cell}
							</td>
						))}
					</tr>
				))}
			</tbody>
		</table>
	);
}
