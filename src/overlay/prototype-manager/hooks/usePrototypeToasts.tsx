import { useRef } from 'react';
import { toast } from 'sonner';
import type * as api from '../../api';

/**
 * Custom hook to manage toast notifications for prototype operations
 */
export function usePrototypeToasts() {
	const errorToastId = useRef<string | number | null>(null);
	const publishToastId = useRef<string | number | null>(null);
	const deleteToastId = useRef<string | number | null>(null);

	const dismissToast = (toastRef: React.MutableRefObject<string | number | null>) => {
		if (toastRef.current) {
			toast.dismiss(toastRef.current);
			toastRef.current = null;
		}
	};

	const showPublishingToast = () => {
		dismissToast(publishToastId);
		publishToastId.current = toast.loading('Publishing...', { duration: Infinity });
	};

	const showPublishSuccessToast = (result: api.PublishResult) => {
		dismissToast(publishToastId);
		return toast.success('Preview deploying...', {
			description: (
				<a
					href={result.prUrl}
					target="_blank"
					rel="noopener noreferrer"
					style={{ color: 'inherit', textDecoration: 'underline' }}
				>
					View pull request #{result.prNumber}
				</a>
			),
			duration: Infinity,
		});
	};

	const showPublishErrorToast = (error: unknown, onRetry: () => void) => {
		dismissToast(publishToastId);
		const errorMsg = error instanceof Error ? error.message : 'Failed to publish';
		publishToastId.current = toast.error('Publish failed', {
			description: errorMsg,
			duration: Infinity,
			action: {
				label: 'Retry',
				onClick: () => {
					dismissToast(publishToastId);
					onRetry();
				},
			},
		});
	};

	const showDeletingToast = () => {
		dismissToast(deleteToastId);
		deleteToastId.current = toast.loading('Deleting prototype...', { duration: Infinity });
	};

	const showDeleteSuccessToast = (isPublished: boolean) => {
		dismissToast(deleteToastId);
		toast.success('Prototype deleted!', {
			description: isPublished ? 'GitHub Pages cleanup in progress...' : undefined,
			duration: 5000,
		});
	};

	const showDeleteErrorToast = (error: unknown, onRetry: () => void) => {
		dismissToast(deleteToastId);
		const errorMsg = error instanceof Error ? error.message : 'Failed to delete';
		deleteToastId.current = toast.error('Delete failed', {
			description: errorMsg,
			duration: Infinity,
			action: {
				label: 'Retry',
				onClick: () => {
					dismissToast(deleteToastId);
					onRetry();
				},
			},
		});
	};

	const showErrorToast = (onRetry: () => Promise<{ error?: unknown }>, prototypeError: unknown) => {
		if (prototypeError && !errorToastId.current) {
			const errorMsg =
				prototypeError instanceof Error ? prototypeError.message : 'An error occurred';
			const showDescription = errorMsg !== 'Failed to load prototypes';

			errorToastId.current = toast.error('Failed to load prototypes', {
				description: showDescription ? errorMsg : undefined,
				duration: Infinity,
				action: {
					label: 'Retry',
					onClick: async () => {
						dismissToast(errorToastId);
						const result = await onRetry();
						if (!result.error) {
							toast.success('Prototypes loaded');
						}
					},
				},
				onDismiss: () => {
					errorToastId.current = null;
				},
				onAutoClose: () => {
					errorToastId.current = null;
				},
			});
		} else if (!prototypeError && errorToastId.current) {
			dismissToast(errorToastId);
		}
	};

	const dismissAll = () => {
		dismissToast(errorToastId);
		dismissToast(publishToastId);
		dismissToast(deleteToastId);
	};

	return {
		showPublishingToast,
		showPublishSuccessToast,
		showPublishErrorToast,
		showDeletingToast,
		showDeleteSuccessToast,
		showDeleteErrorToast,
		showErrorToast,
		dismissAll,
	};
}
