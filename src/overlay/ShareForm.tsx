import { useState, useEffect } from 'react';
import { Button, Field, Input, Stack, Text, Alert } from '@grafana/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as api from './api';

interface ShareFormProps {
  onShared?: (result: api.ShareResult) => void;
}

export function ShareForm({ onShared }: ShareFormProps) {
  const [name, setName] = useState('');
  const [validationError, setValidationError] = useState('');
  const [isValidating, setIsValidating] = useState(false);

  // Check if user is set up
  const { data: setupStatus } = useQuery({
    queryKey: ['setup-status'],
    queryFn: api.getSetupStatus,
    retry: false
  });

  // Validate prototype name as user types (debounced)
  useEffect(() => {
    if (!name || name.length < 2) {
      setValidationError('');
      return;
    }

    const timer = setTimeout(async () => {
      setIsValidating(true);
      try {
        const result = await api.validatePrototype(name);
        if (result.exists) {
          setValidationError('A prototype with this name already exists. You can update it by sharing again.');
        } else {
          setValidationError('');
        }
      } catch (error) {
        console.error('Validation error:', error);
      } finally {
        setIsValidating(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [name]);

  const shareMutation = useMutation({
    mutationFn: async (prototypeName: string) => {
      // Check if it exists to determine if it's an update
      const validation = await api.validatePrototype(prototypeName);
      return api.sharePrototype(prototypeName, validation.exists);
    },
    onSuccess: (result) => {
      if (onShared) {
        onShared(result);
      }
    },
    onError: (error: Error) => {
      setValidationError(error.message);
    }
  });

  const handleShare = async () => {
    if (!name || !setupStatus?.configured) return;
    
    setValidationError('');
    await shareMutation.mutateAsync(name);
  };

  // Normalize prototype name (kebab-case)
  const handleNameChange = (value: string) => {
    const normalized = value
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    setName(normalized);
  };

  if (!setupStatus?.configured) {
    return null;
  }

  const isSharing = shareMutation.isPending;
  const canShare = name && name.length >= 2 && !isValidating && !isSharing;

  return (
    <Stack direction="column" gap={1}>
      <Text color="secondary">
        Create or update a shareable prototype deployment.
      </Text>

      {shareMutation.isError && (
        <Alert title="Share failed" severity="error">
          {validationError || 'Failed to share prototype. Please try again.'}
        </Alert>
      )}

      <Field 
        label="Prototype name"
        description="Use lowercase letters, numbers, and hyphens"
        invalid={!!validationError && !validationError.includes('update')}
        error={validationError && !validationError.includes('update') ? validationError : undefined}
      >
        <Input
          value={name}
          onChange={(e) => handleNameChange(e.currentTarget.value)}
          placeholder="checkout-flow"
          disabled={isSharing}
        />
      </Field>

      {validationError && validationError.includes('update') && (
        <Alert title="Prototype exists" severity="info">
          {validationError}
        </Alert>
      )}

      <Button 
        disabled={!canShare} 
        variant="primary" 
        size="sm"
        onClick={handleShare}
      >
        {isSharing ? 'Sharing...' : 'Share prototype'}
      </Button>
    </Stack>
  );
}
