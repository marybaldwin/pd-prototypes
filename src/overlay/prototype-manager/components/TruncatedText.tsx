import { css } from '@emotion/css';
import type { GrafanaTheme2 } from '@grafana/data';
import { useStyles2 } from '@grafana/ui';

interface TruncatedTextProps {
	text: string;
	maxLength?: number;
	className?: string;
}

const getStyles = (theme: GrafanaTheme2) => ({
	text: css({
		fontWeight: 600,
		color: theme.colors.text.primary,
		whiteSpace: 'nowrap',
	}),
});

/**
 * Component that truncates text in the middle with ellipsis
 * e.g., "very-long-prototype-name-here" becomes "very-long-pro...name-here"
 */
export function TruncatedText({ text, maxLength = 50, className }: TruncatedTextProps) {
	const styles = useStyles2(getStyles);

	// If text is short enough, return as-is
	if (text.length <= maxLength) {
		return (
			<span className={`${styles.text} ${className || ''}`} title={text}>
				{text}
			</span>
		);
	}

	// Calculate how many characters to show on each side
	const charsToShow = maxLength - 3; // Account for "..."
	const frontChars = Math.ceil(charsToShow / 2);
	const backChars = Math.floor(charsToShow / 2);

	const truncated = `${text.substring(0, frontChars)}...${text.substring(text.length - backChars)}`;

	return (
		<span className={`${styles.text} ${className || ''}`} title={text}>
			{truncated}
		</span>
	);
}
