import { css } from '@emotion/css';
import type { GrafanaTheme2 } from '@grafana/data';
import { Alert, Button, Modal, Stack, Text, useStyles2 } from '@grafana/ui';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import * as api from '../../api';
import { TruncatedText } from '../components/TruncatedText';
import { getCommonModalStyles } from './modalConstants';
import { PrototypeNameField } from './PrototypeNameField';

const getStyles = (theme: GrafanaTheme2) => ({
	...getCommonModalStyles(theme),
	currentName: css({
		fontWeight: 500,
		color: theme.colors.text.primary,
		whiteSpace: 'nowrap',
	}),
});

interface RenamePrototypeModalProps {
	prototype: api.PrototypeInfo;
	onDismiss: () => void;
	onSuccess: () => void;
}

export function RenamePrototypeModal({
	prototype,
	onDismiss,
	onSuccess,
}: RenamePrototypeModalProps) {
	const styles = useStyles2(getStyles);
	const [newName, setNewName] = useState('');
	const [isNameValid, setIsNameValid] = useState(false);
	const [showDeployedWarning, setShowDeployedWarning] = useState(false);

	const isDeployed = prototype.status === api.PrototypeStatus.Deployed;

	const renameMutation = useMutation({
		mutationFn: async () => {
			return api.renamePrototype({
				oldName: prototype.name,
				newName,
			});
		},
		onSuccess: (data) => {
			if (data.warning && isDeployed) {
				setShowDeployedWarning(true);
			} else {
				toast.success('Prototype renamed successfully');
				onSuccess();
			}
		},
		onError: (error: Error) => {
			toast.error(`Failed to rename prototype: ${error.message}`);
		},
	});

	const handleRename = () => {
		if (!newName || !isNameValid || renameMutation.isPending) {
			return;
		}
		renameMutation.mutate();
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === 'Enter' && isNameValid && !renameMutation.isPending) {
			handleRename();
		}
	};

	if (showDeployedWarning) {
		return (
			<Modal title="Rename successful" isOpen onDismiss={onSuccess} className={styles.modalContent}>
				<Stack direction="column" gap={2}>
					<Alert title="Deployed prototype renamed" severity="info">
						Your current work has moved to the new branch{' '}
						<TruncatedText text={newName} className={styles.prototypeName} />. The old branch and PR
						remain active with the old name.
						<br />
						<br />
						You may want to delete the old branch if it's no longer needed.
					</Alert>

					<Stack justifyContent="flex-end">
						<Button variant="primary" onClick={onSuccess}>
							OK
						</Button>
					</Stack>
				</Stack>
			</Modal>
		);
	}

	return (
		<Modal title="Rename prototype" isOpen onDismiss={onDismiss} className={styles.modalContent}>
			<Stack direction="column" gap={2}>
				{isDeployed && (
					<Alert title="" severity="warning">
						This prototype is published. Your published preview will stay live with the old name,
						and your local work will move to the new name.
					</Alert>
				)}

				<Text color="secondary">
					Rename local <TruncatedText text={prototype.name} className={styles.currentName} /> as:
				</Text>

				<PrototypeNameField
					value={newName}
					onChange={setNewName}
					onValidationChange={setIsNameValid}
					onKeyDown={handleKeyDown}
					disabled={renameMutation.isPending}
					placeholder="new-prototype-name"
					excludeName={prototype.name}
					label="New name"
				/>

				<Stack justifyContent="flex-end">
					<Button variant="secondary" onClick={onDismiss} disabled={renameMutation.isPending}>
						Cancel
					</Button>
					<Button
						variant="primary"
						onClick={handleRename}
						disabled={!isNameValid || renameMutation.isPending}
						icon={renameMutation.isPending ? 'fa fa-spinner' : 'edit'}
					>
						{renameMutation.isPending ? 'Renaming...' : 'Rename'}
					</Button>
				</Stack>
			</Stack>
		</Modal>
	);
}
