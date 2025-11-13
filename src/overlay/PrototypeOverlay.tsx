import { useState } from 'react';
import { Stack, LinkButton, Text, Spinner, Alert, Button, useStyles2, Icon, TabsBar, Tab, TabContent, Drawer, IconButton, TextLink, Combobox, ComboboxOption } from '@grafana/ui';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';
import { useQuery } from '@tanstack/react-query';
import { SetupWizard } from './SetupWizard';
import { ShareForm } from './ShareForm';
import { useAppTheme, AVAILABLE_THEMES, ThemeId } from '../ThemeProvider';
import * as api from './api';

const getStyles = (theme: GrafanaTheme2) => ({
  floatingButton: css({
    position: 'fixed',
    bottom: theme.spacing(2),
    right: theme.spacing(2),
    zIndex: 9999,
    '& button': {
      cursor: 'pointer',
    },
  }),
  cardHeader: css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  }),
  githubStatus: css({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.5),
    color: theme.colors.text.secondary,
    fontSize: theme.typography.bodySmall.fontSize,
    whiteSpace: 'nowrap',
  }),
  mcpSection: css({
    borderTop: `1px solid ${theme.colors.border.weak}`,
    paddingTop: theme.spacing(2),
    marginTop: theme.spacing(1),
  }),
  mcpServerList: css({
    marginTop: theme.spacing(1),
  }),
  mcpSectionHeading: css({
    fontWeight: 600,
    color: theme.colors.text.primary,
    letterSpacing: '0.02em',
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    cursor: 'pointer',
    '&:hover': {
      color: theme.colors.text.link,
    },
  }),
  mcpServer: css({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    cursor: 'pointer',
    padding: theme.spacing(1),
    marginLeft: theme.spacing(-1),
    marginRight: theme.spacing(-1),
    borderRadius: theme.shape.radius.default,
    transition: theme.transitions.create(['background-color'], {
      duration: theme.transitions.duration.short,
    }),
    '&:hover': {
      backgroundColor: theme.colors.action.hover,
    },
    '&:focus-visible': {
      outline: `2px solid ${theme.colors.primary.main}`,
      outlineOffset: 2,
    },
    '& > *': {
      display: 'flex',
      alignItems: 'center',
    },
  }),
  mcpServerDisconnected: css({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    opacity: 0.5,
    padding: theme.spacing(1),
    marginLeft: theme.spacing(-1),
    marginRight: theme.spacing(-1),
    borderRadius: theme.shape.radius.default,
    '& > *': {
      display: 'flex',
      alignItems: 'center',
    },
  }),
  mcpServerName: css({
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    gap: theme.spacing(0.5),
    minWidth: 130,
  }),
  deploymentStatusWrapper: css({
    marginTop: theme.spacing(1),
  }),
  shareAnotherButton: css({
    marginTop: theme.spacing(1),
  }),
  agentIcon: css({
    width: 16,
    height: 16,
    display: 'inline-block',
    verticalAlign: 'middle',
  }),
  agentIconWrapper: css({
    display: 'inline-block',
    lineHeight: 0,
    cursor: 'help',
  }),
  agentIconsContainer: css({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    minWidth: 48,
    justifyContent: 'flex-start',
  }),
  inlineLink: css({
    fontSize: `${theme.typography.bodySmall.fontSize} !important`,
    lineHeight: `${theme.typography.bodySmall.lineHeight} !important`,
  }),
  mcpServerListContent: css({
    marginTop: theme.spacing(1),
  }),
  loadingContainer: css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing(2, 0),
  }),
  tabContent: css({
    padding: theme.spacing(2, 1.5),
  }),
  themeSelector: css({
    marginBottom: theme.spacing(2),
    paddingTop: theme.spacing(1),
  }),
  themeSelectorLabel: css({
    marginBottom: theme.spacing(0.5),
    fontSize: theme.typography.bodySmall.fontSize,
    fontWeight: theme.typography.fontWeightMedium,
    color: theme.colors.text.secondary,
  }),
  toolsList: css({
    marginTop: theme.spacing(1),
    marginLeft: theme.spacing(3),
    paddingLeft: theme.spacing(2),
    borderLeft: `2px solid ${theme.colors.border.weak}`,
  }),
  toolItem: css({
    padding: theme.spacing(0.5, 0),
    '&:not(:last-child)': {
      marginBottom: theme.spacing(0.5),
    },
  }),
  toolName: css({
    fontFamily: theme.typography.fontFamilyMonospace,
    fontSize: theme.typography.bodySmall.fontSize,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.fontWeightMedium,
  }),
  toolDescription: css({
    fontSize: theme.typography.bodySmall.fontSize,
    color: theme.colors.text.secondary,
    marginTop: theme.spacing(0.25),
  }),
  toolParameters: css({
    fontSize: theme.typography.bodySmall.fontSize,
    color: theme.colors.text.secondary,
    fontFamily: theme.typography.fontFamilyMonospace,
    marginTop: theme.spacing(0.25),
  }),
  expandIcon: css({
    marginRight: theme.spacing(0.5),
    transition: theme.transitions.create(['transform'], {
      duration: theme.transitions.duration.short,
    }),
  }),
  expandIconRotated: css({
    transform: 'rotate(90deg)',
  }),
});

