import { useState, useEffect } from 'react';
import { Modal, Field, Input, Button, Stack, Alert, Text, useStyles2 } from '@grafana/ui';
import { GrafanaTheme2 } from '@grafana/data';
import { css } from '@emotion/css';
import { useMutation } from '@tanstack/react-query';
import * as api from './api';

const getStyles = (theme: GrafanaTheme2) => ({
  modalContent: css({
    minWidth: 450
  }),
  infoText: css({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.5),
    color: theme.colors.text.secondary,
    fontSize: theme.typography.bodySmall.fontSize,
    marginTop: theme.spacing(0.5)
  }),
  validationSuccess: css({
    color: theme.colors.success.text,
    fontSize: theme.typography.bodySmall.fontSize,
    marginTop: theme.spacing(0.5)
  }),
  validationError: css({
    color: theme.colors.error.text,
    fontSize: theme.typography.bodySmall.fontSize,
    marginTop: theme.spacing(0.5)
  })
});

interface CreatePrototypeModalProps {
  isOnMainBranch: boolean;
  hasUncommittedChanges: boolean;
  onDismiss: () => void;
  onSuccess: () => void;
}

export function CreatePrototypeModal({
  isOnMainBranch,
  hasUncommittedChanges,
  onDismiss,
  onSuccess
}: CreatePrototypeModalProps) {
  const styles = useStyles2(getStyles);
  const [name, setName] = useState('');
  const [validationError, setValidationError] = useState('');
  const [validationSuccess, setValidationSuccess] = useState(false);
  const [isValidating, setIsValidating] = useState(false);

  // Validate name format
  const validateNameFormat = (value: string): boolean => {
    if (value.length < 2) {
      setValidationError('Name must be at least 2 characters');
      return false;
    }

    if (!/^[a-z0-9_-]+$/.test(value)) {
      setValidationError('Use only lowercase letters, numbers, hyphens, and underscores');
      return false;
    }

    return true;
  };

  // Check if name is available (debounced)
  useEffect(() => {
    if (!name || name.length < 2) {
      setValidationError('');
      setValidationSuccess(false);
      return;
    }

    if (!validateNameFormat(name)) {
      setValidationSuccess(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsValidating(true);
      try {
        const result = await api.validatePrototype(name);
        if (result.exists) {
          setValidationError('A prototype with this name already exists');
          setValidationSuccess(false);
        } else {
          setValidationError('');
          setValidationSuccess(true);
        }
      } catch (error) {
        setValidationError('Failed to validate name');
        setValidationSuccess(false);
      } finally {
        setIsValidating(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [name]);

  const createMutation = useMutation({
    mutationFn: async (prototypeName: string) => {
      return api.createPrototype({
        name: prototypeName,
        fromBranch: 'main',
        saveCurrentWork: hasUncommittedChanges
      });
    },
    onSuccess: () => {
      onSuccess();
    },
    onError: (error: Error) => {
      setValidationError(error.message);
    }
  });

  const handleNameChange = (value: string) => {
    // Normalize to kebab-case/snake_case
    const normalized = value
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .replace(/[-_]+/g, (match) => match[0])
      .replace(/^[-_]+/, '');
    setName(normalized);
  };

  const handleCreate = () => {
    if (!name || !validationSuccess || createMutation.isPending) {
      return;
    }
    createMutation.mutate(name);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && validationSuccess && !createMutation.isPending) {
      handleCreate();
    }
  };

  const buttonLabel = isOnMainBranch && hasUncommittedChanges ? 'Save As New' : 'Create';

  return (
    <Modal
      title="Create New Prototype"
      isOpen
      onDismiss={onDismiss}
      className={styles.modalContent}
    >
      <Stack direction="column" gap={2}>
        {isOnMainBranch && hasUncommittedChanges && (
          <Alert title="Save Current Work" severity="info">
            Your uncommitted changes will be included in the new prototype.
          </Alert>
        )}

        <Field
          label="Prototype name"
          description="Use kebab-case or snake_case (e.g., user-settings or user_settings)"
          invalid={!!validationError}
          error={validationError}
        >
          <Input
            value={name}
            onChange={(e) => handleNameChange(e.currentTarget.value)}
            onKeyDown={handleKeyDown}
            placeholder="my-prototype"
            autoFocus
            disabled={createMutation.isPending}
            aria-required="true"
            aria-invalid={!!validationError}
            aria-describedby={validationError ? 'name-error' : validationSuccess ? 'name-success' : undefined}
          />
        </Field>

        {isValidating && (
          <Text className={styles.infoText} role="status" aria-live="polite">
            Checking availability...
          </Text>
        )}

        {validationSuccess && !isValidating && (
          <Text className={styles.validationSuccess} id="name-success" role="status" aria-live="polite">
            ✓ Name is available
          </Text>
        )}

        <Stack justifyContent="flex-end">
          <Button
            variant="secondary"
            onClick={onDismiss}
            disabled={createMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleCreate}
            disabled={!validationSuccess || createMutation.isPending || isValidating}
            icon={createMutation.isPending ? 'fa fa-spinner' : undefined}
          >
            {createMutation.isPending ? 'Creating...' : buttonLabel}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
}
