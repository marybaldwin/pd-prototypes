import { useState, useEffect } from 'react';
import { Stack, LinkButton, Text, Spinner, Alert, Button, useStyles2, Icon, TabsBar, Tab, TabContent, Drawer, IconButton, TextLink, Combobox, ComboboxOption, Divider, InlineField, Switch } from '@grafana/ui';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';
import { useQuery } from '@tanstack/react-query';
import { SetupWizard } from './SetupWizard';
import { ShareForm } from './ShareForm';
import { PrototypeManager } from './PrototypeManager';
import { MCPServerCard } from './MCPServerCard';
import { useAppTheme, AVAILABLE_THEMES, ThemeId } from '../ThemeProvider';
import { useAppChrome } from '../AppChromeContext';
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
  drawerTitle: css({
    fontWeight: 'bolder',
    fontSize: '0.9rem',
    color: theme.colors.text.primary,
    // letterSpacing: '0.42em', // for a shorter brand name
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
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
  deploymentStatusWrapper: css({
    marginTop: theme.spacing(1),
  }),
  shareAnotherButton: css({
    marginTop: theme.spacing(1),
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
    padding: theme.spacing(2),
  }),
  sectionContent: css({
    padding: theme.spacing(0.75, 1.25, 0, 1.25),
  }),
  section: css({
    padding: theme.spacing(1, 0),
  }),
  comboboxWrapper: css({
    maxWidth: 210,
  }),
  sectionTitle: css({
    fontWeight: 550,
    color: theme.colors.text.primary,
    fontSize: '0.9rem',
    letterSpacing: '0.04em',
  }),
  drawerContentWrapper: css({
    margin: theme.spacing(-2),
  }),
  clickableLabel: css({
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
  }),
  clickableLabelDisabled: css({
    cursor: 'not-allowed',
    display: 'flex',
    alignItems: 'center',
    opacity: 0.4,
  }),
  indentedField: css({
    marginLeft: theme.spacing(4.75),
    paddingLeft: theme.spacing(0.25),
    position: 'relative',
    '&::before': {
      content: '""',
      position: 'absolute',
      left: theme.spacing(-2.8),
      top: theme.spacing(-1),
      width: theme.spacing(2.5),
      height: theme.spacing(2.3),
      borderLeft: `2px solid ${theme.colors.border.medium}`,
      borderBottom: `2px solid ${theme.colors.border.medium}`,
      borderBottomLeftRadius: theme.spacing(0.75),
    }
  }),
});

interface PrototypeMetadata {
  name: string;
  buildTime: string;
  branch?: string;
  username?: string;
}

