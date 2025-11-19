import { useMemo } from 'react';
import { Combobox, ComboboxOption, Stack, ToolbarButton, ButtonGroup, useStyles2, Dropdown, Menu, Alert } from '@grafana/ui';
import { GrafanaTheme2 } from '@grafana/data';
import { css } from '@emotion/css';
import * as api from '../api';

interface PrototypeSelectorProps {
  prototypes: api.PrototypeInfo[];
  currentBranch: string;
  isOnMainBranch: boolean;
  hasUncommittedChanges: boolean;
  onSelect: (option: ComboboxOption<string>) => void;
  onCreate: () => void;
  onCreateFromMain?: () => void;
  onConvertToPrototype?: () => void;
  onShare?: () => void;
  onRename?: () => void;
  onDelete?: () => void;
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

function isDetachedHead(currentBranch: string): boolean {
  // Detached HEAD state is reported as 'unknown' by the backend,
  // or might be empty/null
  return !currentBranch || currentBranch === 'unknown';
}

const getStyles = (theme: GrafanaTheme2) => ({
  tooltipContent: css({
    maxWidth: 250,
  }),
  // moreActionsButton: css({
  //   width: 24,
  //   padding: 0,
  //   margin: 0,
  //   justifyContent: 'center',
  // })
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
  onShare,
  onRename,
  onDelete,
  isLoading = false
}: PrototypeSelectorProps) {
  const styles = useStyles2(getStyles);
  
  // Get current prototype for menu actions
  const currentPrototype = useMemo(() => {
    return prototypes.find(p => p.isCurrent);
  }, [prototypes]);
  
  const options = useMemo(() => {

    const opts: Array<ComboboxOption<string>> = [];

    // Add prototypes sorted by last modified
    prototypes.forEach((prototype) => {
      // Build rich label with status indicators
      // 📍 = Local only (never shared, no PR)
      // 🌐 = Deployed (PR exists, live on GitHub Pages)
      const statusIcon = prototype.status === api.PrototypeStatus.Deployed ? '🌐 ' : '📍 ';
      const wipBadge = prototype.hasWipCommit ? ' [WIP]' : '';
      const currentIndicator = prototype.isCurrent ? ' ✓' : '';
      
      opts.push({
        value: prototype.name, // Use name instead of branchName for matching
        label: `${statusIcon}${prototype.name}${wipBadge}${currentIndicator}`,
        description: formatTimeAgo(prototype.lastModified)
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
      // Add status icon to current selection
      const statusIcon = current.status === api.PrototypeStatus.Deployed ? '🌐 ' : '📍 ';
      const wipBadge = current.hasWipCommit ? ' [WIP]' : '';
      return `${statusIcon}${current.name}${wipBadge}`;
    }
    // Fallback: extract name from branch (e.g., "matt__real-mvp" -> "real-mvp")
    const parts = currentBranch.split('__');
    return parts.length > 1 ? parts.slice(1).join('__') : currentBranch;
  }, [currentBranch, isOnMainBranch, hasUncommittedChanges, prototypes]);

  // Check if we're in detached HEAD state
  const isInDetachedHead = useMemo(() => {
    return isDetachedHead(currentBranch);
  }, [currentBranch]);

  // Check if we're on a non-prototype branch
  const isOnNonPrototypeBranch = useMemo(() => {
    if (isOnMainBranch || isInDetachedHead) return false;
    const current = prototypes.find(p => p.isCurrent);
    return !current;
  }, [isOnMainBranch, isInDetachedHead, prototypes]);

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
              tooltip="Create new prototype"
              onClick={onCreate}
              aria-label="Create new prototype"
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
              <Menu>
                {/* Creation Actions */}
                <Menu.Item 
                  label="New"
                  icon="plus"
                  childItems={[
                    <Menu.Item 
                      key="from-scratch"
                      label="From scratch"
                      icon="file-blank"
                      onClick={onCreateFromMain}
                    />,
                    <Menu.Item 
                      key="from-here"
                      label="From here"
                      icon="code-branch"
                      onClick={onCreate}
                    />
                  ]}
                />
                
                <Menu.Divider />
                
                {/* Primary Action: Share/Publish */}
                <Menu.Item 
                  label={currentPrototype.status === api.PrototypeStatus.Deployed ? 'Publish' : 'Share'}
                  icon={currentPrototype.status === api.PrototypeStatus.Deployed ? 'rocket' : 'share-alt'}
                  onClick={onShare}
                />
                
                {currentPrototype.status === api.PrototypeStatus.Deployed && currentPrototype.prInfo && (
                  <>
                    <Menu.Divider />
                    
                    {/* View Actions */}
                    <Menu.Item 
                      label="View PR"
                      icon="github"
                      onClick={() => window.open(currentPrototype.prInfo!.url, '_blank', 'noopener,noreferrer')}
                    />
                    <Menu.Item 
                      label="View published"
                      icon="globe"
                      onClick={() => window.open(currentPrototype.prInfo!.previewUrl, '_blank', 'noopener,noreferrer')}
                    />
                  </>
                )}
                
                <Menu.Divider />
                
                {/* Management Actions */}
                <Menu.Item 
                  label="Rename"
                  icon="edit"
                  onClick={onRename}
                />
                
                <Menu.Divider />
                
                {/* Destructive Actions */}
                <Menu.Item 
                  label="Delete"
                  icon="trash-alt"
                  onClick={onDelete}
                  destructive
                />
              </Menu>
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
    </Stack>
  );
}
