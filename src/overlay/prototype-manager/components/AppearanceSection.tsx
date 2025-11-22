import { css } from '@emotion/css';
import type { GrafanaTheme2 } from '@grafana/data';
import {
	Combobox,
	type ComboboxOption,
	InlineField,
	Stack,
	Switch,
	Text,
	useStyles2,
} from '@grafana/ui';
import { AVAILABLE_THEMES, type ThemeId } from '../../../ThemeProvider';

interface AppearanceSectionProps {
	themeId: ThemeId;
	onThemeChange: (option: ComboboxOption<ThemeId>) => void;
	showAppChrome: boolean;
	onShowAppChromeChange: (checked: boolean) => void;
	showAppToolbar: boolean;
	onShowAppToolbarChange: (checked: boolean) => void;
}

const getStyles = (theme: GrafanaTheme2) => ({
	comboboxWrapper: css({
		maxWidth: 210,
	}),
	clickableLabel: css({
		cursor: 'pointer',
		display: 'flex',
		alignItems: 'center',
	}),
	clickableLabelDisabled: css({
		cursor: 'not-allowed',
		display: 'flex',
		alignItems: 'center',
		opacity: 0.4,
	}),
	indentedField: css({
		marginLeft: theme.spacing(4.75),
		paddingLeft: theme.spacing(0.25),
		position: 'relative',
		'&::before': {
			content: '""',
			position: 'absolute',
			left: theme.spacing(-2.8),
			top: theme.spacing(-1),
			width: theme.spacing(2.5),
			height: theme.spacing(2.3),
			borderLeft: `2px solid ${theme.colors.border.medium}`,
			borderBottom: `2px solid ${theme.colors.border.medium}`,
			borderBottomLeftRadius: theme.spacing(0.75),
		},
	}),
});

export function AppearanceSection({
	themeId,
	onThemeChange,
	showAppChrome,
	onShowAppChromeChange,
	showAppToolbar,
	onShowAppToolbarChange,
}: AppearanceSectionProps) {
	const styles = useStyles2(getStyles);

	return (
		<Stack direction="column" gap={2.5}>
			<InlineField label="Theme" labelWidth={10}>
				<div className={styles.comboboxWrapper}>
					<Combobox
						options={AVAILABLE_THEMES}
						value={themeId}
						onChange={onThemeChange}
						width={21}
					/>
				</div>
			</InlineField>

			<Stack direction="column" gap={1.5}>
				<Stack direction="row" gap={1} alignItems="center">
					<Switch
						value={showAppChrome}
						onChange={(e) => onShowAppChromeChange(e.currentTarget.checked)}
					/>
					{/* biome-ignore lint/a11y/useSemanticElements: Using span for styled label next to checkbox */}
					<span
						onClick={() => onShowAppChromeChange(!showAppChrome)}
						onKeyDown={(e) => {
							if (e.key === 'Enter' || e.key === ' ') {
								e.preventDefault();
								onShowAppChromeChange(!showAppChrome);
							}
						}}
						role="button"
						tabIndex={0}
						className={styles.clickableLabel}
					>
						<Text variant="bodySmall">Show app chrome</Text>
					</span>
				</Stack>

				<div className={styles.indentedField}>
					<Stack direction="row" gap={1} alignItems="center">
						<Switch
							value={showAppToolbar}
							onChange={(e) => onShowAppToolbarChange(e.currentTarget.checked)}
							disabled={!showAppChrome}
						/>
						{/* biome-ignore lint/a11y/useSemanticElements: Using span for styled label next to checkbox */}
						<span
							onClick={() => showAppChrome && onShowAppToolbarChange(!showAppToolbar)}
							onKeyDown={(e) => {
								if (showAppChrome && (e.key === 'Enter' || e.key === ' ')) {
									e.preventDefault();
									onShowAppToolbarChange(!showAppToolbar);
								}
							}}
							role="button"
							tabIndex={showAppChrome ? 0 : -1}
							className={showAppChrome ? styles.clickableLabel : styles.clickableLabelDisabled}
						>
							<Text variant="bodySmall">Show toolbar</Text>
						</span>
					</Stack>
				</div>
			</Stack>
		</Stack>
	);
}
