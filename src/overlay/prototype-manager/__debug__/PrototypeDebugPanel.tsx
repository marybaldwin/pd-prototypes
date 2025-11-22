/**
 * Debug Panel for Prototype Manager
 * Interactive UI controls to simulate all possible states and scenarios
 */

import { css } from '@emotion/css';
import type { GrafanaTheme2 } from '@grafana/data';
import {
	Alert,
	Button,
	Checkbox,
	Combobox,
	type ComboboxOption,
	Divider,
	InlineField,
	Input,
	RadioButtonGroup,
	Stack,
	Text,
	useStyles2,
} from '@grafana/ui';
import { ComponentState } from '../../api';
import { PRESET_SCENARIOS, type PresetScenarioKey } from '../__fixtures__/mockPrototypeData';
import { useDebugContext } from './DebugContext';

const getStyles = (theme: GrafanaTheme2) => ({
	panel: css({
		padding: theme.spacing(2),
		backgroundColor: theme.colors.background.secondary,
		border: `2px solid ${theme.colors.warning.border}`,
		borderRadius: theme.shape.radius.default,
		marginBottom: theme.spacing(2),
	}),
	header: css({
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: theme.spacing(2),
	}),
	title: css({
		fontSize: theme.typography.h5.fontSize,
		fontWeight: theme.typography.h5.fontWeight,
		color: theme.colors.text.primary,
		margin: 0,
		display: 'flex',
		alignItems: 'center',
		gap: theme.spacing(1),
	}),
	badge: css({
		backgroundColor: theme.colors.warning.main,
		color: theme.colors.warning.contrastText,
		padding: theme.spacing(0.5, 1),
		borderRadius: theme.shape.radius.default,
		fontSize: theme.typography.bodySmall.fontSize,
		fontWeight: 600,
		textTransform: 'uppercase',
		letterSpacing: '0.05em',
	}),
	section: css({
		marginBottom: theme.spacing(2),
	}),
	sectionTitle: css({
		fontSize: theme.typography.body.fontSize,
		fontWeight: 600,
		color: theme.colors.text.primary,
		marginBottom: theme.spacing(1),
	}),
	comboboxWrapper: css({
		width: '100%',
	}),
	inlineFieldWrapper: css({
		marginBottom: theme.spacing(1),
	}),
	numberInput: css({
		width: 60,
	}),
	presetDescription: css({
		fontSize: theme.typography.bodySmall.fontSize,
		color: theme.colors.text.secondary,
		marginTop: theme.spacing(0.5),
		fontStyle: 'italic',
	}),
	radioGroup: css({
		marginTop: theme.spacing(1),
	}),
});

