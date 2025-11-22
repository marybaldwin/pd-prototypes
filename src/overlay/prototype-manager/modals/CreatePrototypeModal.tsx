import { Button, Modal, Stack, Text, useStyles2 } from '@grafana/ui';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import * as api from '../../api';
import { TruncatedText } from '../components/TruncatedText';
import { getPrototypeName } from '../utils/prototypeName';
import { getCommonModalStyles } from './modalConstants';
import { PrototypeNameField } from './PrototypeNameField';

const getStyles = getCommonModalStyles;

export enum CreatePrototypeMode {
	FromScratch = 'from-scratch',
	FromHere = 'from-here',
}

interface CreatePrototypeModalProps {
	isOnMainBranch: boolean;
	hasUncommittedChanges: boolean;
	currentBranch: string;
	mode?: CreatePrototypeMode;
	onDismiss: () => void;
	onSuccess: () => void;
}

export function CreatePrototypeModal({
	isOnMainBranch,
	hasUncommittedChanges,
	currentBranch,
	mode = CreatePrototypeMode.FromHere,
	onDismiss,
	onSuccess,
}: CreatePrototypeModalProps) {
	const styles = useStyles2(getStyles);
	const [name, setName] = useState('');
	const [isNameValid, setIsNameValid] = useState(false);

	const createMutation = useMutation({
		mutationFn: async (prototypeName: string) => {
			const fromBranch = mode === CreatePrototypeMode.FromScratch ? 'main' : currentBranch;
			return api.createPrototype({
				name: prototypeName,
				fromBranch,
				saveCurrentWork: hasUncommittedChanges,
			});
		},
		onSuccess: () => {
			toast.success('Prototype created successfully');
			onSuccess();
		},
		onError: (error: Error) => {
			toast.error(`Failed to create prototype: ${error.message}`);
		},
	});

	const handleCreate = () => {
		if (!name || !isNameValid || createMutation.isPending) {
			return;
		}
		createMutation.mutate(name);
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === 'Enter' && isNameValid && !createMutation.isPending) {
			handleCreate();
		}
	};

	const buttonLabel = isOnMainBranch && hasUncommittedChanges ? 'Save as new' : 'Create';

	// Determine button icon (carry through from menu)
	const getButtonIcon = () => {
		if (createMutation.isPending) {
			return 'fa fa-spinner';
		}
		if (mode === CreatePrototypeMode.FromScratch) {
			return 'file-blank';
		}
		if (!isOnMainBranch) {
			return 'code-branch'; // From current prototype
		}
		return undefined; // Default for main branch
	};

	let modalTitle: string;
	if (mode === CreatePrototypeMode.FromScratch) {
		modalTitle = 'Create brand new prototype';
	} else if (isOnMainBranch && hasUncommittedChanges) {
		modalTitle = 'Save as new prototype';
	} else if (isOnMainBranch) {
		modalTitle = 'Create new prototype';
	} else {
		modalTitle = 'Create from current prototype';
	}

	return (
		<Modal title={modalTitle} isOpen onDismiss={onDismiss} className={styles.modalContent}>
			<Stack direction="column" gap={2}>
				{mode === CreatePrototypeMode.FromHere && !isOnMainBranch && (
					<Text color="secondary">
						Create a new prototype from the current state of{' '}
						<TruncatedText
							text={getPrototypeName(currentBranch)}
							className={styles.prototypeName}
						/>
						.{hasUncommittedChanges && ' Your WIP changes will be saved.'}
					</Text>
				)}

				{mode === CreatePrototypeMode.FromHere && isOnMainBranch && !hasUncommittedChanges && (
					<Text color="secondary">Create a new prototype to get started.</Text>
				)}

				{mode === CreatePrototypeMode.FromHere && isOnMainBranch && hasUncommittedChanges && (
					<Text color="secondary">Save your changes as a new prototype.</Text>
				)}

				{mode === CreatePrototypeMode.FromScratch && !hasUncommittedChanges && (
					<Text color="secondary">Create a brand new prototype.</Text>
				)}

				{mode === CreatePrototypeMode.FromScratch && hasUncommittedChanges && (
					<Text color="secondary">
						Create a brand new prototype. Your WIP changes will be saved.
					</Text>
				)}

				<PrototypeNameField
					value={name}
					onChange={setName}
					onValidationChange={setIsNameValid}
					onKeyDown={handleKeyDown}
					disabled={createMutation.isPending}
				/>

				<Stack justifyContent="flex-end">
					<Button variant="secondary" onClick={onDismiss} disabled={createMutation.isPending}>
						Cancel
					</Button>
					<Button
						variant="primary"
						onClick={handleCreate}
						disabled={!isNameValid || createMutation.isPending}
						icon={getButtonIcon()}
					>
						{createMutation.isPending ? 'Creating...' : buttonLabel}
					</Button>
				</Stack>
			</Stack>
		</Modal>
	);
}
