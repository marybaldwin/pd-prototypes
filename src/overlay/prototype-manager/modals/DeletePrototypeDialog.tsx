import { useState } from 'react';
import { Modal, Button, Stack, Alert, Text, RadioButtonGroup, useStyles2 } from '@grafana/ui';
import { GrafanaTheme2 } from '@grafana/data';
import { css } from '@emotion/css';
import { useMutation } from '@tanstack/react-query';
import * as api from '../../api';

const getStyles = (theme: GrafanaTheme2) => ({
  modalContent: css({
    minWidth: 450
  }),
  prototypeName: css({
    fontWeight: 600,
    color: theme.colors.text.primary
  }),
  deleteButton: css({
    backgroundColor: theme.colors.error.main,
    color: theme.colors.error.contrastText,
    '&:hover': {
      backgroundColor: theme.colors.error.shade
    }
  }),
  radioGroup: css({
    marginTop: theme.spacing(1)
  })
});

interface DeletePrototypeDialogProps {
  prototype: api.PrototypeInfo;
  onDismiss: () => void;
  onSuccess: () => void;
}

enum DeleteOption {
  LocalOnly = 'local-only',
  LocalAndPR = 'local-and-pr'
}

export function DeletePrototypeDialog({
  prototype,
  onDismiss,
  onSuccess
}: DeletePrototypeDialogProps) {
  const styles = useStyles2(getStyles);
  const [deleteOption, setDeleteOption] = useState<DeleteOption>(DeleteOption.LocalOnly);

  const isDeployed = prototype.status === api.PrototypeStatus.Deployed;

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const shouldDeleteRemote = isDeployed && deleteOption === DeleteOption.LocalAndPR;
      return api.deletePrototype(prototype.name, shouldDeleteRemote);
    },
    onSuccess: (data) => {
      if (data.closedPR) {
        console.log(`Closed PR #${data.closedPR}`);
      }
      onSuccess();
    },
    onError: (error: Error) => {
      console.error('Delete failed:', error);
    }
  });

  const handleDelete = () => {
    deleteMutation.mutate();
  };

  const deleteOptions = [
    {
      label: 'Delete local branch only',
      value: DeleteOption.LocalOnly,
      description: 'PR and deployment remain active'
    },
    {
      label: 'Delete local branch and close PR',
      value: DeleteOption.LocalAndPR,
      description: 'Deployment will be removed'
    }
  ];

  return (
    <Modal
      title="Delete Prototype"
      isOpen
      onDismiss={onDismiss}
      className={styles.modalContent}
    >
      <Stack direction="column" gap={2}>
        <Text>
          Delete <span className={styles.prototypeName}>{prototype.name}</span>?
        </Text>

        {!isDeployed ? (
          <Alert title="Warning" severity="warning">
            This will remove the local branch. This action cannot be undone.
          </Alert>
        ) : (
          <>
            <Alert title="Warning: Deployed Prototype" severity="warning">
              This prototype is deployed (PR #{prototype.prInfo?.number}).
            </Alert>

            <div>
              <Text weight="medium">What would you like to do?</Text>
              <div className={styles.radioGroup}>
                <RadioButtonGroup
                  options={deleteOptions}
                  value={deleteOption}
                  onChange={setDeleteOption}
                  fullWidth
                />
              </div>
            </div>
          </>
        )}

        <Stack justifyContent="flex-end">
          <Button
            variant="secondary"
            onClick={onDismiss}
            disabled={deleteMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            icon={deleteMutation.isPending ? 'fa fa-spinner' : 'trash-alt'}
          >
            {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
}
