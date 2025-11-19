import { useState } from 'react';
import { Stack, Button, Alert, Text, Icon, TextLink, useStyles2 } from '@grafana/ui';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';
import { MCPServer, MCPTool } from '../api';

interface MCPServerCardProps {
  server: MCPServer;
  isExpanded: boolean;
  onToggleExpanded: (serverName: string) => void;
}

const getStyles = (theme: GrafanaTheme2) => ({
  mcpServer: css({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(1, 1.5),
    borderRadius: theme.shape.radius.default,
    backgroundColor: theme.colors.background.secondary,
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: theme.colors.action.hover,
    },
  }),
  mcpServerDisconnected: css({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(1, 1.5),
    borderRadius: theme.shape.radius.default,
    backgroundColor: theme.colors.background.secondary,
    opacity: 0.6,
  }),
  agentIconsContainer: css({
    marginLeft: 'auto',
    display: 'flex',
    gap: theme.spacing(0.5),
  }),
  agentIconWrapper: css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  }),
  agentIcon: css({
    width: 16,
    height: 16,
    display: 'block',
  }),
  expandIcon: css({
    transition: 'transform 0.2s',
    minWidth: 16,
  }),
  expandIconRotated: css({
    transform: 'rotate(90deg)',
  }),
  mcpServerName: css({
    display: 'inline-flex',
    alignItems: 'baseline',
    gap: theme.spacing(0.75),
    minWidth: 150,
  }),
  mcpServerNameText: css({
    fontWeight: 700,
    fontSize: theme.typography.body.fontSize,
    lineHeight: theme.typography.body.lineHeight,
    color: theme.colors.text.primary,
  }),
  toolsList: css({
    margin: theme.spacing(0, 1, 0.5, 3),
    paddingLeft: theme.spacing(2),
    borderLeft: `2px solid ${theme.colors.border.weak}`,
  }),
  toolItem: css({
    padding: theme.spacing(0.5, 1),
    marginLeft: theme.spacing(-1),
    marginRight: theme.spacing(-1),
    borderRadius: theme.shape.radius.default,
    '&:not(:last-child)': {
      marginBottom: theme.spacing(0.5),
    },
  }),
  toolItemOdd: css({
    backgroundColor: `${theme.colors.background.secondary}99`,
  }),
  toolName: css({
    fontFamily: theme.typography.fontFamilyMonospace,
    fontSize: theme.typography.bodySmall.fontSize,
    fontWeight: 600,
  }),
  toolDescription: css({
    fontSize: theme.typography.bodySmall.fontSize,
    color: theme.colors.text.secondary,
    marginTop: theme.spacing(0.25),
  }),
  toolParameters: css({
    fontSize: theme.typography.bodySmall.fontSize,
    color: theme.colors.text.disabled,
    fontFamily: theme.typography.fontFamilyMonospace,
    marginTop: theme.spacing(0.25),
  }),
  expandIconSpacer: css({
    width: 16,
    marginRight: theme.spacing(0.5),
  }),
});

export function MCPServerCard({ server, isExpanded, onToggleExpanded }: MCPServerCardProps) {
  const styles = useStyles2(getStyles);
  const [showFigmaHelp, setShowFigmaHelp] = useState(false);

  const isRegistered = server.agents.length > 0;
  const isHealthy = server.healthy;
  const isConnected = isRegistered && isHealthy;
  const isFigma = server.name.toLowerCase().includes('figma');
  const hasTools = server.tools && server.tools.length > 0;

  return (
    <Stack key={server.name} direction="column" gap={0.5}>
      <div
        className={isConnected ? styles.mcpServer : styles.mcpServerDisconnected}
        onClick={() => isConnected && hasTools && onToggleExpanded(server.name)}
        onKeyDown={(e) => {
          if (isConnected && hasTools && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onToggleExpanded(server.name);
          }
        }}
        role={isConnected && hasTools ? 'button' : undefined}
        tabIndex={isConnected && hasTools ? 0 : undefined}
        aria-expanded={isConnected && hasTools ? isExpanded : undefined}
      >
        {isConnected && hasTools ? (
          <Icon
            name="angle-right"
            size="sm"
            className={`${styles.expandIcon} ${isExpanded ? styles.expandIconRotated : ''}`}
          />
        ) : (
          <span className={styles.expandIconSpacer} />
        )}
        <Icon
          name={isConnected ? 'check-circle' : isRegistered ? 'info-circle' : 'exclamation-triangle'}
          size="sm"
          title={
            isConnected
              ? 'Connected and healthy'
              : isRegistered
              ? 'Registered but connection failing'
              : 'Disconnected'
          }
        />
        <div className={styles.mcpServerName}>
          <div className={styles.mcpServerNameText}>{server.name}</div>
          <Text color="secondary" variant="bodySmall">
            {' '}
            ({server.scope})
          </Text>
        </div>
        <div className={styles.agentIconsContainer}>
          {server.agents.map((agent: 'claude' | 'cursor') => (
            <span
              key={agent}
              className={styles.agentIconWrapper}
              title={`${server.name} is registered for ${agent === 'claude' ? 'Claude' : 'Cursor'}`}
            >
              <img src={`/build/img/icons/custom/${agent}.svg`} alt={agent} className={styles.agentIcon} />
            </span>
          ))}
        </div>
      </div>

      {isConnected && hasTools && isExpanded && (
        <div className={styles.toolsList}>
          {server.tools.map((tool: MCPTool, index: number) => (
            <div key={tool.name} className={`${styles.toolItem} ${index % 2 === 1 ? styles.toolItemOdd : ''}`}>
              <div className={styles.toolName}>{tool.name}</div>
              {tool.description && <div className={styles.toolDescription}>{tool.description}</div>}
              {tool.parameters.length > 0 && <div className={styles.toolParameters}>{tool.parameters.join(', ')}</div>}
            </div>
          ))}
        </div>
      )}
      {!isConnected && isFigma && (
        <Stack direction="column" gap={1}>
          <Button variant="secondary" size="sm" fill="text" onClick={() => setShowFigmaHelp(!showFigmaHelp)}>
            {showFigmaHelp ? 'Hide' : 'Show'} connection instructions
          </Button>
          {showFigmaHelp && (
            <Alert title="" severity="info">
              <Text variant="bodySmall">
                To connect Figma Desktop, make sure the{' '}
                <TextLink
                  href="https://developers.figma.com/docs/figma-mcp-server/local-server-installation/#step-1-enable-the-desktop-mcp-server"
                  external
                >
                  MCP server is enabled
                </TextLink>{' '}
                and that you've granted either Claude Code or Cursor access.
              </Text>
            </Alert>
          )}
        </Stack>
      )}
    </Stack>
  );
}
