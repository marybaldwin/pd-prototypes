import { useState } from 'react';
import { Modal, Button, Stack, Alert, RadioButtonGroup, Field, Input, useStyles2 } from '@grafana/ui';
import { GrafanaTheme2 } from '@grafana/data';
import { css } from '@emotion/css';
import { useMutation } from '@tanstack/react-query';
import * as api from '../../api';

const getStyles = (theme: GrafanaTheme2) => ({
  modalContent: css({
    minWidth: 500
  }),
  radioGroup: css({
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(2)
  })
});

interface WipCommitDialogProps {
  prototype: api.PrototypeInfo;
  onDismiss: () => void;
  onSuccess: () => void;
}

enum WipOption {
  ShareAsIs = 'share-as-is',
  WriteMessage = 'write-message'
}

export function WipCommitDialog({
  prototype,
  onDismiss,
  onSuccess
}: WipCommitDialogProps) {
  const styles = useStyles2(getStyles);
  const [wipOption, setWipOption] = useState<WipOption>(WipOption.ShareAsIs);
  const [commitMessage, setCommitMessage] = useState('');

  const convertMutation = useMutation({
    mutationFn: async (message: string) => {
      return api.convertWipCommit({ message });
    },
    onSuccess: () => {
      onSuccess();
    },
    onError: (error: Error) => {
      console.error('Convert WIP failed:', error);
    }
  });

  const handleContinue = () => {
    if (wipOption === WipOption.WriteMessage) {
      if (!commitMessage.trim()) {
        return;
      }
      convertMutation.mutate(commitMessage.trim());
    } else {
      // Share as-is
      onSuccess();
    }
  };

  const wipOptions = [
    {
      label: 'Share as-is',
      value: WipOption.ShareAsIs,
      description: 'PR will show "[WIP] Auto-save" commit'
    },
    {
      label: 'Write commit message',
      value: WipOption.WriteMessage,
      description: 'Convert WIP to a proper commit'
    }
  ];

  const canContinue = wipOption === WipOption.ShareAsIs || 
                      (wipOption === WipOption.WriteMessage && commitMessage.trim().length > 0);

  return (
    <Modal
      title="Uncommitted Work"
      isOpen
      onDismiss={onDismiss}
      className={styles.modalContent}
    >
      <Stack direction="column" gap={2}>
        <Alert title="WIP Commit Detected" severity="info">
          You have uncommitted work saved as a WIP commit. How would you like to proceed?
        </Alert>

        <div className={styles.radioGroup}>
          <RadioButtonGroup
            options={wipOptions}
            value={wipOption}
            onChange={setWipOption}
            fullWidth
          />
        </div>

        {wipOption === WipOption.WriteMessage && (
          <Field
            label="Commit message"
            description="Describe the changes you've made"
          >
            <Input
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.currentTarget.value)}
              placeholder="feat: Add user onboarding flow"
              autoFocus
              disabled={convertMutation.isPending}
            />
          </Field>
        )}

        <Stack justifyContent="flex-end">
          <Button
            variant="secondary"
            onClick={onDismiss}
            disabled={convertMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleContinue}
            disabled={!canContinue || convertMutation.isPending}
            icon={convertMutation.isPending ? 'fa fa-spinner' : undefined}
          >
            {convertMutation.isPending ? 'Converting...' : 'Continue'}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
}
