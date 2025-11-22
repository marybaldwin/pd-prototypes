import { Alert, Button, Modal, Stack, useStyles2 } from '@grafana/ui';
import * as api from '../../api';
import { TruncatedText } from '../components/TruncatedText';
import { getCommonModalStyles } from './modalConstants';

const getStyles = getCommonModalStyles;

interface DeletePrototypeDialogProps {
	prototype: api.PrototypeInfo;
	onDismiss: () => void;
	onConfirm: () => void;
}

export function DeletePrototypeDialog({
	prototype,
	onDismiss,
	onConfirm,
}: DeletePrototypeDialogProps) {
	const styles = useStyles2(getStyles);

	const isDeployed = prototype.status === api.PrototypeStatus.Deployed;

	return (
		<Modal title="Delete prototype" isOpen onDismiss={onDismiss} className={styles.modalContent}>
			<Stack direction="column" gap={2}>
				<Alert title="" severity="warning">
					<Stack direction="column" gap={1}>
						<div>
							This will delete{' '}
							<TruncatedText text={prototype.name} className={styles.prototypeName} />
							{isDeployed && ' and remove your published preview'}.
						</div>
						<div>This action cannot be undone.</div>
					</Stack>
				</Alert>

				<Stack justifyContent="flex-end">
					<Button variant="secondary" onClick={onDismiss}>
						Cancel
					</Button>
					<Button variant="destructive" onClick={onConfirm} icon="trash-alt">
						Delete
					</Button>
				</Stack>
			</Stack>
		</Modal>
	);
}
