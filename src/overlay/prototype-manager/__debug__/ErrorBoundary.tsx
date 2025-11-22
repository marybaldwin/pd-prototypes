/**
 * Error Boundary for Debug Panel
 * Catches React errors and displays a user-friendly fallback UI
 */

import { css } from '@emotion/css';
import type { GrafanaTheme2 } from '@grafana/data';
import { Alert, Button, Stack, Text, useStyles2 } from '@grafana/ui';
import React from 'react';

const getStyles = (theme: GrafanaTheme2) => ({
	container: css({
		padding: theme.spacing(2),
	}),
	errorDetails: css({
		marginTop: theme.spacing(2),
		padding: theme.spacing(2),
		backgroundColor: theme.colors.background.secondary,
		border: `1px solid ${theme.colors.border.weak}`,
		borderRadius: theme.shape.radius.default,
		fontFamily: theme.typography.fontFamilyMonospace,
		fontSize: theme.typography.bodySmall.fontSize,
		color: theme.colors.text.secondary,
		overflowX: 'auto',
		whiteSpace: 'pre-wrap',
		wordBreak: 'break-word',
	}),
});

interface ErrorBoundaryProps {
	children: React.ReactNode;
	fallbackTitle?: string;
	fallbackMessage?: string;
}

interface ErrorBoundaryState {
	hasError: boolean;
	error: Error | null;
	errorInfo: React.ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
	constructor(props: ErrorBoundaryProps) {
		super(props);
		this.state = {
			hasError: false,
			error: null,
			errorInfo: null,
		};
	}

	static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
		// Update state so the next render will show the fallback UI
		return { hasError: true, error };
	}

	componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
		// Log the error to console for debugging
		console.error('ErrorBoundary caught an error:', error, errorInfo);

		// Update state with error details
		this.setState({
			error,
			errorInfo,
		});
	}

	handleReset = () => {
		this.setState({
			hasError: false,
			error: null,
			errorInfo: null,
		});
	};

	render() {
		if (this.state.hasError) {
			return (
				<ErrorFallback
					error={this.state.error}
					errorInfo={this.state.errorInfo}
					onReset={this.handleReset}
					title={this.props.fallbackTitle}
					message={this.props.fallbackMessage}
				/>
			);
		}

		return this.props.children;
	}
}

interface ErrorFallbackProps {
	error: Error | null;
	errorInfo: React.ErrorInfo | null;
	onReset: () => void;
	title?: string;
	message?: string;
}

function ErrorFallback({ error, errorInfo, onReset, title, message }: ErrorFallbackProps) {
	const styles = useStyles2(getStyles);
	const [showDetails, setShowDetails] = React.useState(false);

	const defaultTitle = title || 'Something went wrong';
	const defaultMessage =
		message ||
		'An error occurred while rendering this component. Try resetting, or refresh the page if the problem persists.';

	return (
		<div className={styles.container}>
			<Stack direction="column" gap={2}>
				<Alert title={defaultTitle} severity="error">
					{defaultMessage}
				</Alert>

				<Stack direction="row" gap={1}>
					<Button variant="secondary" size="sm" onClick={onReset} aria-label="Reset component">
						Reset
					</Button>
					<Button
						variant="secondary"
						size="sm"
						fill="outline"
						onClick={() => setShowDetails(!showDetails)}
						aria-label={showDetails ? 'Hide error details' : 'Show error details'}
					>
						{showDetails ? 'Hide Details' : 'Show Details'}
					</Button>
				</Stack>

				{showDetails && (
					<div>
						<Text variant="h6" color="primary">
							Error Details
						</Text>
						<div className={styles.errorDetails}>
							<strong>Error:</strong> {error?.message || 'Unknown error'}
							{'\n\n'}
							<strong>Stack:</strong>
							{'\n'}
							{error?.stack || 'No stack trace available'}
							{errorInfo?.componentStack && (
								<>
									{'\n\n'}
									<strong>Component Stack:</strong>
									{'\n'}
									{errorInfo.componentStack}
								</>
							)}
						</div>
					</div>
				)}
			</Stack>
		</div>
	);
}
