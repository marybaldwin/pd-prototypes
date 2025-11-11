import { useStyles2 } from '@grafana/ui';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';

/**
 * Prototype component
 * This is your main prototype - edit this file to build your prototype!
 */
export function Prototype() {
  const styles = useStyles2(getStyles);

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>Hello, Prototype.</h1>
    </div>
  );
}

const getStyles = (theme: GrafanaTheme2) => ({
  container: css({
    padding: theme.spacing(2),
  }),
  heading: css({
    ...theme.typography.h1,
    color: theme.colors.text.primary,
    margin: 0,
  }),
});
