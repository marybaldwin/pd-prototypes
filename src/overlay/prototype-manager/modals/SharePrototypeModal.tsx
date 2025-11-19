import { useState } from 'react';
import { Modal, Button, Stack, Alert, Text, Spinner, useStyles2 } from '@grafana/ui';
import { GrafanaTheme2 } from '@grafana/data';
import { css } from '@emotion/css';
import { useMutation } from '@tanstack/react-query';
import * as api from '../../api';

const getStyles = (theme: GrafanaTheme2) => ({
  modalContent: css({
    minWidth: 500
  }),
  progressContainer: css({
    padding: theme.spacing(3, 0),
    textAlign: 'center'
  }),
  successContainer: css({
    padding: theme.spacing(2, 0)
  }),
  linkContainer: css({
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1),
    padding: theme.spacing(2),
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.shape.radius.default,
    border: `1px solid ${theme.colors.border.weak}`
  }),
  link: css({
    color: theme.colors.primary.text,
    textDecoration: 'none',
    '&:hover': {
      textDecoration: 'underline'
    }
  })
});

interface SharePrototypeModalProps {
  prototype: api.PrototypeInfo;
  onDismiss: () => void;
  onSuccess: (result: api.ShareResult) => void;
}

export function SharePrototypeModal({
  prototype,
  onDismiss,
  onSuccess
}: SharePrototypeModalProps) {
  const styles = useStyles2(getStyles);
  const [shareResult, setShareResult] = useState<api.ShareResult | null>(null);

  const isUpdate = prototype.status === api.PrototypeStatus.Deployed;

  const shareMutation = useMutation({
    mutationFn: async () => {
      return api.sharePrototype(prototype.name, isUpdate);
    },
    onSuccess: (result) => {
      setShareResult(result);
      // Wait a moment to show success before calling onSuccess
      setTimeout(() => {
        onSuccess(result);
      }, 1500);
    }
  });

  const handleShare = () => {
    shareMutation.mutate();
  };

  const isSharing = shareMutation.isPending;
  const hasSucceeded = shareMutation.isSuccess && shareResult;

  return (
    <Modal
      title={isUpdate ? `Update "${prototype.name}"` : `Share "${prototype.name}"`}
      isOpen
      onDismiss={onDismiss}
      className={styles.modalContent}
    >
      <Stack direction="column" gap={2}>
        {!isSharing && !hasSucceeded && (
          <>
            <Text color="secondary">
              {isUpdate 
                ? 'This will push your latest changes and update the pull request.'
                : 'This will create a pull request and deploy a preview of your prototype.'}
            </Text>

            <Stack justifyContent="flex-end">
              <Button variant="secondary" onClick={onDismiss}>
                Cancel
              </Button>
              <Button 
                variant="primary" 
                icon="rocket"
                onClick={handleShare}
              >
                {isUpdate ? 'Update' : 'Share'}
              </Button>
            </Stack>
          </>
        )}

        {isSharing && (
          <div className={styles.progressContainer}>
            <Stack direction="column" gap={2} alignItems="center" justifyContent="center">
              <Spinner size="lg" />
              <Text color="secondary">
                {isUpdate ? 'Updating prototype...' : 'Sharing prototype...'}
              </Text>
              <Text variant="bodySmall" color="secondary">
                This may take a moment...
              </Text>
            </Stack>
          </div>
        )}

        {hasSucceeded && shareResult && (
          <div className={styles.successContainer}>
            <Stack direction="column" gap={2}>
              <Alert 
                title={isUpdate ? 'Prototype updated!' : 'Prototype shared!'}
                severity="success"
              >
                {isUpdate 
                  ? 'Your changes have been pushed and the preview is being updated.'
                  : 'Your prototype has been deployed and is ready to view.'}
              </Alert>

              <div className={styles.linkContainer}>
                <Stack direction="column" gap={1}>
                  <Text variant="h6">Links</Text>
                  
                  <Stack direction="row" gap={1} alignItems="center">
                    <Text color="secondary">PR:</Text>
                    <a 
                      href={shareResult.prUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.link}
                    >
                      #{shareResult.prNumber}
                    </a>
                  </Stack>

                  <Stack direction="row" gap={1} alignItems="center">
                    <Text color="secondary">Preview:</Text>
                    <a 
                      href={shareResult.previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.link}
                    >
                      {shareResult.previewUrl}
                    </a>
                  </Stack>
                </Stack>
              </div>
            </Stack>
          </div>
        )}

        {shareMutation.isError && (
          <Alert 
            title="Share failed" 
            severity="error"
            onRemove={() => shareMutation.reset()}
          >
            {shareMutation.error instanceof Error 
              ? shareMutation.error.message 
              : 'Failed to share prototype. Please try again.'}
          </Alert>
        )}
      </Stack>
    </Modal>
  );
}
