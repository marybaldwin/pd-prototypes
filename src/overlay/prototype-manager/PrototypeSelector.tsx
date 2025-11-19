import { useMemo } from 'react';
import { Combobox, ComboboxOption, Icon, useStyles2, Stack, Tooltip, ToolbarButton, ButtonGroup } from '@grafana/ui';
import { GrafanaTheme2 } from '@grafana/data';
import { css } from '@emotion/css';
import * as api from '../api';

const getStyles = (theme: GrafanaTheme2) => ({
  tooltipContent: css({
    maxWidth: 250,
  }),
  moreActionsButton: css({
    width: 24,
    padding: 0,
    margin: 0,
    justifyContent: 'center',
  })
});

interface PrototypeSelectorProps {
  prototypes: api.PrototypeInfo[];
  currentBranch: string;
  isOnMainBranch: boolean;
  hasUncommittedChanges: boolean;
  onSelect: (option: ComboboxOption<string>) => void;
  onCreate: () => void;
  isLoading?: boolean;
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


export function PrototypeSelector({
  prototypes,
  currentBranch,
  isOnMainBranch,
  hasUncommittedChanges,
  onSelect,
  onCreate,
  isLoading = false
}: PrototypeSelectorProps) {
  const styles = useStyles2(getStyles);

  const options = useMemo(() => {
    const opts: Array<ComboboxOption<string>> = [];

    // Add prototypes sorted by last modified
    prototypes.forEach((prototype) => {
      // Build rich label with status indicators
      // 📍 = Local only (never shared, no PR)
      // 🚀 = Deployed (PR exists, live on GitHub Pages)
      const statusIcon = prototype.status === api.PrototypeStatus.Deployed ? '🚀' : '📍';
      const wipBadge = prototype.hasWipCommit ? '[WIP] ' : '';
      const currentIndicator = prototype.isCurrent ? '✓ ' : '';
      
      opts.push({
        value: prototype.name, // Use name instead of branchName for matching
        label: `${currentIndicator}${wipBadge}${prototype.name}`,
        description: `${statusIcon} ${formatTimeAgo(prototype.lastModified)}`
      });
    });

    return opts;
  }, [prototypes]);

  // Display current branch info (for visual feedback only)
  const currentDisplay = useMemo(() => {
    if (isOnMainBranch) {
      return hasUncommittedChanges ? 'main [WIP]' : 'main';
    }
    const current = prototypes.find(p => p.isCurrent);
    if (current) {
      return current.hasWipCommit ? `${current.name} [WIP]` : current.name;
    }
    // Fallback: extract name from branch (e.g., "matt__real-mvp" -> "real-mvp")
    const parts = currentBranch.split('__');
    return parts.length > 1 ? parts.slice(1).join('__') : currentBranch;
  }, [currentBranch, isOnMainBranch, hasUncommittedChanges, prototypes]);

  // Check if we're on a non-prototype branch
  const isOnNonPrototypeBranch = useMemo(() => {
    if (isOnMainBranch) return false;
    const current = prototypes.find(p => p.isCurrent);
    return !current;
  }, [isOnMainBranch, prototypes]);

  // Determine tooltip message
  const tooltipMessage = useMemo(() => {
    if (isOnMainBranch && hasUncommittedChanges) {
      return "You have uncommitted changes. Use 'Save As New' to create a prototype.";
    }
    if (isOnMainBranch && !hasUncommittedChanges) {
      return "Create a new prototype or switch to an existing one to access Share, Rename, and Delete actions.";
    }
    if (isOnNonPrototypeBranch) {
      return "You're on a non-prototype branch. Switch to a prototype to access Share, Rename, and Delete actions.";
    }
    return null;
  }, [isOnMainBranch, hasUncommittedChanges, isOnNonPrototypeBranch]);

  const placeholder = useMemo(() => {
    if (isLoading) {
      return "Loading prototypes...";
    }
    return currentDisplay || "Select or type prototype name...";
  }, [isLoading, currentDisplay]);

  return (
    <Stack direction="row" gap={0.5} alignItems="center">
      <Combobox
        options={options}
        onChange={onSelect}
        loading={isLoading}
        placeholder={placeholder}
        aria-label="Select prototype"
        width={35}
      />
      <ButtonGroup>
        <ToolbarButton
          name="plus"
          tooltip="Create new prototype"
          onClick={onCreate}
          aria-label="Create new prototype"
          iconOnly
          iconSize="sm"
          icon="plus"
          variant="canvas"
        />
        {/* TODO: Implement menu */}
        {/* <ToolbarButton
          className={styles.moreActionsButton}
          name="ellipsis-v"
          tooltip="More actions"
          onClick={() => {}}
          aria-label="More actions"
          iconOnly
          iconSize="sm"
          icon="ellipsis-v"
          variant="canvas"
        /> */}
      </ButtonGroup>
      
      {/* Temporarily hidden - to be relocated */}
      {/* {tooltipMessage && (
        <Tooltip content={<div className={styles.tooltipContent}>{tooltipMessage}</div>}>
          <Icon 
            name="info-circle" 
            size="sm" 
            aria-label={tooltipMessage}
          />
        </Tooltip>
      )} */}
    </Stack>
  );
}
