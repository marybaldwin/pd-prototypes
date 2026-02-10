import type { CSSProperties } from 'react';
import { lofi } from './tokens';

interface InputProps {
	/** Label displayed above the input */
	label?: string;
	/** Placeholder text */
	placeholder?: string;
	/** Controlled value */
	value?: string;
	/** Change handler */
	onChange?: (value: string) => void;
	/** Input type. Default: "text" */
	type?: string;
	/** Additional inline styles for the wrapper */
	style?: CSSProperties;
}

export function Input({ label, placeholder, value, onChange, type = 'text', style }: InputProps) {
	const wrapperStyle: CSSProperties = {
		display: 'flex',
		flexDirection: 'column',
		gap: lofi.space.xs,
		...style,
	};

	const labelStyle: CSSProperties = {
		fontFamily: lofi.font.family,
		fontSize: lofi.font.sm,
		fontWeight: lofi.font.weight.medium,
		color: lofi.color.textMuted,
	};

	const inputStyle: CSSProperties = {
		fontFamily: lofi.font.family,
		fontSize: lofi.font.md,
		padding: `${lofi.space.sm}px ${lofi.space.sm}px`,
		border: `1px dashed ${lofi.color.border}`,
		background: lofi.color.surface,
		color: lofi.color.text,
		outline: 'none',
	};

	const id = label ? `lofi-input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined;

	return (
		<div style={wrapperStyle}>
			{label && (
				<label htmlFor={id} style={labelStyle}>
					{label}
				</label>
			)}
			<input
				id={id}
				type={type}
				placeholder={placeholder}
				value={value}
				onChange={onChange ? (e) => onChange(e.target.value) : undefined}
				style={inputStyle}
			/>
		</div>
	);
}