export function PrototypeOverlay() {
  const styles = useStyles2(getStyles);
  const { themeId, setThemeId } = useAppTheme();
  const { showAppChrome, setShowAppChrome, showAppToolbar, setShowAppToolbar } = useAppChrome();
  const [sharedResult, setSharedResult] = useState<api.ShareResult | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [expandedServers, setExpandedServers] = useState<Set<string>>(new Set());
  const [prototypeMetadata, setPrototypeMetadata] = useState<PrototypeMetadata | null>(null);
  const [usePrototypeManager, setUsePrototypeManager] = useState(true); // Feature flag

  // In production, don't attempt API calls to local server
  const isDev = import.meta.env.DEV;
  const setupQueryEnabled = isDev;
  const mcpQueryEnabled = isDev;

  // Load prototype metadata (generated at build time)
  useEffect(() => {
    fetch('./metadata.json')
      .then(res => res.json())
      .then(data => setPrototypeMetadata(data))
      .catch(() => {
        // Fallback: extract from URL
        const pathName = window.location.pathname.split('/').filter(Boolean).pop() || 'template';
        setPrototypeMetadata({ name: pathName, buildTime: new Date().toISOString() });
      });
  }, []);

  // Check GitHub setup status
  const { data: setupStatus, isLoading: isLoadingSetup } = useQuery({
    queryKey: ['setup-status'],
    queryFn: api.getSetupStatus,
    enabled: setupQueryEnabled,
    retry: false
  });

  // Poll deployment status if we have a shared result
  const { data: deploymentStatus } = useQuery({
    queryKey: ['deployment-status', sharedResult?.prNumber],
    queryFn: () => api.getDeploymentStatus(sharedResult!.prNumber),
    enabled: isDev && !!sharedResult,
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
  const { data: mcpStatus, isLoading: isLoadingMCP } = useQuery({
    queryKey: ['mcp-status'],
    queryFn: api.getMCPStatus,
    enabled: mcpQueryEnabled,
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
          title={
            <div className={styles.drawerTitle}>
              <Icon name="apps" size="md" /> PROTOTYPING
            </div>
          }
          onClose={() => setDrawerOpen(false)}
          size="sm"
        >
          <div className={styles.drawerContentWrapper}>
            {isDev && (
              <TabsBar>
                <Tab 
                  label="Overview" 
                  active={activeTab === 'overview'} 
                  onChangeTab={() => setActiveTab('overview')}
                />
                <Tab 
                  label="MCP Servers" 
                  active={activeTab === 'mcp'} 
                  onChangeTab={() => setActiveTab('mcp')}
                  counter={mcpStatus?.servers.filter(s => s.agents.length > 0).length}
                />
              </TabsBar>
            )}

            <TabContent className={styles.tabContent}>
            {isDev && activeTab === 'mcp' && (
              isLoadingMCP ? (
                <div className={styles.loadingContainer}>
                  <Stack gap={1} alignItems="center" justifyContent="center">
                    <Spinner size="sm" />
                    <Text color="secondary">Loading MCP servers...</Text>
                  </Stack>
                </div>
              ) : !mcpStatus || mcpStatus.servers.length === 0 ? (
                <Stack direction="column" gap={1}>
                  <Text color="secondary">No MCP servers configured.</Text>
                </Stack>
              ) : (
                <Stack direction="column" gap={2}>
                  <Stack direction="column" gap={0.5}>
                    {mcpStatus.servers.map((server) => (
                      <MCPServerCard
                        key={server.name}
                        server={server}
                        isExpanded={expandedServers.has(server.name)}
                        onToggleExpanded={toggleServerExpanded}
                      />
                    ))}
                  </Stack>
                </Stack>
              )
            )}

            {(!isDev || activeTab === 'overview') && (isLoadingSetup ? (
              <div className={styles.loadingContainer}>
                <Stack gap={1} alignItems="center" justifyContent="center">
                  <Spinner size="sm" />
                  <Text color="secondary">Loading environment...</Text>
                </Stack>
              </div>
            ) : !sharedResult ? (
              <>
                {/* Prototype section - only show if GitHub is configured or in production */}
                {(setupStatus?.configured || !isDev) && (
                  <>
                    <div className={styles.section}>
                      <Stack direction="column" gap={1.5}>
                        <Stack direction="row" gap={1} alignItems="center">
                          <Icon name="cube" />
                          <Text variant="h6"><span className={styles.sectionTitle}>Prototype</span></Text>
                        </Stack>
                        <div className={styles.sectionContent}>
                          <Stack direction="column" gap={1.5}>
                            {isDev && setupStatus?.configured ? (
                              usePrototypeManager ? (
                                <PrototypeManager onShared={handleShared} />
                              ) : (
                                <ShareForm onShared={handleShared} />
                              )
                            ) : (
                              <Text variant="bodySmall" color="secondary">
                                {prototypeMetadata?.name || 'Loading...'}
                              </Text>
                            )}
                          </Stack>
                        </div>
                      </Stack>
                    </div>
                    <Divider spacing={2.5} />
                  </>
                )}

                {/* Appearance section - always visible */}
                <div className={styles.section}>
                  <Stack direction="column" gap={1.5}>
                    <Stack direction="row" gap={1} alignItems="center">
                      <span>🎨</span>
                      <Text variant="h6"><span className={styles.sectionTitle}>Appearance</span></Text>
                    </Stack>
                    <div className={styles.sectionContent}>
                      <Stack direction="column" gap={2.5}>
                        <InlineField label="Theme" labelWidth={10}>
                          <div className={styles.comboboxWrapper}>
                            <Combobox
                              options={AVAILABLE_THEMES}
                              value={themeId}
                              onChange={handleThemeChange}
                              width={21}
                            />
                          </div>
                        </InlineField>
                        <Stack direction="column" gap={1.5}>
                          <Stack direction="row" gap={1} alignItems="center">
                            <Switch
                              value={showAppChrome}
                              onChange={(e) => setShowAppChrome(e.currentTarget.checked)}
                            />
                            <span 
                              onClick={() => setShowAppChrome(!showAppChrome)}
                              className={styles.clickableLabel}
                            >
                              <Text variant="bodySmall">Show app chrome</Text>
                            </span>
                          </Stack>
                          <div className={styles.indentedField}>
                            <Stack direction="row" gap={1} alignItems="center">
                              <Switch
                                value={showAppToolbar}
                                onChange={(e) => setShowAppToolbar(e.currentTarget.checked)}
                                disabled={!showAppChrome}
                              />
                              <span 
                                onClick={() => showAppChrome && setShowAppToolbar(!showAppToolbar)}
                                className={showAppChrome ? styles.clickableLabel : styles.clickableLabelDisabled}
                              >
                                <Text variant="bodySmall">Show toolbar</Text>
                              </span>
                            </Stack>
                          </div>
                        </Stack>
                      </Stack>
                    </div>
                  </Stack>
                </div>

                {/* GitHub section - dev only */}
                {isDev && (
                  <>
                    <Divider spacing={2.5} />
                    <div className={styles.section}>
                      <Stack direction="column" gap={1.5}>
                        <Stack direction="row" gap={1} alignItems="center">
                          <Icon name="github" />
                          <Text variant="h6"><span className={styles.sectionTitle}>GitHub connection</span></Text>
                        </Stack>
                        <div className={styles.sectionContent}>
                          <Stack direction="column" gap={1.5}>
                            {setupStatus?.configured ? (
                              <Text variant="bodySmall" color="secondary">{setupStatus.username ? `@${setupStatus.username}` : 'Connected'}</Text>
                            ) : (
                              <SetupWizard />
                            )}
                          </Stack>
                        </div>
                      </Stack>
                    </div>
                  </>
                )}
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
          </div>
        </Drawer>
      )}
    </>
  );
}
