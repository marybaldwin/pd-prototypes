import { useState, useEffect } from 'react';
import { Stack, Text, Spinner, Alert, useStyles2, useTheme2 } from '@grafana/ui';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as api from './api';
import { PrototypeSelector } from './PrototypeSelector';
import { PrototypeActions } from './PrototypeActions';
import { CreatePrototypeModal } from './CreatePrototypeModal';
import { RenamePrototypeModal } from './RenamePrototypeModal';
import { DeletePrototypeDialog } from './DeletePrototypeDialog';
import { WipCommitDialog } from './WipCommitDialog';

const getStyles = (theme: GrafanaTheme2) => ({
  container: css({
    padding: theme.spacing(2, 0)
  }),
  loadingContainer: css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing(4, 0)
  }),
  section: css({
    marginBottom: theme.spacing(2)
  })
});

export enum ModalType {
  Create = 'create',
  Rename = 'rename',
  Delete = 'delete',
  Wip = 'wip'
}

interface PrototypeManagerProps {
  onShared?: (result: api.ShareResult) => void;
}

export function PrototypeManager({ onShared }: PrototypeManagerProps) {
  const styles = useStyles2(getStyles);
  const theme = useTheme2();
  const queryClient = useQueryClient();
  
  const [showingModal, setShowingModal] = useState<ModalType | null>(null);
  const [selectedPrototype, setSelectedPrototype] = useState<api.PrototypeInfo | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Check GitHub setup status
  const { data: setupStatus } = useQuery({
    queryKey: ['setup-status'],
    queryFn: api.getSetupStatus,
    retry: false
  });

  // List all prototypes
  const { data: prototypeList, isLoading: isLoadingPrototypes, error: prototypeError } = useQuery({
    queryKey: ['prototypes'],
    queryFn: api.listPrototypes,
    enabled: !!setupStatus?.configured,
    refetchInterval: 5000 // Refresh every 5 seconds
  });

  // Switch prototype mutation
  const switchMutation = useMutation({
    mutationFn: api.switchPrototype,
    onSuccess: (data) => {
      // Show toast if auto-saved
      if (data.autoSaved) {
        console.log('Changes auto-saved');
      }
      
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['prototypes'] });
      
      // Note: Vite will auto-restart via post-checkout hook
    },
    onError: (error: Error) => {
      setErrorMessage(error.message);
    }
  });

  // Auto-save mutation (for manual save)
  const autoSaveMutation = useMutation({
    mutationFn: api.autoSave,
    onSuccess: (data) => {
      if (data.wasAmended || data.commitHash) {
        console.log('Changes saved');
      }
      queryClient.invalidateQueries({ queryKey: ['prototypes'] });
    },
    onError: (error: Error) => {
      setErrorMessage(error.message);
    }
  });

  // Keyboard shortcut for manual save (Cmd/Ctrl+S)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        autoSaveMutation.mutate();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [autoSaveMutation]);

  const handleSelect = async (option: api.ComboboxOption<string>) => {
    // Special case: create new prototype
    if (option.value === '__create__') {
      setShowingModal(ModalType.Create);
      return;
    }

    // Switch to selected prototype
    switchMutation.mutate({ targetBranch: option.value || '' });
  };

  const handleCreateSuccess = () => {
    setShowingModal(null);
    queryClient.invalidateQueries({ queryKey: ['prototypes'] });
  };

  const handleRename = () => {
    const current = prototypeList?.prototypes.find(p => p.isCurrent);
    if (current) {
      setSelectedPrototype(current);
      setShowingModal(ModalType.Rename);
    }
  };

  const handleRenameSuccess = () => {
    setShowingModal(null);
    setSelectedPrototype(null);
    queryClient.invalidateQueries({ queryKey: ['prototypes'] });
  };

  const handleDelete = () => {
    const current = prototypeList?.prototypes.find(p => p.isCurrent);
    if (current) {
      setSelectedPrototype(current);
      setShowingModal(ModalType.Delete);
    }
  };

  const handleDeleteSuccess = () => {
    setShowingModal(null);
    setSelectedPrototype(null);
    queryClient.invalidateQueries({ queryKey: ['prototypes'] });
  };

  const handleShare = () => {
    const current = prototypeList?.prototypes.find(p => p.isCurrent);
    if (current?.hasWipCommit) {
      setSelectedPrototype(current);
      setShowingModal(ModalType.Wip);
    } else {
      // No WIP, proceed with normal share (use existing ShareForm logic)
      if (onShared) {
        // This will be handled by the existing ShareForm
      }
    }
  };

  const handleWipResolved = () => {
    setShowingModal(null);
    setSelectedPrototype(null);
    // After resolving WIP, proceed with share
    if (onShared) {
      // This will be handled by the existing ShareForm
    }
  };

  if (!setupStatus?.configured) {
    return null;
  }

  if (isLoadingPrototypes) {
    return (
      <div className={styles.loadingContainer} role="status" aria-live="polite" aria-label="Loading prototypes">
        <Stack gap={1} alignItems="center" justifyContent="center">
          <Spinner size="sm" />
          <Text color="secondary">Loading prototypes...</Text>
        </Stack>
      </div>
    );
  }

  if (prototypeError) {
    return (
      <Alert title="Failed to load prototypes" severity="error" role="alert">
        {prototypeError instanceof Error ? prototypeError.message : 'An error occurred'}
      </Alert>
    );
  }

  const currentPrototype = prototypeList?.prototypes.find(p => p.isCurrent);

  return (
    <div className={styles.container}>
      <Stack direction="column" gap={2}>
        {errorMessage && (
          <Alert 
            title="Error" 
            severity="error"
            onRemove={() => setErrorMessage(null)}
            role="alert"
            aria-live="assertive"
          >
            {errorMessage}
          </Alert>
        )}

        <div className={styles.section}>
          <PrototypeSelector
            prototypes={prototypeList?.prototypes || []}
            currentBranch={prototypeList?.currentBranch || ''}
            isOnMainBranch={prototypeList?.isOnMainBranch || false}
            hasUncommittedChanges={prototypeList?.hasUncommittedChanges || false}
            onSelect={handleSelect}
            isLoading={switchMutation.isPending}
          />
        </div>

        {currentPrototype && !prototypeList?.isOnMainBranch && (
          <div className={styles.section}>
            <PrototypeActions
              prototype={currentPrototype}
              onRename={handleRename}
              onDelete={handleDelete}
              onShare={handleShare}
            />
          </div>
        )}

        {/* Modals */}
        {showingModal === ModalType.Create && (
          <CreatePrototypeModal
            isOnMainBranch={prototypeList?.isOnMainBranch || false}
            hasUncommittedChanges={prototypeList?.hasUncommittedChanges || false}
            onDismiss={() => setShowingModal(null)}
            onSuccess={handleCreateSuccess}
          />
        )}

        {showingModal === ModalType.Rename && selectedPrototype && (
          <RenamePrototypeModal
            prototype={selectedPrototype}
            onDismiss={() => {
              setShowingModal(null);
              setSelectedPrototype(null);
            }}
            onSuccess={handleRenameSuccess}
          />
        )}

        {showingModal === ModalType.Delete && selectedPrototype && (
          <DeletePrototypeDialog
            prototype={selectedPrototype}
            onDismiss={() => {
              setShowingModal(null);
              setSelectedPrototype(null);
            }}
            onSuccess={handleDeleteSuccess}
          />
        )}

        {showingModal === ModalType.Wip && selectedPrototype && (
          <WipCommitDialog
            prototype={selectedPrototype}
            onDismiss={() => {
              setShowingModal(null);
              setSelectedPrototype(null);
            }}
            onSuccess={handleWipResolved}
          />
        )}
      </Stack>
    </div>
  );
}
