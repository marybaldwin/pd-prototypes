import { useRef } from 'react';
import { toast } from 'sonner';
import * as api from '../../api';

/**
 * Custom hook to poll deployment status and update toasts
 */
export function useDeploymentPolling() {
	const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

	const startPolling = (prNumber: number, prUrl: string, toastId: string | number) => {
		// Clear any existing interval
		if (pollIntervalRef.current) {
			clearInterval(pollIntervalRef.current);
		}

		pollIntervalRef.current = setInterval(async () => {
			try {
				const status = await api.getDeploymentStatus(prNumber);

				if (status.status === 'success' && status.url) {
					// Clear polling
					if (pollIntervalRef.current) {
						clearInterval(pollIntervalRef.current);
						pollIntervalRef.current = null;
					}

					// Update toast with preview link
					toast.success('Preview ready!', {
						id: toastId,
						description: (
							<div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
								<a
									href={prUrl}
									target="_blank"
									rel="noopener noreferrer"
									style={{ color: 'inherit', textDecoration: 'underline' }}
								>
									View pull request #{prNumber}
								</a>
								<a
									href={status.url}
									target="_blank"
									rel="noopener noreferrer"
									style={{ color: 'inherit', textDecoration: 'underline' }}
								>
									Open preview
								</a>
							</div>
						),
						duration: 10000,
					});
				} else if (status.status === 'failure') {
					// Clear polling on failure
					if (pollIntervalRef.current) {
						clearInterval(pollIntervalRef.current);
						pollIntervalRef.current = null;
					}

					// Update toast with failure message
					toast.error('Preview deployment failed', {
						id: toastId,
						description: (
							<a
								href={prUrl}
								target="_blank"
								rel="noopener noreferrer"
								style={{ color: 'inherit', textDecoration: 'underline' }}
							>
								Check PR for details
							</a>
						),
						duration: 10000,
					});
				}
			} catch (_error) {
				// Silently ignore polling errors
			}
		}, 5000); // Poll every 5 seconds
	};

	const stopPolling = () => {
		if (pollIntervalRef.current) {
			clearInterval(pollIntervalRef.current);
			pollIntervalRef.current = null;
		}
	};

	return {
		startPolling,
		stopPolling,
	};
}
