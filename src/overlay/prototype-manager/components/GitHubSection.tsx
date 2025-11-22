import { Stack, Text } from '@grafana/ui';
import type * as api from '../../api';
import { SetupWizard } from '../../setup/SetupWizard';

interface GitHubSectionProps {
	setupStatus: api.SetupStatus | undefined;
}

export function GitHubSection({ setupStatus }: GitHubSectionProps) {
	return (
		<Stack direction="column" gap={1.5}>
			{setupStatus?.configured ? (
				<Text variant="bodySmall" color="secondary">
					{setupStatus.username ? `@${setupStatus.username}` : 'Connected'}
				</Text>
			) : (
				<SetupWizard />
			)}
		</Stack>
	);
}
