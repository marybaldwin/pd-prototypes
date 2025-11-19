import { useState, useRef } from 'react';
import { Button, Text, Stack, SecretInput, Alert, TextLink, InlineToast, useStyles2 } from '@grafana/ui';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as api from '../api';

export function SetupWizard() {
  const [token, setToken] = useState('');
  const [validationError, setValidationError] = useState('');
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const saveButtonRef = useRef<HTMLButtonElement>(null);
  const styles = useStyles2(getStyles);

  // Check if already configured
  const { data: setupStatus, isLoading: isLoadingSetup } = useQuery({
    queryKey: ['setup-status'],
    queryFn: api.getSetupStatus,
    retry: false
  });

  // Validate and save token mutation
  const validateMutation = useMutation({
    mutationFn: async (tokenToValidate: string) => {
      const validation = await api.validateToken(tokenToValidate);
      if (!validation.valid) {
        throw new Error(validation.error || 'Invalid token');
      }
      return validation;
    },
    onError: (error: Error) => {
      setValidationError(error.message);
    }
  });

  const saveMutation = useMutation({
    mutationFn: api.saveToken,
    onSuccess: () => {
      // Show success state immediately
      setIsSuccess(true);
      setShowSuccessToast(true);
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    }
  });

  const handleSaveToken = async () => {
    if (!token || token.length < 10) return;

    setValidationError('');
    
    try {
      // First validate
      await validateMutation.mutateAsync(token);
      // Then save
      await saveMutation.mutateAsync(token);
    } catch (error) {
      // Error already handled by mutation
    }
  };

  // If already configured or still loading, don't show anything
  if (isLoadingSetup || setupStatus?.configured) {
    return null;
  }

  const isLoading = validateMutation.isPending || saveMutation.isPending;

  const textStyles = css`
    font-size: 0.9rem;
  `;

  const inputWrapperStyles = css`
    width: 270px;
  `;

  const tokenUrl = (() => {
    const url = new URL('https://github.com/settings/tokens/new');
    url.searchParams.set('scopes', 'repo');
    url.searchParams.set('description', 'PD Prototyping');
    url.searchParams.set('default_expires_at', '90');
    return url.toString();
  })();

  return (
    <Stack direction="column" gap={2}>
      <Text color="secondary">
        Create and enter a GitHub{' '}
        <TextLink href={tokenUrl} external>
          Personal Access Token
        </TextLink>
        {' '} to start sharing.
      </Text>
      
      {validationError && (
        <Alert title="Token Error" severity="error">
          {validationError}
        </Alert>
      )}

      <Stack direction="row" gap={1}>
        <div className={inputWrapperStyles}>
          <SecretInput
            value={token}
            onChange={(e) => {
              setToken(e.currentTarget.value);
              setValidationError('');
            }}
            placeholder="ghp_1a2b3c4..."
            isConfigured={false}
            onReset={() => setToken('')}
            disabled={isLoading}
          />
        </div>
        <Button
          ref={saveButtonRef}
          icon={isLoading ? 'fa fa-spinner' : isSuccess ? 'check' : 'save'}
          size="md"
          variant="primary"
          tooltip={isSuccess ? 'Token saved!' : 'Save token'}
          onClick={handleSaveToken}
          disabled={!token || token.length < 10 || isLoading || isSuccess}
          className={isSuccess ? styles.successButton : undefined}
          aria-label={isSuccess ? 'Token successfully saved' : 'Save token'}
        />
      </Stack>

      {showSuccessToast && saveButtonRef.current && (
        <InlineToast placement="top" referenceElement={saveButtonRef.current}>
          <Text>Token saved. Reloading!</Text>
        </InlineToast>
      )}
    </Stack>
  );
}

const getStyles = (theme: GrafanaTheme2) => ({
  successButton: css({
    backgroundColor: theme.colors.success.main,
    borderColor: theme.colors.success.main,
    color: theme.colors.success.contrastText,
    
    '&:hover': {
      backgroundColor: theme.colors.success.shade,
      borderColor: theme.colors.success.shade,
    },
    
    '&:disabled': {
      backgroundColor: theme.colors.success.main,
      borderColor: theme.colors.success.main,
      opacity: 0.9,
    },
  }),
});
