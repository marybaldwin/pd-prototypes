import { Input, Stack } from '@grafana/ui';
import type * as api from '../../api';
import { PrototypeManager } from '../PrototypeManager';

interface PrototypeSectionProps {
	isDev: boolean;
	setupStatus: api.SetupStatus | undefined;
	prototypeMetadata: { name: string } | null;
	onPublished?: (result: api.PublishResult) => void;
}

export function PrototypeSection({
	isDev,
	setupStatus,
	prototypeMetadata,
	onPublished,
}: PrototypeSectionProps) {
	return (
		<Stack direction="column" gap={1.5}>
			{isDev && setupStatus?.configured ? (
				<PrototypeManager onPublished={onPublished} />
			) : (
				<Input
					value={prototypeMetadata?.name || 'Loading...'}
					readOnly
					disabled
					width={35}
					aria-label="Current prototype"
				/>
			)}
		</Stack>
	);
}
