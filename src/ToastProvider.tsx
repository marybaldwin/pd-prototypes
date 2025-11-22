import { css } from '@emotion/css';
import { useTheme2 } from '@grafana/ui';
import { Toaster } from 'sonner';

/**
 * Toast notification provider integrated with Grafana's theme system.
 * Uses Sonner for beautiful, accessible toast notifications.
 */
export function ToastProvider() {
	const theme = useTheme2();

	const containerClass = css({
		// Offset toasts to align with drawer width
		'&[data-sonner-toaster]': {
			right: `${theme.spacing(1.8)} !important`,
			bottom: `${theme.spacing(7)} !important`,
		},
	});

	return (
		<Toaster
			theme={theme.isDark ? 'dark' : 'light'}
			position="bottom-right"
			duration={4000}
			closeButton
			className={containerClass}
			toastOptions={{
				actionButtonStyle: {
					borderRadius: 2,
				},
				style: {
					background: theme.colors.background.canvas,
					color: theme.colors.text.primary,
					border: `1px solid ${theme.colors.border.weak}`,
					fontFamily: theme.typography.fontFamily,
					fontSize: theme.typography.body.fontSize,
				},
			}}
		/>
	);
}
