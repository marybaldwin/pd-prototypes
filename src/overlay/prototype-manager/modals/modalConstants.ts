import { css } from '@emotion/css';
import type { GrafanaTheme2 } from '@grafana/data';

/**
 * Standard width for all prototype modals
 */
export const MODAL_WIDTH = 470;

/**
 * Common modal styles that can be used across all modals
 */
export const getCommonModalStyles = (theme: GrafanaTheme2) => ({
	modalContent: css({
		width: MODAL_WIDTH,
	}),
	prototypeName: css({
		fontWeight: 600,
		color: theme.colors.text.primary,
	}),
});
