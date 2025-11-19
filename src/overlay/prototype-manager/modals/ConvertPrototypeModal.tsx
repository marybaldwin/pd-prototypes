import { useState, useEffect, useRef } from 'react';
import { Modal, Field, Input, Button, Stack, Alert, useStyles2 } from '@grafana/ui';
import { GrafanaTheme2 } from '@grafana/data';
import { css } from '@emotion/css';
import { useMutation } from '@tanstack/react-query';
import * as api from '../../api';

const getStyles = (theme: GrafanaTheme2) => ({
  modalContent: css({
    minWidth: 450
  }),
  currentBranch: css({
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

interface ConvertPrototypeModalProps {
  currentBranch: string;
  hasUncommittedChanges: boolean;
  onDismiss: () => void;
  onSuccess: () => void;
}

export function ConvertPrototypeModal({
  currentBranch,
  hasUncommittedChanges,
  onDismiss,
  onSuccess
}: ConvertPrototypeModalProps) {
  const styles = useStyles2(getStyles);
  const [name, setName] = useState('');
  const [validationError, setValidationError] = useState('');
  const [validationSuccess, setValidationSuccess] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input on mount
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

  const renameMutation = useMutation({
    mutationFn: async (prototypeName: string) => {
      return api.renamePrototype({
        oldName: currentBranch,
        newName: prototypeName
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
    // Normalize to kebab-case (only a-z, 0-9, -, and _)
    const normalized = value
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-+/, '');
    setName(normalized);
  };

  const handleConvert = () => {
    if (!name || !validationSuccess || renameMutation.isPending) {
      return;
    }
    renameMutation.mutate(name);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && validationSuccess && !renameMutation.isPending) {
      handleConvert();
    }
  };

  const getValidationMessage = () => {
    if (isTyping) {
      return <div className={styles.infoText}>...</div>;
    }
    if (isValidating) {
      return <div className={styles.infoText}>Checking availability...</div>;
    }
    if (validationError) {
      return <div className={styles.validationError}>{validationError}</div>;
    }
    if (validationSuccess) {
      return <div className={styles.validationSuccess}>✓ Name is available</div>;
    }
    return undefined;
  };

  return (
    <Modal
      title="Convert to prototype"
      isOpen
      onDismiss={onDismiss}
      className={styles.modalContent}
    >
      <Stack direction="column" gap={2}>
        <Alert title="Converting Branch" severity="info">
          Your branch <strong className={styles.currentBranch}>{currentBranch}</strong> will be renamed to follow the prototype naming convention.
          {hasUncommittedChanges && ' Your uncommitted changes will be preserved.'}
        </Alert>

        <Field label="Prototype name" required>
          <Input
            ref={inputRef}
            value={name}
            onChange={(e) => handleNameChange(e.currentTarget.value)}
            onKeyDown={handleKeyDown}
            placeholder="my-prototype"
            autoFocus
            invalid={!!validationError}
            disabled={renameMutation.isPending}
          />
        </Field>
        {getValidationMessage()}

        <Stack direction="row" gap={1} justifyContent="flex-end">
          <Button
            variant="secondary"
            onClick={onDismiss}
            disabled={renameMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleConvert}
            disabled={!validationSuccess || renameMutation.isPending}
          >
            {renameMutation.isPending ? 'Converting...' : 'Convert'}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
}
