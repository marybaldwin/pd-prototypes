import { useStyles2, Text } from '@grafana/ui';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';
import img from './img/real-mvp.png';

/**
 * Prototype component
 * This is your main prototype - edit this file to build your prototype!
 */
export function Prototype() {
  const styles = useStyles2(getStyles);

  return (
    <div className={styles.container}>
      <img src={img} alt="Real MVP" />
    </div>
  );
}

const getStyles = (theme: GrafanaTheme2) => ({
  container: css({
    padding: theme.spacing(2),
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  }),
});
