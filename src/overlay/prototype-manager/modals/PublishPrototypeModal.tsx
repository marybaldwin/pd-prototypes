import { Button, Modal, Stack, Text, useStyles2 } from '@grafana/ui';
import * as api from '../../api';
import { TruncatedText } from '../components/TruncatedText';
import { getPrototypeName } from '../utils/prototypeName';
import { getCommonModalStyles } from './modalConstants';

interface PublishPrototypeModalProps {
	prototype: api.PrototypeInfo;
	onDismiss: () => void;
	onConfirm: () => void;
}

export function PublishPrototypeModal({
	prototype,
	onDismiss,
	onConfirm,
}: PublishPrototypeModalProps) {
	const styles = useStyles2(getCommonModalStyles);
	const isUpdate = prototype.status === api.PrototypeStatus.Deployed;
	const prototypeName = getPrototypeName(prototype.branchName);

	return (
		<Modal
			title={isUpdate ? 'Update prototype' : 'Publish prototype'}
			isOpen
			onDismiss={onDismiss}
			className={styles.modalContent}
		>
			<Stack direction="column" gap={2}>
				<Text color="secondary">
					{isUpdate ? (
						<>
							Update <TruncatedText text={prototypeName} className={styles.prototypeName} /> with
							your latest changes. Your preview will be refreshed automatically.
						</>
					) : (
						<>
							Publish <TruncatedText text={prototypeName} className={styles.prototypeName} /> to
							deploy a preview and share it with others.
						</>
					)}
				</Text>

				<Stack justifyContent="flex-end">
					<Button variant="secondary" onClick={onDismiss}>
						Cancel
					</Button>
					<Button variant="primary" icon="rocket" onClick={onConfirm}>
						{isUpdate ? 'Update' : 'Publish'}
					</Button>
				</Stack>
			</Stack>
		</Modal>
	);
}
