import { css } from '@emotion/css';
import type { GrafanaTheme2 } from '@grafana/data';
import { Text, useStyles2 } from '@grafana/ui';

/**
 * Prototype component
 * This is your main prototype - edit this file to build your prototype!
 */
export function Prototype() {
	const styles = useStyles2(getStyles);

	return (
		<div className={styles.container}>
			<Text color="secondary" element="h3" italic>
				We've only just begun&hellip;
			</Text>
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
