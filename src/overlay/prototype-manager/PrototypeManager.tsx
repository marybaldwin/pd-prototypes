import { Alert, Stack } from '@grafana/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import * as api from '../api';
import { useDebugContextOptional } from './__debug__';
import { useDeploymentPolling } from './hooks/useDeploymentPolling';
import { usePrototypeToasts } from './hooks/usePrototypeToasts';
import { ConvertPrototypeModal } from './modals/ConvertPrototypeModal';
import { CreatePrototypeModal, CreatePrototypeMode } from './modals/CreatePrototypeModal';
import { DeletePrototypeDialog } from './modals/DeletePrototypeDialog';
import { PublishPrototypeModal } from './modals/PublishPrototypeModal';
import { RenamePrototypeModal } from './modals/RenamePrototypeModal';
import { PrototypeSelector } from './PrototypeSelector';

export enum ModalType {
	Create = 'create',
	Rename = 'rename',
	Convert = 'convert',
	Delete = 'delete',
	Publish = 'publish',
}

interface PrototypeManagerProps {
	onPublished?: (result: api.PublishResult) => void;
}

export function PrototypeManager({ onPublished }: PrototypeManagerProps) {
	const queryClient = useQueryClient();
	const debugContext = useDebugContextOptional();

	const [showingModal, setShowingModal] = useState<ModalType | null>(null);
	const [selectedPrototype, setSelectedPrototype] = useState<api.PrototypeInfo | null>(null);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [createMode, setCreateMode] = useState<CreatePrototypeMode>(CreatePrototypeMode.FromHere);
	const [isPublishing, setIsPublishing] = useState(false);
	const [_isDeleting, setIsDeleting] = useState(false);

	// Custom hooks for toast and polling management
	const toasts = usePrototypeToasts();
	const { startPolling, stopPolling } = useDeploymentPolling();

	// Sync debug context with API layer
	useEffect(() => {
		if (debugContext) {
			api.setDebugContext({
				enabled: debugContext.enabled,
				prototypeListData: debugContext.prototypeListData,
				componentState: debugContext.componentState,
				errorMessage: debugContext.errorMessage,
			});
		}
	}, [
		debugContext?.enabled,
		debugContext?.prototypeListData,
		debugContext?.componentState,
		debugContext?.errorMessage,
		debugContext,
	]);

	// Check GitHub setup status
	const { data: setupStatus } = useQuery({
		queryKey: ['setup-status'],
		queryFn: api.getSetupStatus,
		retry: false,
	});

	// List all prototypes
	const {
		data: prototypeList,
		isLoading: isLoadingPrototypes,
		error: prototypeError,
		refetch: refetchPrototypes,
	} = useQuery({
		queryKey: ['prototypes'],
		queryFn: api.listPrototypes,
		enabled: !!setupStatus?.configured,
		refetchInterval: 5000, // Refresh every 5 seconds
	});

	// Switch prototype mutation
	const switchMutation = useMutation({
		mutationFn: api.switchPrototype,
		onSuccess: (data) => {
			// Show toast if auto-saved
			if (data.autoSaved) {
				toast.success('Changes auto-saved');
			}

			// Invalidate queries to refetch prototype list
			// Vite HMR will automatically detect file changes and update the page
			queryClient.invalidateQueries({ queryKey: ['prototypes'] });
		},
		onError: (error: Error) => {
			toast.error(error.message);
			setErrorMessage(error.message);
		},
	});

	// Auto-save mutation (for manual save)
	const autoSaveMutation = useMutation({
		mutationFn: api.autoSave,
		onSuccess: (data) => {
			if (data.wasAmended || data.commitHash) {
				toast.success('Changes saved');
			}
			queryClient.invalidateQueries({ queryKey: ['prototypes'] });
		},
		onError: (error: Error) => {
			toast.error(`Failed to save: ${error.message}`);
			setErrorMessage(error.message);
		},
	});

	// Keyboard shortcut for manual save (Cmd/Ctrl+S)
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && e.key === 's') {
				e.preventDefault();
				autoSaveMutation.mutate();
			}
		};

		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [autoSaveMutation]);

	// Update page title when current prototype changes
	useEffect(() => {
		if (!prototypeList) return;

		const currentPrototype = prototypeList.prototypes.find((p) => p.isCurrent);
		if (currentPrototype) {
			document.title = `${currentPrototype.name} | ${currentPrototype.username}`;
		} else if (prototypeList.isOnMainBranch) {
			document.title = 'main';
		} else {
			// On non-prototype branch, show branch name
			document.title = prototypeList.currentBranch;
		}
	}, [prototypeList]);

	const handleSelect = async (option: api.ComboboxOption<string>) => {
		if (!option.value) return;

		// Check if the value matches an existing prototype name
		const matchingPrototype = prototypeList?.prototypes.find((p) => p.name === option.value);

		if (matchingPrototype) {
			// Switch to existing prototype by branch name
			switchMutation.mutate({ targetBranch: matchingPrototype.branchName });
		}
	};

	const handleCreateSuccess = () => {
		setShowingModal(null);
		queryClient.invalidateQueries({ queryKey: ['prototypes'] });
	};

	const handleRename = () => {
		const current = prototypeList?.prototypes.find((p) => p.isCurrent);
		if (current) {
			setSelectedPrototype(current);
			setShowingModal(ModalType.Rename);
		}
	};

	const handleConvertToPrototype = () => {
		// For non-prototype branches, show convert modal
		setSelectedPrototype(null); // No existing prototype
		setShowingModal(ModalType.Convert);
	};

	const handleRenameSuccess = () => {
		setShowingModal(null);
		setSelectedPrototype(null);
		queryClient.invalidateQueries({ queryKey: ['prototypes'] });
	};

	const handleDelete = () => {
		const current = prototypeList?.prototypes.find((p) => p.isCurrent);
		if (current) {
			setSelectedPrototype(current);
			setShowingModal(ModalType.Delete);
		}
	};

	const handleDeleteConfirm = async (prototype: api.PrototypeInfo) => {
		setShowingModal(null);
		setSelectedPrototype(null);
		setIsDeleting(true);

		toasts.showDeletingToast();

		try {
			await api.deletePrototype(prototype.name);
			const isPublished = prototype.status === api.PrototypeStatus.Deployed;
			toasts.showDeleteSuccessToast(isPublished);
			queryClient.invalidateQueries({ queryKey: ['prototypes'] });
		} catch (error) {
			toasts.showDeleteErrorToast(error, () => handleDeleteConfirm(prototype));
		} finally {
			setIsDeleting(false);
		}
	};

	const handlePublish = () => {
		const current = prototypeList?.prototypes.find((p) => p.isCurrent);
		if (current) {
			setSelectedPrototype(current);
			setShowingModal(ModalType.Publish);
		}
	};

	const handlePublishConfirm = async (prototype: api.PrototypeInfo) => {
		setShowingModal(null);
		setSelectedPrototype(null);
		setIsPublishing(true);

		const isUpdate = prototype.status === api.PrototypeStatus.Deployed;
		toasts.showPublishingToast();

		try {
			const result = await api.publishPrototype(prototype.name, isUpdate);
			const successToastId = toasts.showPublishSuccessToast(result);

			// Start polling for deployment status
			startPolling(result.prNumber, result.prUrl, successToastId);

			queryClient.invalidateQueries({ queryKey: ['prototypes'] });

			if (onPublished) {
				onPublished(result);
			}
		} catch (error) {
			toasts.showPublishErrorToast(error, () => handlePublishConfirm(prototype));
		} finally {
			setIsPublishing(false);
		}
	};

	// Handle prototype loading errors with persistent toast
	useEffect(() => {
		toasts.showErrorToast(refetchPrototypes, prototypeError);
	}, [prototypeError, refetchPrototypes, toasts]);

	// Cleanup: dismiss toasts and clear polling when component unmounts
	useEffect(() => {
		return () => {
			toasts.dismissAll();
			stopPolling();
		};
	}, [toasts, stopPolling]);

	if (!setupStatus?.configured) {
		return null;
	}

	return (
		<Stack direction="column" gap={2}>
			{errorMessage && (
				<Alert
					title="Error"
					severity="error"
					onRemove={() => setErrorMessage(null)}
					role="alert"
					aria-live="assertive"
				>
					{errorMessage}
				</Alert>
			)}

			<PrototypeSelector
				prototypes={prototypeList?.prototypes || []}
				currentBranch={prototypeList?.currentBranch || ''}
				isOnMainBranch={prototypeList?.isOnMainBranch || false}
				hasUncommittedChanges={prototypeList?.hasUncommittedChanges || false}
				onSelect={handleSelect}
				onCreate={() => {
					setCreateMode(CreatePrototypeMode.FromHere);
					setShowingModal(ModalType.Create);
				}}
				onCreateFromMain={() => {
					setCreateMode(CreatePrototypeMode.FromScratch);
					setShowingModal(ModalType.Create);
				}}
				onConvertToPrototype={handleConvertToPrototype}
				onPublish={handlePublish}
				onRename={handleRename}
				onDelete={handleDelete}
				isLoading={isLoadingPrototypes || switchMutation.isPending}
				isPublishing={isPublishing}
			/>

			{/* Modals */}
			{showingModal === ModalType.Create && (
				<CreatePrototypeModal
					isOnMainBranch={prototypeList?.isOnMainBranch || false}
					hasUncommittedChanges={prototypeList?.hasUncommittedChanges || false}
					currentBranch={prototypeList?.currentBranch || 'main'}
					mode={createMode}
					onDismiss={() => setShowingModal(null)}
					onSuccess={handleCreateSuccess}
				/>
			)}

			{showingModal === ModalType.Rename && selectedPrototype && (
				<RenamePrototypeModal
					prototype={selectedPrototype}
					onDismiss={() => {
						setShowingModal(null);
						setSelectedPrototype(null);
					}}
					onSuccess={handleRenameSuccess}
				/>
			)}

			{showingModal === ModalType.Convert && (
				<ConvertPrototypeModal
					currentBranch={prototypeList?.currentBranch || ''}
					hasUncommittedChanges={prototypeList?.hasUncommittedChanges || false}
					onDismiss={() => setShowingModal(null)}
					onSuccess={handleRenameSuccess}
				/>
			)}

			{showingModal === ModalType.Delete && selectedPrototype && (
				<DeletePrototypeDialog
					prototype={selectedPrototype}
					onDismiss={() => {
						setShowingModal(null);
						setSelectedPrototype(null);
					}}
					onConfirm={() => handleDeleteConfirm(selectedPrototype)}
				/>
			)}

			{showingModal === ModalType.Publish && selectedPrototype && (
				<PublishPrototypeModal
					prototype={selectedPrototype}
					onDismiss={() => {
						setShowingModal(null);
						setSelectedPrototype(null);
					}}
					onConfirm={() => handlePublishConfirm(selectedPrototype)}
				/>
			)}
		</Stack>
	);
}
