import { useStyles2 } from '@grafana/ui';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';
import realMvpImage from '../assets/real-mvp.png';

/**
 * Prototype component
 * This is your main prototype - edit this file to build your prototype!
 */
export function Prototype() {
  const styles = useStyles2(getStyles);

  return (
    <div className={styles.container}>
      <img src={realMvpImage} alt="Real MVP" />
    </div>
  );
}

const getStyles = (theme: GrafanaTheme2) => ({
  container: css({
    padding: theme.spacing(2),
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    width: '100%',
  }),
});
