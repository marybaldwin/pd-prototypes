import { ReactNode } from 'react';
import { useStyles2 } from '@grafana/ui';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';
import { useAppChrome } from './AppChromeContext';
import { AppToolbar } from './AppToolbar';

interface AppChromeProps {
  children: ReactNode;
}

const HEADER_HEIGHT = 40;
const TOOLBAR_HEIGHT = 40;
const SIDEBAR_WIDTH = 300;
const BREAKPOINT_XL = 1200;

const getStyles = (theme: GrafanaTheme2, showToolbar: boolean) => ({
  root: css({
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    width: '100vw',
  }),
  header: css({
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    height: HEADER_HEIGHT,
    backgroundColor: theme.colors.background.primary,
    borderBottom: `1px solid ${theme.colors.border.weak}`,
    zIndex: 1000,
  }),
  contentWrapper: css({
    display: 'flex',
    flex: 1,
    marginTop: showToolbar ? HEADER_HEIGHT + TOOLBAR_HEIGHT : HEADER_HEIGHT,
    width: '100%',
    height: '100%',
  }),
  sidebar: css({
    position: 'fixed',
    top: 0,
    left: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: theme.colors.background.primary,
    borderRight: `1px solid ${theme.colors.border.weak}`,
    zIndex: 1001,
    display: 'none',
    [`@media (min-width: ${BREAKPOINT_XL}px)`]: {
      display: 'block',
    },
  }),
  sidebarTop: css({
    height: showToolbar ? HEADER_HEIGHT + TOOLBAR_HEIGHT : HEADER_HEIGHT,
    borderBottom: `1px solid ${theme.colors.border.weak}`,
  }),
  mainContent: css({
    flex: 1,
    marginLeft: 0,
    [`@media (min-width: ${BREAKPOINT_XL}px)`]: {
      marginLeft: SIDEBAR_WIDTH,
    },
  }),
});

export function AppChrome({ children }: AppChromeProps) {
  const { showAppChrome, showAppToolbar } = useAppChrome();
  const styles = useStyles2((theme) => getStyles(theme, showAppToolbar));

  if (!showAppChrome) {
    return <>{children}</>;
  }

  return (
    <div className={styles.root}>
      <header className={styles.header}></header>
      <AppToolbar />
      <div className={styles.contentWrapper}>
        <aside className={styles.sidebar}>
          <div className={styles.sidebarTop}></div>
        </aside>
        <main className={styles.mainContent}>{children}</main>
      </div>
    </div>
  );
}