export function PrototypeOverlay() {
  const styles = useStyles2(getStyles);
  const { themeId, setThemeId } = useAppTheme();
  const [sharedResult, setSharedResult] = useState<api.ShareResult | null>(null);
  const [activeTab, setActiveTab] = useState('share');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [showFigmaHelp, setShowFigmaHelp] = useState(false);
  const [expandedServers, setExpandedServers] = useState<Set<string>>(new Set());

  // Check GitHub setup status
  const { data: setupStatus, isLoading: isLoadingSetup } = useQuery({
    queryKey: ['setup-status'],
    queryFn: api.getSetupStatus,
    retry: false
  });

  // Poll deployment status if we have a shared result
  const { data: deploymentStatus } = useQuery({
    queryKey: ['deployment-status', sharedResult?.prNumber],
    queryFn: () => api.getDeploymentStatus(sharedResult!.prNumber),
    enabled: !!sharedResult,
    refetchInterval: (query) => {
      // Stop polling when deployment is successful or failed
      const data = query.state.data;
      if (data?.status === 'success' || data?.status === 'failure') {
        return false;
      }
      return 5000; // Poll every 5 seconds
    }
  });

  // Poll MCP status periodically
  const { data: mcpStatus } = useQuery({
    queryKey: ['mcp-status'],
    queryFn: api.getMCPStatus,
    refetchInterval: 10000, // Poll every 10 seconds
  });

  const handleShared = (result: api.ShareResult) => {
    setSharedResult(result);
  };

  const handleCreateAnother = () => {
    setSharedResult(null);
  };

  const handleThemeChange = (option: ComboboxOption<ThemeId>) => {
    setThemeId(option.value);
  };

  const toggleServerExpanded = (serverName: string) => {
    setExpandedServers(prev => {
      const next = new Set(prev);
      if (next.has(serverName)) {
        next.delete(serverName);
      } else {
        next.add(serverName);
      }
      return next;
    });
  };

  return (
    <>
      {!drawerOpen && (
        <div className={styles.floatingButton}>
          <IconButton
            name="apps"
            size="xl"
            tooltip="Prototype options"
            tooltipPlacement="left"
            onClick={() => setDrawerOpen(true)}
          />
        </div>
      )}
      
      {drawerOpen && (
        <Drawer
          title="🎨 Prototype Tool"
          onClose={() => setDrawerOpen(false)}
          size="sm"
          subtitle={setupStatus?.configured && setupStatus.username ? (
            <div className={styles.githubStatus}>
              <Icon name="github" size="sm" />
              <Text variant="bodySmall">{setupStatus.username}</Text>
            </div>
          ) : undefined}
        >
          <TabsBar>
            <Tab 
              label="Overview" 
              active={activeTab === 'share'} 
              onChangeTab={() => setActiveTab('share')}
            />
            {mcpStatus && mcpStatus.servers.length > 0 && (
              <Tab 
                label="MCP Servers" 
                active={activeTab === 'mcp'} 
                onChangeTab={() => setActiveTab('mcp')}
                counter={mcpStatus.servers.filter(s => s.agents.length > 0).length}
              />
            )}
          </TabsBar>

          <TabContent className={styles.tabContent}>
            {activeTab === 'mcp' && mcpStatus && mcpStatus.servers.length > 0 && (
              <Stack direction="column" gap={2}>
                <Stack direction="column" gap={1}>
                  {mcpStatus.servers.map((server) => {
                      const isConnected = server.agents.length > 0;
                      const isFigma = server.name.toLowerCase().includes('figma');
                      const isExpanded = expandedServers.has(server.name);
                      const hasTools = server.tools && server.tools.length > 0;
                      
                      return (
                        <Stack key={server.name} direction="column" gap={0.5}>
                          <div 
                            className={isConnected ? styles.mcpServer : styles.mcpServerDisconnected}
                            onClick={() => isConnected && hasTools && toggleServerExpanded(server.name)}
                            onKeyDown={(e) => {
                              if (isConnected && hasTools && (e.key === 'Enter' || e.key === ' ')) {
                                e.preventDefault();
                                toggleServerExpanded(server.name);
                              }
                            }}
                            role={isConnected && hasTools ? 'button' : undefined}
                            tabIndex={isConnected && hasTools ? 0 : undefined}
                            aria-expanded={isConnected && hasTools ? isExpanded : undefined}
                          >
                            {isConnected && hasTools && (
                              <Icon 
                                name="angle-right" 
                                size="sm"
                                className={`${styles.expandIcon} ${isExpanded ? styles.expandIconRotated : ''}`}
                              />
                            )}
                            <Icon 
                              name={isConnected ? 'check-circle' : 'exclamation-triangle'} 
                              size="sm"
                              title={isConnected ? 'Connected' : 'Disconnected'}
                            />
                            <span className={styles.mcpServerName}>
                              <Text variant="bodySmall">
                                {server.name}
                              </Text>
                              <Text color="secondary" variant="bodySmall"> ({server.scope})</Text>
                            </span>
                            <div className={styles.agentIconsContainer}>
                              {server.agents.map((agent) => (
                                <span 
                                  key={agent}
                                  className={styles.agentIconWrapper}
                                  title={`${server.name} is registered for ${agent === 'claude' ? 'Claude' : 'Cursor'}`}
                                >
                                  <img 
                                    src={`/build/img/icons/custom/${agent}.svg`}
                                    alt={agent}
                                    className={styles.agentIcon}
                                  />
                                </span>
                              ))}
                            </div>
                          </div>
                          
                          {isConnected && hasTools && isExpanded && (
                            <div className={styles.toolsList}>
                              {server.tools.map((tool) => (
                                <div key={tool.name} className={styles.toolItem}>
                                  <div className={styles.toolName}>{tool.name}</div>
                                  {tool.description && (
                                    <div className={styles.toolDescription}>{tool.description}</div>
                                  )}
                                  {tool.parameters.length > 0 && (
                                    <div className={styles.toolParameters}>
                                      Parameters: {tool.parameters.join(', ')}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                          {!isConnected && isFigma && (
                            <Stack direction="column" gap={1}>
                              <Button 
                                variant="secondary" 
                                size="sm" 
                                fill="text"
                                onClick={() => setShowFigmaHelp(!showFigmaHelp)}
                              >
                                {showFigmaHelp ? 'Hide' : 'Show'} connection instructions
                              </Button>
                              {showFigmaHelp && (
                                <Alert title="" severity="info">
                                  <Text variant="bodySmall">
                                    To connect Figma Desktop, make sure the{' '}
                                    <TextLink 
                                      href="https://developers.figma.com/docs/figma-mcp-server/local-server-installation/#step-1-enable-the-desktop-mcp-server"
                                      external
                                      className={styles.inlineLink}
                                    >
                                      MCP server is enabled
                                    </TextLink>
                                    {' '}and that you've granted either Claude Code or Cursor access.
                                  </Text>
                                </Alert>
                              )}
                            </Stack>
                          )}
                        </Stack>
                      );
                  })}
                </Stack>
              </Stack>
            )}

            {activeTab === 'share' && (isLoadingSetup ? (
              <div className={styles.loadingContainer}>
                <Stack gap={1} alignItems="center" justifyContent="center">
                  <Spinner size="sm" />
                  <Text color="secondary">Loading setup status...</Text>
                </Stack>
              </div>
            ) : !sharedResult ? (
              <>
                <div className={styles.themeSelector}>
                  <div className={styles.themeSelectorLabel}>Theme</div>
                  <Combobox
                    options={AVAILABLE_THEMES}
                    value={themeId}
                    onChange={handleThemeChange}
                    width="auto"
                    minWidth={200}
                  />
                </div>
                <SetupWizard />
                <ShareForm onShared={handleShared} />
              </>
            ) : (
              <Stack direction="column" gap={2}>
                <Alert 
                  title={sharedResult.isUpdate ? "Prototype updated!" : "Prototype shared!"} 
                  severity="success"
                >
                  {sharedResult.isUpdate 
                    ? `Your prototype has been updated. The PR will be rebuilt.`
                    : `Your prototype has been created and a PR has been opened.`
                  }
                </Alert>

                <Stack direction="column" gap={1}>
                  <Text>
                    <strong>Branch:</strong> {sharedResult.branchName}
                  </Text>
                  
                  <LinkButton 
                    href={sharedResult.prUrl} 
                    target="_blank"
                    variant="secondary"
                    size="sm"
                    fill="outline"
                  >
                    View pull request #{sharedResult.prNumber}
                  </LinkButton>

                  {deploymentStatus && (
                    <div className={styles.deploymentStatusWrapper}>
                      <Stack direction="column" gap={1}>
                      {deploymentStatus.status === 'pending' && (
                        <Stack gap={1} alignItems="center">
                          <Spinner size="sm" />
                          <Text color="secondary">Waiting for deployment to start...</Text>
                        </Stack>
                      )}
                      
                      {deploymentStatus.status === 'building' && (
                        <Stack gap={1} alignItems="center">
                          <Spinner size="sm" />
                          <Text color="secondary">Building and deploying...</Text>
                        </Stack>
                      )}
                      
                      {deploymentStatus.status === 'success' && deploymentStatus.url && (
                        <>
                          <Alert title="Deployment Complete!" severity="success">
                            Your prototype is live!
                          </Alert>
                          <LinkButton 
                            href={deploymentStatus.url} 
                            target="_blank"
                            variant="primary"
                            size="sm"
                          >
                            Open preview
                          </LinkButton>
                        </>
                      )}
                      
                      {deploymentStatus.status === 'failure' && (
                        <Alert title="Deployment Failed" severity="error">
                          Check the PR for details or try sharing again.
                        </Alert>
                      )}
                      </Stack>
                    </div>
                  )}
                </Stack>

                <Button 
                  variant="secondary" 
                  size="sm"
                  onClick={handleCreateAnother}
                  className={styles.shareAnotherButton}
                >
                  Share another prototype
                </Button>
              </Stack>
            ))}
          </TabContent>
        </Drawer>
      )}
    </>
  );
}
