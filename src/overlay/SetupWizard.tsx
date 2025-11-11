import { useState } from 'react';
import { Button, Text, Stack, Field, SecretInput, Alert } from '@grafana/ui';
import { css } from '@emotion/css';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as api from './api';

export function SetupWizard() {
  const [token, setToken] = useState('');
  const [validationError, setValidationError] = useState('');

  // Check if already configured
  const { data: setupStatus } = useQuery({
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
      // Refresh setup status
      window.location.reload();
    }
  });

  const handleCreateToken = () => {
    const url = new URL('https://github.com/settings/tokens/new');
    url.searchParams.set('scopes', 'repo');
    url.searchParams.set('description', 'PD Prototyping');
    url.searchParams.set('default_expires_at', '90');
    window.open(url.toString(), '_blank');
  };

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

  const handleUpdateToken = () => {
    localStorage.removeItem('token_configured');
    window.location.reload();
  };

  // If already configured, show success state
  if (setupStatus?.configured) {
    return (
      <Stack direction="column" gap={1}>
        <Text color="success">✓ Connected to GitHub as {setupStatus.username}</Text>
        <Button variant="secondary" size="sm" onClick={handleUpdateToken}>
          Update Token
        </Button>
      </Stack>
    );
  }

  const isLoading = validateMutation.isPending || saveMutation.isPending;

  const textStyles = css`
    font-size: 0.9rem;
  `;

  return (
    <Stack direction="column" gap={2}>
      <div className={textStyles}>
        <Text color="secondary">
          Welcome! To get started, first create a Personal Access Token on GitHub and enter it here.
        </Text>
      </div>
      
      {validationError && (
        <Alert title="Token Error" severity="error">
          {validationError}
        </Alert>
      )}

      <Field label="GitHub token">
        <SecretInput
          value={token}
          onChange={(e) => {
            setToken(e.currentTarget.value);
            setValidationError('');
          }}
          placeholder="ghp_xxxxxxxxxxxx"
          isConfigured={false}
          onReset={() => setToken('')}
          disabled={isLoading}
        />
      </Field>

      <Stack direction="row">
        <Button size="sm" icon="github" fill="outline" onClick={handleCreateToken}>
          Create token
        </Button>

        <Button
          variant="primary" 
          size="sm" 
          onClick={handleSaveToken}
          disabled={!token || token.length < 10 || isLoading}
        >
          {isLoading ? 'Validating...' : 'Save'}
        </Button>
      </Stack>
    </Stack>
  );
}
