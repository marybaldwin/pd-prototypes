import { css } from '@emotion/css';
import type { GrafanaTheme2 } from '@grafana/data';
import {
	type ComboboxOption,
	Divider,
	Drawer,
	Icon,
	IconButton,
	Spinner,
	Stack,
	Tab,
	TabContent,
	TabsBar,
	Text,
	useStyles2,
} from '@grafana/ui';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useAppChrome } from '../AppChromeContext';
import { type ThemeId, useAppTheme } from '../ThemeProvider';
import * as api from './api';
import { MCPServerCard } from './mcp/MCPServerCard';
// Debug components - only used in development (see isDebugModeAvailable checks below)
// Vite's tree-shaking will remove unused code in production builds
import {
	DebugProvider,
	ErrorBoundary,
	PrototypeDebugPanel,
	useDebugContext,
} from './prototype-manager/__debug__';
import { AppearanceSection } from './prototype-manager/components/AppearanceSection';
import { GitHubSection } from './prototype-manager/components/GitHubSection';
import { PrototypeSection } from './prototype-manager/components/PrototypeSection';
import { isPrototypeBranch } from './prototype-manager/utils/prototypeName';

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
	sectionTitle: css({
		fontWeight: 550,
		color: theme.colors.text.primary,
		fontSize: '0.9rem',
		letterSpacing: '0.04em',
	}),
	drawerContentWrapper: css({
		margin: theme.spacing(-2),
	}),
});

interface PrototypeMetadata {
	name: string;
	buildTime: string;
	branch?: string;
	username?: string;
}

/**
 * Helper component to sync debug mode visibility with debug context enabled state
 */
function DebugModeSync({ debugModeEnabled }: { debugModeEnabled: boolean }) {
	const debugContext = useDebugContext();

	useEffect(() => {
		// When debug mode visibility is toggled off, also disable debug context
		if (!debugModeEnabled && debugContext.enabled) {
			debugContext.setEnabled(false);
		}
		// When debug mode visibility is toggled on, enable debug context
		else if (debugModeEnabled && !debugContext.enabled) {
			debugContext.setEnabled(true);
		}
	}, [debugModeEnabled, debugContext]);

	return null;
}