export function PrototypeDebugPanel() {
	const styles = useStyles2(getStyles);
	const debug = useDebugContext();

	// Convert preset scenarios to combobox options
	const presetOptions: Array<ComboboxOption<PresetScenarioKey>> = Object.entries(
		PRESET_SCENARIOS,
	).map(([key, preset]) => ({
		label: preset.label,
		value: key as PresetScenarioKey,
		description: preset.description,
	}));

	// Component state options
	const componentStateOptions = [
		{ label: 'Normal', value: ComponentState.Normal },
		{ label: 'Loading', value: ComponentState.Loading },
		{ label: 'Error', value: ComponentState.Error },
	];

	const handleEnableToggle = (e: React.FormEvent<HTMLInputElement>) => {
		const enabled = e.currentTarget.checked;
		debug.setEnabled(enabled);
		if (enabled && !debug.prototypeListData) {
			// Load the current scenario when enabling
			debug.loadPreset(debug.currentScenario);
		}
	};

	const handleScenarioChange = (option: ComboboxOption<PresetScenarioKey>) => {
		if (option.value) {
			debug.loadPreset(option.value);
		}
	};

	const handleComponentStateChange = (value: ComponentState) => {
		debug.setComponentState(value);
	};

	const handleReset = () => {
		debug.reset();
	};

	const currentPreset = PRESET_SCENARIOS[debug.currentScenario];

	return (
		<div className={styles.panel}>
			<div className={styles.header}>
				<h3 className={styles.title}>
					<span>⚙️</span>
					Debug Panel
				</h3>
				<span className={styles.badge}>Testing Mode</span>
			</div>

			<Alert severity="info" title="Debug Mode Active">
				All data is mocked. No real git operations will be performed.
			</Alert>

			<Divider spacing={2} />

			{/* Enable/Disable Debug Mode */}
			<div className={styles.section}>
				<Checkbox
					label="Enable Debug Mode"
					checked={debug.enabled}
					onChange={handleEnableToggle}
					description="Override API responses with mock data"
				/>
			</div>

			{debug.enabled && (
				<>
					<Divider spacing={2} />

					{/* Scenario Presets */}
					<div className={styles.section}>
						<div className={styles.sectionTitle}>Scenario Preset</div>
						<div className={styles.comboboxWrapper}>
							<Combobox
								options={presetOptions}
								value={debug.currentScenario}
								onChange={handleScenarioChange}
								placeholder="Select a scenario..."
								aria-label="Select test scenario"
							/>
						</div>
						{currentPreset && (
							<div className={styles.presetDescription}>{currentPreset.description}</div>
						)}
					</div>

					<Divider spacing={2} />

					{/* Git Status Overrides */}
					<div className={styles.section}>
						<div className={styles.sectionTitle}>Git Status</div>
						<Stack direction="column" gap={1}>
							<Checkbox
								label="Has uncommitted changes"
								checked={debug.hasUncommittedChanges}
								onChange={(e) => debug.setHasUncommittedChanges(e.currentTarget.checked)}
							/>

							<div className={styles.inlineFieldWrapper}>
								<InlineField label="Ahead" labelWidth={10}>
									<Input
										type="number"
										value={debug.aheadCount}
										onChange={(e) => debug.setAheadCount(Number(e.currentTarget.value))}
										min={0}
										className={styles.numberInput}
										aria-label="Commits ahead"
									/>
								</InlineField>
							</div>

							<div className={styles.inlineFieldWrapper}>
								<InlineField label="Behind" labelWidth={10}>
									<Input
										type="number"
										value={debug.behindCount}
										onChange={(e) => debug.setBehindCount(Number(e.currentTarget.value))}
										min={0}
										className={styles.numberInput}
										aria-label="Commits behind"
									/>
								</InlineField>
							</div>
						</Stack>
					</div>

					<Divider spacing={2} />

					{/* Component State */}
					<div className={styles.section}>
						<div className={styles.sectionTitle}>Component State</div>
						<div className={styles.radioGroup}>
							<RadioButtonGroup
								options={componentStateOptions}
								value={debug.componentState}
								onChange={handleComponentStateChange}
								fullWidth
							/>
						</div>

						{debug.componentState === ComponentState.Error && (
							<Stack direction="column" gap={1}>
								<div style={{ marginTop: 8 }}>
									<Text variant="bodySmall" color="secondary">
										Error message:
									</Text>
								</div>
								<Input
									value={debug.errorMessage}
									onChange={(e) => debug.setErrorMessage(e.currentTarget.value)}
									placeholder="Enter error message..."
									aria-label="Error message"
								/>
							</Stack>
						)}
					</div>

					<Divider spacing={2} />

					{/* Current State Summary */}
					<div className={styles.section}>
						<div className={styles.sectionTitle}>Current State</div>
						<Stack direction="column" gap={0.5}>
							<Text variant="bodySmall" color="secondary">
								Branch: <strong>{debug.prototypeListData?.currentBranch || 'Unknown'}</strong>
							</Text>
							<Text variant="bodySmall" color="secondary">
								Is main: <strong>{debug.prototypeListData?.isOnMainBranch ? 'Yes' : 'No'}</strong>
							</Text>
							<Text variant="bodySmall" color="secondary">
								Prototypes: <strong>{debug.prototypeListData?.prototypes.length || 0}</strong>
							</Text>
							<Text variant="bodySmall" color="secondary">
								Uncommitted changes: <strong>{debug.hasUncommittedChanges ? 'Yes' : 'No'}</strong>
							</Text>
							{debug.aheadCount > 0 && (
								<Text variant="bodySmall" color="secondary">
									Ahead: <strong>{debug.aheadCount} commits</strong>
								</Text>
							)}
							{debug.behindCount > 0 && (
								<Text variant="bodySmall" color="secondary">
									Behind: <strong>{debug.behindCount} commits</strong>
								</Text>
							)}
						</Stack>
					</div>

					<Divider spacing={2} />

					{/* Reset Button */}
					<Button
						variant="secondary"
						fill="outline"
						onClick={handleReset}
						fullWidth
						aria-label="Reset debug settings"
					>
						Reset to Real Data
					</Button>
				</>
			)}
		</div>
	);
}
