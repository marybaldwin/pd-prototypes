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

interface ConvertPrototypeModalProps {
	currentBranch: string;
	hasUncommittedChanges: boolean;
	onDismiss: () => void;
	onSuccess: () => void;
}

export function ConvertPrototypeModal({
	currentBranch,
	hasUncommittedChanges,
	onDismiss,
	onSuccess,
}: ConvertPrototypeModalProps) {
	const styles = useStyles2(getStyles);
	const [name, setName] = useState('');
	const [isNameValid, setIsNameValid] = useState(false);

	const renameMutation = useMutation({
		mutationFn: async (prototypeName: string) => {
			return api.renamePrototype({
				oldName: currentBranch,
				newName: prototypeName,
			});
		},
		onSuccess: () => {
			toast.success('Branch converted to prototype successfully');
			onSuccess();
		},
		onError: (error: Error) => {
			toast.error(`Failed to convert branch: ${error.message}`);
		},
	});

	const handleConvert = () => {
		if (!name || !isNameValid || renameMutation.isPending) {
			return;
		}
		renameMutation.mutate(name);
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === 'Enter' && isNameValid && !renameMutation.isPending) {
			handleConvert();
		}
	};

	return (
		<Modal
			title="Convert to prototype"
			isOpen
			onDismiss={onDismiss}
			className={styles.modalContent}
		>
			<Stack direction="column" gap={2}>
				<Text color="secondary">
					Rename{' '}
					<TruncatedText text={getPrototypeName(currentBranch)} className={styles.prototypeName} />{' '}
					to follow the prototype naming convention.
					{hasUncommittedChanges && ' Your WIP changes will be preserved.'}
				</Text>

				<PrototypeNameField
					value={name}
					onChange={setName}
					onValidationChange={setIsNameValid}
					onKeyDown={handleKeyDown}
					disabled={renameMutation.isPending}
					placeholder="my-prototype"
				/>

				<Stack justifyContent="flex-end">
					<Button variant="secondary" onClick={onDismiss} disabled={renameMutation.isPending}>
						Cancel
					</Button>
					<Button
						variant="primary"
						onClick={handleConvert}
						disabled={!isNameValid || renameMutation.isPending}
						icon={renameMutation.isPending ? 'fa fa-spinner' : 'exchange-alt'}
					>
						{renameMutation.isPending ? 'Converting...' : 'Convert'}
					</Button>
				</Stack>
			</Stack>
		</Modal>
	);
}
