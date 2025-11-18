import { Button, Stack, Text, useStyles2 } from '@grafana/ui';
import { GrafanaTheme2 } from '@grafana/data';
import { css } from '@emotion/css';
import * as api from './api';

const getStyles = (theme: GrafanaTheme2) => ({
  container: css({
    borderTop: `1px solid ${theme.colors.border.weak}`,
    paddingTop: theme.spacing(2)
  }),
  buttonGroup: css({
    display: 'flex',
    gap: theme.spacing(1),
    flexWrap: 'wrap'
  }),
  prototypeInfo: css({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(1.5)
  }),
  prototypeName: css({
    fontWeight: 600,
    color: theme.colors.text.primary,
    fontSize: theme.typography.h6.fontSize
  }),
  statusBadge: css({
    fontSize: theme.typography.bodySmall.fontSize,
    padding: theme.spacing(0.25, 0.75),
    borderRadius: theme.shape.radius.default,
    backgroundColor: theme.colors.background.secondary,
    color: theme.colors.text.secondary,
    border: `1px solid ${theme.colors.border.weak}`
  }),
  wipBadge: css({
    backgroundColor: theme.colors.warning.transparent,
    color: theme.colors.warning.text,
    border: `1px solid ${theme.colors.warning.border}`
  }),
  deployedBadge: css({
    backgroundColor: theme.colors.info.transparent,
    color: theme.colors.info.text,
    border: `1px solid ${theme.colors.info.border}`
  })
});

interface PrototypeActionsProps {
  prototype: api.PrototypeInfo;
  onRename: () => void;
  onDelete: () => void;
  onShare: () => void;
}

export function PrototypeActions({
  prototype,
  onRename,
  onDelete,
  onShare
}: PrototypeActionsProps) {
  const styles = useStyles2(getStyles);

  const isDeployed = prototype.status === api.PrototypeStatus.Deployed;

  return (
    <div className={styles.container}>
      <Stack direction="column" gap={1.5}>
        <div className={styles.prototypeInfo}>
          <Text className={styles.prototypeName}>{prototype.name}</Text>
          
          {prototype.hasWipCommit && (
            <span className={`${styles.statusBadge} ${styles.wipBadge}`}>
              WIP
            </span>
          )}
          
          {isDeployed && (
            <span className={`${styles.statusBadge} ${styles.deployedBadge}`}>
              Deployed
            </span>
          )}
        </div>

        <div className={styles.buttonGroup}>
          <Button
            variant="secondary"
            size="sm"
            icon="edit"
            onClick={onRename}
            tooltip="Rename prototype"
            aria-label={`Rename ${prototype.name}`}
          >
            Rename
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon="trash-alt"
            onClick={onDelete}
            tooltip="Delete prototype"
            aria-label={`Delete ${prototype.name}`}
          >
            Delete
          </Button>

          <Button
            variant="primary"
            size="sm"
            icon="share-alt"
            onClick={onShare}
            tooltip={isDeployed ? 'Update deployment' : 'Share prototype'}
            aria-label={isDeployed ? `Update ${prototype.name} deployment` : `Share ${prototype.name}`}
          >
            {isDeployed ? 'Update' : 'Share'}
          </Button>
        </div>

        {isDeployed && prototype.prInfo && (
          <Stack direction="column" gap={0.5}>
            <Text variant="bodySmall" color="secondary">
              PR #{prototype.prInfo.number} • 
              <a 
                href={prototype.prInfo.url} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ marginLeft: '4px' }}
              >
                View PR
              </a>
              {' • '}
              <a 
                href={prototype.prInfo.previewUrl} 
                target="_blank" 
                rel="noopener noreferrer"
              >
                View Preview
              </a>
            </Text>
          </Stack>
        )}
      </Stack>
    </div>
  );
}
