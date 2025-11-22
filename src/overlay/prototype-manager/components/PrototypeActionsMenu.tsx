import { Menu } from '@grafana/ui';
import * as api from '../../api';

interface PrototypeActionsMenuProps {
	prototype: api.PrototypeInfo;
	isPublishing: boolean;
	onPublish?: () => void;
	onRename?: () => void;
	onDelete?: () => void;
	onCreate?: () => void;
	onCreateFromMain?: () => void;
}

export function PrototypeActionsMenu({
	prototype,
	isPublishing,
	onPublish,
	onRename,
	onDelete,
	onCreate,
	onCreateFromMain,
}: PrototypeActionsMenuProps) {
	return (
		<Menu>
			{/* Creation Actions */}
			<Menu.Item
				label="New"
				icon="plus"
				childItems={[
					<Menu.Item
						key="from-scratch"
						label="Brand new"
						icon="file-blank"
						onClick={onCreateFromMain}
					/>,
					<Menu.Item
						key="from-current"
						label="From current"
						icon="code-branch"
						onClick={onCreate}
					/>,
				]}
			/>

			<Menu.Divider />

			{/* Primary Action: Publish */}
			<Menu.Item
				label={isPublishing ? 'Publishing...' : 'Publish'}
				description={isPublishing || prototype.hasChangesToPublish ? undefined : 'No new changes'}
				icon={isPublishing ? 'fa fa-spinner' : 'rocket'}
				onClick={onPublish}
				disabled={!prototype.hasChangesToPublish || isPublishing}
			/>

			{prototype.status === api.PrototypeStatus.Deployed && prototype.prInfo && (
				<>
					<Menu.Divider />

					{/* View Actions */}
					<Menu.Item
						label="View PR"
						icon="github"
						onClick={() => window.open(prototype.prInfo?.url, '_blank', 'noopener,noreferrer')}
					/>
					<Menu.Item
						label="View published"
						icon="globe"
						onClick={() =>
							window.open(prototype.prInfo?.previewUrl, '_blank', 'noopener,noreferrer')
						}
					/>
				</>
			)}

			<Menu.Divider />

			{/* Management Actions */}
			{prototype.status !== api.PrototypeStatus.Deployed && (
				<>
					<Menu.Item label="Rename" icon="edit" onClick={onRename} />
					<Menu.Divider />
				</>
			)}

			{/* Destructive Actions */}
			<Menu.Item label="Delete" icon="trash-alt" onClick={onDelete} destructive />
		</Menu>
	);
}
