import { css } from '@emotion/css';
import type { GrafanaTheme2 } from '@grafana/data';
import { Field, Icon, Input, useStyles2 } from '@grafana/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../../api';

const getStyles = (theme: GrafanaTheme2) => ({
	fieldWrapper: css({
		position: 'relative',
	}),
	errorMessage: css({
		fontSize: theme.typography.bodySmall.fontSize,
		color: theme.colors.error.text,
		fontWeight: theme.typography.fontWeightMedium,
		marginLeft: 'auto',
	}),
	errorIcon: css({
		color: theme.colors.error.text,
	}),
	successIcon: css({
		color: theme.colors.success.text,
	}),
	labelWithHint: css({
		display: 'flex',
		alignItems: 'baseline',
		gap: theme.spacing(1),
		fontSize: theme.typography.bodySmall.fontSize,
		fontWeight: theme.typography.fontWeightMedium,
		marginBottom: theme.spacing(0.5),
	}),
	labelHint: css({
		fontSize: theme.typography.bodySmall.fontSize,
		color: theme.colors.text.secondary,
		fontWeight: theme.typography.fontWeightRegular,
	}),
});

interface PrototypeNameFieldProps {
	value: string;
	onChange: (value: string) => void;
	onValidationChange?: (isValid: boolean) => void;
	onKeyDown?: (e: React.KeyboardEvent) => void;
	disabled?: boolean;
	placeholder?: string;
	excludeName?: string; // For rename modal - exclude current name from validation
	label?: string; // Custom label text (defaults to "Prototype name")
}

export function PrototypeNameField({
	value,
	onChange,
	onValidationChange,
	onKeyDown,
	disabled,
	placeholder = 'prototype-name',
	excludeName,
	label = 'Prototype name',
}: PrototypeNameFieldProps) {
	const styles = useStyles2(getStyles);
	const inputRef = useRef<HTMLInputElement>(null);
	const [validationError, setValidationError] = useState('');
	const [validationSuccess, setValidationSuccess] = useState(false);
	const [isValidating, setIsValidating] = useState(false);
	const [isTyping, setIsTyping] = useState(false);

	// Focus input after modal is rendered
	useEffect(() => {
		const timer = setTimeout(() => {
			inputRef.current?.focus();
		}, 100);
		return () => clearTimeout(timer);
	}, []);

	// Validate name format
	const validateNameFormat = useCallback(
		(name: string): boolean => {
			if (name.length < 2) {
				setValidationError('Name must be at least 2 characters');
				return false;
			}

			if (name.length > 60) {
				setValidationError('Name must be 60 characters or less');
				return false;
			}

			if (!/^[a-z0-9_-]+$/.test(name)) {
				setValidationError('Use only lowercase letters, numbers, hyphens, and underscores');
				return false;
			}

			if (excludeName && name === excludeName) {
				setValidationError('New name must be different');
				return false;
			}

			return true;
		},
		[excludeName],
	);

	// Check if name is available (debounced)
	useEffect(() => {
		if (!value || value.length < 2) {
			setValidationError('');
			setValidationSuccess(false);
			setIsTyping(false);
			onValidationChange?.(false);
			return;
		}

		if (!validateNameFormat(value)) {
			setValidationSuccess(false);
			setIsTyping(false);
			onValidationChange?.(false);
			return;
		}

		// Show typing indicator immediately
		setIsTyping(true);

		const timer = setTimeout(async () => {
			setIsTyping(false);
			setIsValidating(true);
			try {
				const result = await api.validatePrototype(value);
				if (result.exists) {
					setValidationError('Name exists');
					setValidationSuccess(false);
					onValidationChange?.(false);
				} else {
					setValidationError('');
					setValidationSuccess(true);
					onValidationChange?.(true);
				}
			} catch (_error) {
				setValidationError('Failed to validate name');
				setValidationSuccess(false);
				onValidationChange?.(false);
			} finally {
				setIsValidating(false);
			}
		}, 500);

		return () => clearTimeout(timer);
	}, [value, validateNameFormat, onValidationChange]);

	const handleNameChange = (inputValue: string) => {
		// Normalize to kebab-case (only a-z, 0-9, and -)
		const normalized = inputValue
			.toLowerCase()
			.replace(/[^a-z0-9-]/g, '')
			.replace(/-+/g, '-')
			.replace(/^-+/, '');
		onChange(normalized);
	};

	// Determine input suffix icon
	const getSuffix = () => {
		if (isTyping || isValidating) {
			return <Icon name="fa fa-spinner" />;
		}
		if (validationSuccess) {
			return <Icon name="check" className={styles.successIcon} title="Name is available" />;
		}
		if (validationError) {
			return (
				<Icon name="exclamation-triangle" className={styles.errorIcon} title={validationError} />
			);
		}
		return undefined;
	};

	let ariaDescribedBy: string | undefined;
	if (validationError) {
		ariaDescribedBy = 'name-error';
	} else if (validationSuccess) {
		ariaDescribedBy = 'name-success';
	}

	return (
		<div className={styles.fieldWrapper}>
			<div className={styles.labelWithHint}>
				<span>{label}</span>
				<span className={styles.labelHint}>(kebab-case)</span>
				{validationError && (
					<span id="name-error" className={styles.errorMessage}>
						{validationError}
					</span>
				)}
			</div>
			<Field invalid={!!validationError}>
				<Input
					ref={inputRef}
					value={value}
					onChange={(e) => handleNameChange(e.currentTarget.value)}
					onKeyDown={onKeyDown}
					placeholder={placeholder}
					disabled={disabled}
					suffix={getSuffix()}
					aria-describedby={ariaDescribedBy}
					aria-invalid={!!validationError}
					spellCheck={false}
				/>
			</Field>
		</div>
	);
}
