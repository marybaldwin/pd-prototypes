import { useState, useEffect, useRef } from 'react';
import { Modal, Field, Input, Button, Stack, Alert, Text, useStyles2, Icon } from '@grafana/ui';
import { GrafanaTheme2 } from '@grafana/data';
import { css } from '@emotion/css';
import { useMutation } from '@tanstack/react-query';
import * as api from '../../api';

const getStyles = (theme: GrafanaTheme2) => ({
  modalContent: css({
    width: 450
  }),
  fieldWrapper: css({
    position: 'relative'
  }),
  errorMessage: css({
    position: 'absolute',
    top: -4,
    right: 0
  }),
  errorIcon: css({
    color: theme.colors.error.text
  }),
  successIcon: css({
    color: theme.colors.success.text
  }),
  labelWithHint: css({
    display: 'flex',
    alignItems: 'baseline',
    gap: theme.spacing(1),
    fontSize: theme.typography.bodySmall.fontSize,
    fontWeight: theme.typography.fontWeightMedium,
    marginBottom: theme.spacing(0.5)
  }),
  labelHint: css({
    fontSize: theme.typography.bodySmall.fontSize,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.fontWeightRegular
  })
});

interface CreatePrototypeModalProps {
  isOnMainBranch: boolean;
  hasUncommittedChanges: boolean;
  currentBranch: string;
  mode?: 'from-scratch' | 'from-here';
  onDismiss: () => void;
  onSuccess: () => void;
}

export function CreatePrototypeModal({
  isOnMainBranch,
  hasUncommittedChanges,
  currentBranch,
  mode = 'from-here',
  onDismiss,
  onSuccess
}: CreatePrototypeModalProps) {
  const styles = useStyles2(getStyles);
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [validationError, setValidationError] = useState('');
  const [validationSuccess, setValidationSuccess] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  // Focus input when modal opens
  useEffect(() => {
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, []);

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

    return true;
  };

  // Check if name is available (debounced)
  useEffect(() => {
    if (!name || name.length < 2) {
      setValidationError('');
      setValidationSuccess(false);
      setIsTyping(false);
      return;
    }

    if (!validateNameFormat(name)) {
      setValidationSuccess(false);
      setIsTyping(false);
      return;
    }

    // Show typing indicator immediately
    setIsTyping(true);

    const timer = setTimeout(async () => {
      setIsTyping(false);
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
      const fromBranch = mode === 'from-scratch' ? 'main' : currentBranch;
      return api.createPrototype({
        name: prototypeName,
        fromBranch,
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
    // Normalize to kebab-case (only a-z, 0-9, and -)
    const normalized = value
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-+/, '');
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

  // Determine input suffix icon
  const getSuffix = () => {
    if (isTyping || isValidating) {
      return <Icon name="fa fa-spinner" />;
    }
    if (validationSuccess) {
      return <Icon name="check" className={styles.successIcon} title="Name is available" />;
    }
    if (validationError) {
      return <Icon name="exclamation-triangle" className={styles.errorIcon} title={validationError} />;
    }
    return undefined;
  };

  const modalTitle = mode === 'from-scratch' 
    ? 'Create new prototype from scratch'
    : 'Create new prototype from here';

  return (
    <Modal
      title={modalTitle}
      isOpen
      onDismiss={onDismiss}
      className={styles.modalContent}
    >
      <Stack direction="column" gap={2}>
        {mode === 'from-here' && (
          <Alert title="Branching from Current" severity="info">
            New prototype will be created from <strong>{currentBranch}</strong>
            {hasUncommittedChanges && ', including your uncommitted changes'}.
          </Alert>
        )}
        
        {mode === 'from-scratch' && hasUncommittedChanges && (
          <Alert title="Save Current Work" severity="info">
            Your uncommitted changes will be saved before creating the new prototype from main.
          </Alert>
        )}

        <div className={styles.fieldWrapper}>
          <Field
            label={
              <div className={styles.labelWithHint}>
                <span>Prototype name</span>
                <span className={styles.labelHint}>(kebab-case)</span>
              </div>
            }
            invalid={!!validationError}
          >
            <Input
              ref={inputRef}
              value={name}
              onChange={(e) => handleNameChange(e.currentTarget.value)}
              onKeyDown={handleKeyDown}
              placeholder="my-prototype"
              disabled={createMutation.isPending}
              suffix={getSuffix()}
              spellCheck={false}
              aria-required="true"
              aria-invalid={!!validationError}
              aria-describedby={validationError ? 'name-error' : validationSuccess ? 'name-success' : undefined}
            />
          </Field>

          {validationError && !isValidating && validationError.includes('already exists') && (
            <div className={styles.errorMessage}>
              <Text variant="bodySmall" color="error" id="name-error" role="alert" aria-live="assertive">
                Name already exists
              </Text>
            </div>
          )}
        </div>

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
