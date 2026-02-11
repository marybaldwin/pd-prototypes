import type { CSSProperties } from 'react';
import { lofi } from './tokens';

interface CheckboxProps {
	/** Whether the checkbox is checked */
	checked?: boolean;
	/** Change handler */
	onChange?: (checked: boolean) => void;
	/** Optional label text displayed beside the checkbox */
	label?: string;
	/** Accessible name when no visible label is provided */
	ariaLabel?: string;
	/** Additional inline styles for the wrapper */
	style?: CSSProperties;
}

export function Checkbox({ checked = false, onChange, label, ariaLabel, style }: CheckboxProps) {
	const size = 16;
	const borderColor = checked ? lofi.color.accent : lofi.color.border;

	const wrapperStyle: CSSProperties = {
		display: 'inline-flex',
		alignItems: 'center',
		gap: lofi.space.xs,
		cursor: onChange ? 'pointer' : 'default',
		...style,
	};

	const boxStyle: CSSProperties = {
		width: size,
		height: size,
		border: `1.5px ${checked ? 'solid' : 'dashed'} ${borderColor}`,
		borderRadius: 2,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		background: checked ? lofi.color.accent : 'transparent',
		transition: 'border-color 0.15s, background 0.15s',
		flexShrink: 0,
	};

	const checkStyle: CSSProperties = {
		width: 10,
		height: 10,
		color: lofi.color.accentText,
		strokeWidth: 3,
	};

	return (
		<label style={wrapperStyle}>
			<input
				type="checkbox"
				checked={checked}
				onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
				aria-label={label ? undefined : ariaLabel}
				style={{
					position: 'absolute',
					opacity: 0,
					width: 0,
					height: 0,
					pointerEvents: 'none',
				}}
			/>
			<span style={boxStyle}>
				{checked && (
					<svg viewBox="0 0 10 10" fill="none" style={checkStyle} aria-hidden="true">
						<path
							d="M2 5.5L4.5 8L8.5 2.5"
							stroke="currentColor"
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
					</svg>
				)}
			</span>
			{label && (
				<span
					style={{
						fontFamily: lofi.font.family,
						fontSize: lofi.font.md,
						color: lofi.color.text,
					}}
				>
					{label}
				</span>
			)}
		</label>
	);
}
