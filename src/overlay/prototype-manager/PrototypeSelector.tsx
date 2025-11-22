import { css } from '@emotion/css';
import type { GrafanaTheme2 } from '@grafana/data';
import {
	Alert,
	ButtonGroup,
	Combobox,
	type ComboboxOption,
	Dropdown,
	Menu,
	Stack,
	ToolbarButton,
	useStyles2,
} from '@grafana/ui';
import { useMemo } from 'react';
import * as api from '../api';
import { PrototypeActionsMenu } from './components/PrototypeActionsMenu';
import { getPrototypeName } from './utils/prototypeName';

interface PrototypeSelectorProps {
	prototypes: api.PrototypeInfo[];
	currentBranch: string;
	isOnMainBranch: boolean;
	hasUncommittedChanges: boolean;
	onSelect: (option: ComboboxOption<string>) => void;
	onCreate: () => void;
	onCreateFromMain?: () => void;
	onConvertToPrototype?: () => void;
	onPublish?: () => void;
	onRename?: () => void;
	onDelete?: () => void;
	isLoading?: boolean;
	isPublishing?: boolean;
}

function formatTimeAgo(dateStr: string): string {
	const date = new Date(dateStr);
	const now = new Date();
	const diffMs = now.getTime() - date.getTime();
	const diffMins = Math.floor(diffMs / 60000);
	const diffHours = Math.floor(diffMs / 3600000);
	const diffDays = Math.floor(diffMs / 86400000);

	if (diffMins < 1) return 'just now';
	if (diffMins < 60) return `${diffMins}m ago`;
	if (diffHours < 24) return `${diffHours}h ago`;
	if (diffDays < 7) return `${diffDays}d ago`;
	return date.toLocaleDateString();
}

function isDetachedHead(currentBranch: string): boolean {
	// Detached HEAD state is reported as 'unknown' by the backend,
	// or might be empty/null
	return !currentBranch || currentBranch === 'unknown';
}

const getStyles = (_theme: GrafanaTheme2) => ({
	tooltipContent: css({
		maxWidth: 250,
	}),
});

export function PrototypeSelector({
	prototypes,
	currentBranch,
	isOnMainBranch,
	hasUncommittedChanges,
	onSelect,
	onCreate,
	onCreateFromMain,
	onConvertToPrototype,
	onPublish,
	onRename,
	onDelete,
	isLoading = false,
	isPublishing = false,
}: PrototypeSelectorProps) {
	const _styles = useStyles2(getStyles);

	// Get current prototype for menu actions
	const currentPrototype = useMemo(() => {
		return prototypes.find((p) => p.isCurrent);
	}, [prototypes]);

	const options = useMemo(() => {
		const opts: Array<ComboboxOption<string>> = [];

		// Add prototypes sorted by last modified
		prototypes.forEach((prototype) => {
			// Build rich label with status indicators
			// 📍 = Local only (never published, no PR)
			// 🌐 = Deployed (PR exists, live on GitHub Pages)
			const statusIcon = prototype.status === api.PrototypeStatus.Deployed ? '🌐 ' : '📍 ';
			const wipBadge = prototype.hasWipCommit ? ' [WIP]' : '';
			const currentIndicator = prototype.isCurrent ? ' ✓' : '';

			opts.push({
				value: prototype.name, // Use name instead of branchName for matching
				label: `${statusIcon}${prototype.name}${wipBadge}${currentIndicator}`,
				description: formatTimeAgo(prototype.lastModified),
			});
		});

		return opts;
	}, [prototypes]);

	// Display current branch info (for visual feedback only)
	const currentDisplay = useMemo(() => {
		if (isOnMainBranch) {
			return hasUncommittedChanges ? 'main [WIP]' : 'main';
		}
		const current = prototypes.find((p) => p.isCurrent);
		if (current) {
			// Add status icon to current selection
			const statusIcon = current.status === api.PrototypeStatus.Deployed ? '🌐 ' : '📍 ';
			const wipBadge = current.hasWipCommit ? ' [WIP]' : '';
			return `${statusIcon}${current.name}${wipBadge}`;
		}
		// Fallback: extract name from branch
		return getPrototypeName(currentBranch);
	}, [currentBranch, isOnMainBranch, hasUncommittedChanges, prototypes]);

	// Check if we're in detached HEAD state
	const isInDetachedHead = useMemo(() => {
		return isDetachedHead(currentBranch);
	}, [currentBranch]);

	const placeholder = useMemo(() => {
		if (isLoading) {
			return 'Loading prototypes...';
		}
		return currentDisplay || 'Select or type prototype name...';
	}, [isLoading, currentDisplay]);

	// Determine create button tooltip
	const createButtonTooltip = useMemo(() => {
		if (isOnMainBranch && hasUncommittedChanges) {
			return 'Save as new prototype';
		}
		return 'Create new prototype';
	}, [isOnMainBranch, hasUncommittedChanges]);

	return (
		<Stack direction="column" gap={1.5}>
			{/* Detached HEAD warning - only show when not loading */}
			{!isLoading && isInDetachedHead && (
				<Alert title="Detached HEAD State" severity="warning">
					You are not on any branch. Checkout a branch before creating or managing prototypes.
				</Alert>
			)}

			<Stack direction="row" gap={0.5} alignItems="center">
				<Combobox
					options={options}
					onChange={onSelect}
					disabled={isLoading}
					placeholder={placeholder}
					aria-label="Select prototype"
					width={35}
					value={null}
				/>
				<ButtonGroup>
					{/* While loading: show spinner button */}
					{isLoading && (
						<ToolbarButton
							name="fa fa-spinner"
							tooltip="Loading..."
							onClick={() => {}}
							aria-label="Loading prototypes"
							iconOnly
							iconSize="sm"
							icon="fa fa-spinner"
							variant="canvas"
							disabled
						/>
					)}

					{/* On main branch: show only + button for creation */}
					{!isLoading && isOnMainBranch && (
						<ToolbarButton
							name="plus"
							tooltip={createButtonTooltip}
							onClick={onCreate}
							aria-label={createButtonTooltip}
							iconOnly
							iconSize="sm"
							icon="plus"
							variant="canvas"
						/>
					)}

					{/* On prototype branch: show menu with all actions including create */}
					{!isLoading && !isOnMainBranch && currentPrototype && (
						<Dropdown
							placement="bottom-end"
							overlay={
								<PrototypeActionsMenu
									prototype={currentPrototype}
									isPublishing={isPublishing}
									onPublish={onPublish}
									onRename={onRename}
									onDelete={onDelete}
									onCreate={onCreate}
									onCreateFromMain={onCreateFromMain}
								/>
							}
						>
							<ToolbarButton
								name="ellipsis-v"
								tooltip="More actions"
								aria-label="More actions"
								iconOnly
								iconSize="sm"
								icon="ellipsis-v"
								variant="canvas"
							/>
						</Dropdown>
					)}

					{/* On non-prototype branch: show menu with convert option */}
					{!isLoading && !isOnMainBranch && !currentPrototype && !isInDetachedHead && (
						<Dropdown
							placement="bottom-end"
							overlay={
								<Menu>
									<Menu.Item
										label="Convert to prototype"
										icon="exchange-alt"
										onClick={onConvertToPrototype}
									/>
								</Menu>
							}
						>
							<ToolbarButton
								// className={styles.moreActionsButton}
								name="ellipsis-v"
								tooltip="More actions"
								aria-label="More actions"
								iconOnly
								iconSize="sm"
								icon="ellipsis-v"
								variant="canvas"
							/>
						</Dropdown>
					)}
				</ButtonGroup>
			</Stack>
		</Stack>
	);
}
