import React, { useState, useEffect } from 'react';
import { Stack, Text, Spinner, Alert, useStyles2, useTheme2 } from '@grafana/ui';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as api from '../api';
import { PrototypeSelector } from './PrototypeSelector';
import { CreatePrototypeModal } from './modals/CreatePrototypeModal';
import { RenamePrototypeModal } from './modals/RenamePrototypeModal';
import { ConvertPrototypeModal } from './modals/ConvertPrototypeModal';
import { DeletePrototypeDialog } from './modals/DeletePrototypeDialog';
import { WipCommitDialog } from './modals/WipCommitDialog';
import { SharePrototypeModal } from './modals/SharePrototypeModal';

const getStyles = (theme: GrafanaTheme2) => ({
  // Styles can be added here if needed
});

export enum ModalType {
  Create = 'create',
  Rename = 'rename',
  Convert = 'convert',
  Delete = 'delete',
  Wip = 'wip',
  Share = 'share'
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
  const [createMode, setCreateMode] = useState<'from-scratch' | 'from-here'>('from-here');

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
      
      // Vite will auto-restart via post-checkout hook, so reload the page
      setTimeout(() => {
        window.location.reload();
      }, 500);
    },
    onError: (error: Error) => {
      setErrorMessage(error.message);
      // If switch fails, still try to reload in case the branch changed
      setTimeout(() => {
        window.location.reload();
      }, 1000);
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

  // Update page title when current prototype changes
  useEffect(() => {
    if (!prototypeList) return;
    
    const currentPrototype = prototypeList.prototypes.find(p => p.isCurrent);
    if (currentPrototype) {
      document.title = `${currentPrototype.name} | ${currentPrototype.username}`;
    } else if (prototypeList.isOnMainBranch) {
      document.title = 'main';
    } else {
      // On non-prototype branch, show branch name
      document.title = prototypeList.currentBranch;
    }
  }, [prototypeList]);

  const handleSelect = async (option: api.ComboboxOption<string>) => {
    if (!option.value) return;

    // Check if the value matches an existing prototype name
    const matchingPrototype = prototypeList?.prototypes.find(
      p => p.name === option.value
    );

    if (matchingPrototype) {
      // Switch to existing prototype by branch name
      switchMutation.mutate({ targetBranch: matchingPrototype.branchName });
    }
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

  const handleConvertToPrototype = () => {
    // For non-prototype branches, show convert modal
    setSelectedPrototype(null); // No existing prototype
    setShowingModal(ModalType.Convert);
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
    if (!current) return;
    
    if (current.hasWipCommit) {
      setSelectedPrototype(current);
      setShowingModal(ModalType.Wip);
    } else {
      setSelectedPrototype(current);
      setShowingModal(ModalType.Share);
    }
  };

  const handleWipResolved = () => {
    setShowingModal(null);
    const current = selectedPrototype;
    setSelectedPrototype(null);
    
    // After resolving WIP, proceed with share
    if (current) {
      setSelectedPrototype(current);
      setShowingModal(ModalType.Share);
    }
  };

  const handleShareSuccess = (result: api.ShareResult) => {
    setShowingModal(null);
    setSelectedPrototype(null);
    queryClient.invalidateQueries({ queryKey: ['prototypes'] });
    
    if (onShared) {
      onShared(result);
    }
  };

  if (!setupStatus?.configured) {
    return null;
  }

  return (
    <Stack direction="column" gap={2}>
      {prototypeError && (
        <Alert title="Failed to load prototypes" severity="error" role="alert">
          {prototypeError instanceof Error ? prototypeError.message : 'An error occurred'}
        </Alert>
      )}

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

        <PrototypeSelector
          prototypes={prototypeList?.prototypes || []}
          currentBranch={prototypeList?.currentBranch || ''}
          isOnMainBranch={prototypeList?.isOnMainBranch || false}
          hasUncommittedChanges={prototypeList?.hasUncommittedChanges || false}
          onSelect={handleSelect}
          onCreate={() => {
            setCreateMode('from-here');
            setShowingModal(ModalType.Create);
          }}
          onCreateFromMain={() => {
            setCreateMode('from-scratch');
            setShowingModal(ModalType.Create);
          }}
          onConvertToPrototype={handleConvertToPrototype}
          onShare={handleShare}
          onRename={handleRename}
          onDelete={handleDelete}
          isLoading={isLoadingPrototypes || switchMutation.isPending}
        />

      {/* Modals */}
      {showingModal === ModalType.Create && (
        <CreatePrototypeModal
          isOnMainBranch={prototypeList?.isOnMainBranch || false}
          hasUncommittedChanges={prototypeList?.hasUncommittedChanges || false}
          currentBranch={prototypeList?.currentBranch || 'main'}
          mode={createMode}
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

      {showingModal === ModalType.Convert && (
        <ConvertPrototypeModal
          currentBranch={prototypeList?.currentBranch || ''}
          hasUncommittedChanges={prototypeList?.hasUncommittedChanges || false}
          onDismiss={() => setShowingModal(null)}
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

      {showingModal === ModalType.Share && selectedPrototype && (
        <SharePrototypeModal
          prototype={selectedPrototype}
          onDismiss={() => {
            setShowingModal(null);
            setSelectedPrototype(null);
          }}
          onSuccess={handleShareSuccess}
        />
      )}
    </Stack>
  );
}