export function PrototypeOverlay() {
	const styles = useStyles2(getStyles);
	const { themeId, setThemeId } = useAppTheme();
	const { showAppChrome, setShowAppChrome, showAppToolbar, setShowAppToolbar } = useAppChrome();
	const [activeTab, setActiveTab] = useState('overview');
	const [drawerOpen, setDrawerOpen] = useState(true);
	const [expandedServers, setExpandedServers] = useState<Set<string>>(new Set());
	const [prototypeMetadata, setPrototypeMetadata] = useState<PrototypeMetadata | null>(null);
	const [debugModeEnabled, setDebugModeEnabled] = useState(false);

	// In production, don't attempt API calls to local server
	const isDev = import.meta.env.DEV;
	const setupQueryEnabled = isDev;
	const mcpQueryEnabled = isDev;

	// Load prototype metadata (generated at build time)
	useEffect(() => {
		fetch('./metadata.json')
			.then((res) => res.json())
			.then((data) => setPrototypeMetadata(data))
			.catch(() => {
				// Fallback: extract from URL
				const pathName = window.location.pathname.split('/').filter(Boolean).pop() || 'template';
				setPrototypeMetadata({
					name: pathName,
					buildTime: new Date().toISOString(),
				});
			});
	}, []);

	// Query prototype list to get current branch (for debug mode availability check)
	const { data: prototypeList } = useQuery({
		queryKey: ['prototypes'],
		queryFn: api.listPrototypes,
		enabled: isDev,
		retry: false,
		// Don't show loading/error states, we only need this for branch info
		meta: { silent: true },
	});

	// Debug mode is only available in development on non-prototype branches
	const isDebugModeAvailable =
		isDev && !!prototypeList?.currentBranch && !isPrototypeBranch(prototypeList.currentBranch);

	// Keyboard shortcut to toggle debug mode (Cmd+Alt+Shift+D or Ctrl+Alt+Shift+D)
	// Only enabled in development on non-prototype branches
	useEffect(() => {
		if (!isDebugModeAvailable) {
			return;
		}

		const handleKeyDown = (e: KeyboardEvent) => {
			// Check for Cmd/Ctrl + Alt + Shift + D (case-insensitive)
			if (
				(e.metaKey || e.ctrlKey) &&
				e.altKey &&
				e.shiftKey &&
				(e.key === 'D' || e.key === 'd' || e.code === 'KeyD')
			) {
				e.preventDefault();
				e.stopPropagation();
				setDebugModeEnabled((prev) => {
					const newValue = !prev;
					console.log('[Debug Mode]', newValue ? 'Enabled' : 'Disabled');
					// If enabling debug mode, switch to debug tab
					if (newValue) {
						setActiveTab('debug');
					} else if (activeTab === 'debug') {
						// If disabling and currently on debug tab, switch back to overview
						setActiveTab('overview');
					}
					return newValue;
				});
			}
		};

		window.addEventListener('keydown', handleKeyDown, true); // Use capture phase
		return () => window.removeEventListener('keydown', handleKeyDown, true);
	}, [activeTab, isDebugModeAvailable]);

	// Check GitHub setup status
	const { data: setupStatus, isLoading: isLoadingSetup } = useQuery({
		queryKey: ['setup-status'],
		queryFn: api.getSetupStatus,
		enabled: setupQueryEnabled,
		retry: false,
	});

	// Poll MCP status periodically
	const { data: mcpStatus, isLoading: isLoadingMCP } = useQuery({
		queryKey: ['mcp-status'],
		queryFn: api.getMCPStatus,
		enabled: mcpQueryEnabled,
		refetchInterval: 10000, // Poll every 10 seconds
	});

	const handleThemeChange = (option: ComboboxOption<ThemeId>) => {
		setThemeId(option.value);
	};

	const toggleServerExpanded = (serverName: string) => {
		setExpandedServers((prev) => {
			const next = new Set(prev);
			if (next.has(serverName)) {
				next.delete(serverName);
			} else {
				next.add(serverName);
			}
			return next;
		});
	};

	// Wrapper component that conditionally includes DebugProvider
	const content = (
		<>
			{isDebugModeAvailable && <DebugModeSync debugModeEnabled={debugModeEnabled} />}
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
					width={300}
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
									counter={mcpStatus?.servers.filter((s) => s.agents.length > 0).length}
								/>
								{isDebugModeAvailable && debugModeEnabled && (
									<Tab
										label="Debug"
										active={activeTab === 'debug'}
										onChangeTab={() => setActiveTab('debug')}
										icon="bug"
									/>
								)}
							</TabsBar>
						)}

						<TabContent className={styles.tabContent}>
							{isDebugModeAvailable && debugModeEnabled && activeTab === 'debug' && (
								<ErrorBoundary
									fallbackTitle="Debug Panel Error"
									fallbackMessage="An error occurred in the debug panel. This won't affect the rest of the application."
								>
									<DebugPanelContent />
								</ErrorBoundary>
							)}

							{isDev &&
								activeTab === 'mcp' &&
								(() => {
									if (isLoadingMCP) {
										return (
											<div className={styles.loadingContainer}>
												<Stack gap={1} alignItems="center" justifyContent="center">
													<Spinner size="sm" />
													<Text color="secondary">Loading MCP servers...</Text>
												</Stack>
											</div>
										);
									}

									if (!mcpStatus || mcpStatus.servers.length === 0) {
										return (
											<Stack direction="column" gap={1}>
												<Text color="secondary">No MCP servers configured.</Text>
											</Stack>
										);
									}

									return (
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
									);
								})()}

							{(!isDev || activeTab === 'overview') &&
								(() => {
									if (isLoadingSetup) {
										return (
											<div className={styles.loadingContainer}>
												<Stack gap={1} alignItems="center" justifyContent="center">
													<Spinner size="sm" />
													<Text color="secondary">Loading environment...</Text>
												</Stack>
											</div>
										);
									}

									return (
										<>
											{/* Prototype section - only show if GitHub is configured or in production */}
											{(setupStatus?.configured || !isDev) && (
												<>
													<div className={styles.section}>
														<Stack direction="column" gap={1.5}>
															<Stack direction="row" gap={1} alignItems="center">
																<Icon name="cube" />
																<Text variant="h6">
																	<span className={styles.sectionTitle}>Prototype</span>
																</Text>
															</Stack>
															<div className={styles.sectionContent}>
																<PrototypeSection
																	isDev={isDev}
																	setupStatus={setupStatus}
																	prototypeMetadata={prototypeMetadata}
																/>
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
														<Text variant="h6">
															<span className={styles.sectionTitle}>Appearance</span>
														</Text>
													</Stack>
													<div className={styles.sectionContent}>
														<AppearanceSection
															themeId={themeId}
															onThemeChange={handleThemeChange}
															showAppChrome={showAppChrome}
															onShowAppChromeChange={setShowAppChrome}
															showAppToolbar={showAppToolbar}
															onShowAppToolbarChange={setShowAppToolbar}
														/>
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
																<Text variant="h6">
																	<span className={styles.sectionTitle}>GitHub connection</span>
																</Text>
															</Stack>
															<div className={styles.sectionContent}>
																<GitHubSection setupStatus={setupStatus} />
															</div>
														</Stack>
													</div>
												</>
											)}
										</>
									);
								})()}
						</TabContent>
					</div>
				</Drawer>
			)}
		</>
	);

	// Always wrap with DebugProvider to prevent remounting, but debug mode is only available on non-prototype branches
	return <DebugProvider>{content}</DebugProvider>;
}

// Debug panel content component
function DebugPanelContent() {
	return <PrototypeDebugPanel />;
}
