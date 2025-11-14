import { useStyles2 } from '@grafana/ui';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';
import { useAppChrome } from './AppChromeContext';

const TOOLBAR_HEIGHT = 40;
const HEADER_HEIGHT = 40;

const getStyles = (theme: GrafanaTheme2) => ({
  toolbar: css({
    position: 'fixed',
    top: HEADER_HEIGHT,
    left: 0,
    right: 0,
    height: TOOLBAR_HEIGHT,
    backgroundColor: theme.colors.background.primary,
    borderBottom: `1px solid ${theme.colors.border.weak}`,
    zIndex: 1000,
  }),
});

export function AppToolbar() {
  const styles = useStyles2(getStyles);
  const { showAppChrome, showAppToolbar } = useAppChrome();

  if (!showAppChrome || !showAppToolbar) {
    return null;
  }

  return <div className={styles.toolbar}></div>;
}
