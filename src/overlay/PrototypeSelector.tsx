import { useMemo } from 'react';
import { Combobox, ComboboxOption, Icon, useStyles2, Stack, Text } from '@grafana/ui';
import { GrafanaTheme2 } from '@grafana/data';
import { css } from '@emotion/css';
import * as api from './api';

const getStyles = (theme: GrafanaTheme2) => ({
  selector: css({
    width: '100%',
    minWidth: 250
  })
});

interface PrototypeSelectorProps {
  prototypes: api.PrototypeInfo[];
  currentBranch: string;
  isOnMainBranch: boolean;
  hasUncommittedChanges: boolean;
  onSelect: (option: ComboboxOption<string>) => void;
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
  isLoading = false
}: PrototypeSelectorProps) {
  const styles = useStyles2(getStyles);

  const options = useMemo(() => {
    const opts: Array<ComboboxOption<string>> = [];

    // Add "Create new" option at the top
    opts.push({
      value: '__create__',
      label: '💡 Create new prototype...'
    });

    // Add prototypes sorted by last modified
    prototypes.forEach((prototype) => {
      // Build rich label with status indicators
      const statusIcon = prototype.status === api.PrototypeStatus.Deployed ? '🔵' : '🟢';
      const wipBadge = prototype.hasWipCommit ? '[WIP] ' : '';
      const currentIndicator = prototype.isCurrent ? '✓ ' : '';
      
      opts.push({
        value: prototype.branchName,
        label: `${currentIndicator}${wipBadge}${prototype.name}`,
        description: `${statusIcon} ${formatTimeAgo(prototype.lastModified)}`
      });
    });

    return opts;
  }, [prototypes]);

  // Find current value
  const currentValue = useMemo(() => {
    if (isOnMainBranch) {
      return {
        value: 'main',
        label: hasUncommittedChanges ? 'main [WIP]' : 'main'
      };
    }

    const current = prototypes.find(p => p.isCurrent);
    if (current) {
      return {
        value: current.branchName,
        label: current.name,
        __prototypeInfo: current
      } as any;
    }

    return {
      value: currentBranch,
      label: currentBranch
    };
  }, [currentBranch, isOnMainBranch, hasUncommittedChanges, prototypes]);

  return (
    <Stack direction="column" gap={1}>
      <div className={styles.selector}>
        <Combobox
          options={options}
          value={currentValue.value}
          onChange={onSelect}
          loading={isLoading}
          placeholder="Select or type prototype name..."
          aria-label="Select or type prototype name"
          width="auto"
          minWidth={250}
        />
      </div>
      
      {isOnMainBranch && hasUncommittedChanges && (
        <Stack direction="row" gap={0.5} alignItems="center" role="status" aria-live="polite">
          <Icon name="info-circle" size="sm" aria-hidden="true" />
          <Text variant="bodySmall" color="secondary">
            You have uncommitted changes. Use "Save As New" to create a prototype.
          </Text>
        </Stack>
      )}
    </Stack>
  );
}
