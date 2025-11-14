import { useState, useEffect } from 'react';
import { Button, Field, Input, Stack, Text, Alert, InlineField } from '@grafana/ui';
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
  const { data: setupStatus, isLoading: isLoadingSetup } = useQuery({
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

  // Normalize prototype name (kebab-case or snake_case)
  const handleNameChange = (value: string) => {
    const normalized = value
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .replace(/[-_]+/g, (match) => match[0])
      .replace(/^[-_]+/, '');
    setName(normalized);
    
    // Clear any previous mutation errors when user starts typing again
    if (shareMutation.isError) {
      shareMutation.reset();
      setValidationError('');
    }
  };

  if (isLoadingSetup || !setupStatus?.configured) {
    return null;
  }

  const isSharing = shareMutation.isPending;
  const canShare = name && name.length >= 2 && !isSharing;

  return (
    <Stack direction="column" gap={2}>
      <Stack direction="column" gap={1}>
        <Stack direction="row" gap={1}>
          <Input
            value={name}
            onChange={(e) => handleNameChange(e.currentTarget.value)}
            placeholder="onboarding-flow..."
            disabled={isSharing}
          />
          <Button 
            disabled={!canShare} 
            variant="primary" 
            size="md"
            icon={isSharing ? 'fa fa-spinner' : 'rocket'}
            tooltip={isSharing ? 'Sharing...' : 'Share prototype'}
            onClick={handleShare}
          />
        </Stack>

        {validationError && validationError.includes('update') && (
          <Alert title="Prototype exists" severity="info">
            {validationError}
          </Alert>
        )}
      </Stack>

      {shareMutation.isError && (
        <Alert 
          title="Share failed" 
          severity="error"
          onRemove={() => {
            shareMutation.reset();
            setValidationError('');
          }}
        >
          {validationError || 'Failed to share prototype. Please try again.'}
        </Alert>
      )}
    </Stack>
  );
}
