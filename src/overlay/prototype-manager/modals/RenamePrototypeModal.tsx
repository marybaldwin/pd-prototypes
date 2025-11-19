import { useState, useEffect } from 'react';
import { Modal, Field, Input, Button, Stack, Alert, Text, useStyles2 } from '@grafana/ui';
import { GrafanaTheme2 } from '@grafana/data';
import { css } from '@emotion/css';
import { useMutation } from '@tanstack/react-query';
import * as api from '../../api';

const getStyles = (theme: GrafanaTheme2) => ({
  modalContent: css({
    minWidth: 450
  }),
  currentName: css({
    fontWeight: 500,
    color: theme.colors.text.primary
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
  }),
  infoText: css({
    color: theme.colors.text.secondary,
    fontSize: theme.typography.bodySmall.fontSize,
    marginTop: theme.spacing(0.5)
  })
});

interface RenamePrototypeModalProps {
  prototype: api.PrototypeInfo;
  onDismiss: () => void;
  onSuccess: () => void;
}

export function RenamePrototypeModal({
  prototype,
  onDismiss,
  onSuccess
}: RenamePrototypeModalProps) {
  const styles = useStyles2(getStyles);
  const [newName, setNewName] = useState('');
  const [validationError, setValidationError] = useState('');
  const [validationSuccess, setValidationSuccess] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [showDeployedWarning, setShowDeployedWarning] = useState(false);

  const isDeployed = prototype.status === api.PrototypeStatus.Deployed;

  // Validate name format
  const validateNameFormat = (value: string): boolean => {
    if (value.length < 2) {
      setValidationError('Name must be at least 2 characters');
      return false;
    }

    if (value.length > 60) {
      setValidationError('Name must be 60 characters or less');
      return false;
    }

    if (!/^[a-z0-9_-]+$/.test(value)) {
      setValidationError('Use only lowercase letters, numbers, hyphens, and underscores');
      return false;
    }

    if (value === prototype.name) {
      setValidationError('New name must be different from current name');
      return false;
    }

    return true;
  };

  // Check if name is available (debounced)
  useEffect(() => {
    if (!newName || newName.length < 2) {
      setValidationError('');
      setValidationSuccess(false);
      return;
    }

    if (!validateNameFormat(newName)) {
      setValidationSuccess(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsValidating(true);
      try {
        const result = await api.validatePrototype(newName);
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
  }, [newName, prototype.name]);

  const renameMutation = useMutation({
    mutationFn: async () => {
      return api.renamePrototype({
        oldName: prototype.name,
        newName
      });
    },
    onSuccess: (data) => {
      if (data.warning && isDeployed) {
        setShowDeployedWarning(true);
      } else {
        onSuccess();
      }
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
    setNewName(normalized);
  };

  const handleRename = () => {
    if (!newName || !validationSuccess || renameMutation.isPending) {
      return;
    }
    renameMutation.mutate();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && validationSuccess && !renameMutation.isPending) {
      handleRename();
    }
  };

  if (showDeployedWarning) {
    return (
      <Modal
        title="Rename Successful"
        isOpen
        onDismiss={onSuccess}
        className={styles.modalContent}
      >
        <Stack direction="column" gap={2}>
          <Alert title="Deployed Prototype Renamed" severity="info">
            Your current work has moved to the new branch <strong>{newName}</strong>.
            The old branch and PR remain active with the old name.
            <br /><br />
            You may want to delete the old branch if it's no longer needed.
          </Alert>

          <Stack justifyContent="flex-end">
            <Button variant="primary" onClick={onSuccess}>
              OK
            </Button>
          </Stack>
        </Stack>
      </Modal>
    );
  }

  return (
    <Modal
      title="Rename Prototype"
      isOpen
      onDismiss={onDismiss}
      className={styles.modalContent}
    >
      <Stack direction="column" gap={2}>
        {isDeployed && (
          <Alert title="Warning: Deployed Prototype" severity="warning">
            This prototype is deployed (PR #{prototype.prInfo?.number}). 
            Renaming will create a new branch and keep the existing PR with the old name.
          </Alert>
        )}

        <Text>
          Current name: <span className={styles.currentName}>{prototype.name}</span>
        </Text>

        <Field
          label="New name"
          description="Use kebab-case or snake_case (e.g., user-settings or user_settings)"
          invalid={!!validationError}
          error={validationError}
        >
          <Input
            value={newName}
            onChange={(e) => handleNameChange(e.currentTarget.value)}
            onKeyDown={handleKeyDown}
            placeholder="new-prototype-name"
            autoFocus
            disabled={renameMutation.isPending}
          />
        </Field>

        {isValidating && (
          <div className={styles.infoText}>
            <Text variant="bodySmall" color="secondary">
              Checking availability...
            </Text>
          </div>
        )}

        {validationSuccess && !isValidating && (
          <div className={styles.validationSuccess}>
            <Text variant="bodySmall" color="success">
              ✓ Name is available
            </Text>
          </div>
        )}

        <Stack justifyContent="flex-end">
          <Button
            variant="secondary"
            onClick={onDismiss}
            disabled={renameMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleRename}
            disabled={!validationSuccess || renameMutation.isPending || isValidating}
            icon={renameMutation.isPending ? 'fa fa-spinner' : undefined}
          >
            {renameMutation.isPending ? 'Renaming...' : 'Rename'}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
}
