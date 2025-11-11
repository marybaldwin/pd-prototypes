import { useState } from 'react';
import { Card, Stack, LinkButton, Text, Spinner, Alert, Button } from '@grafana/ui';
import { useQuery } from '@tanstack/react-query';
import { SetupWizard } from './SetupWizard';
import { ShareForm } from './ShareForm';
import * as api from './api';

export function PrototypeOverlay() {
  const [sharedResult, setSharedResult] = useState<api.ShareResult | null>(null);

  // Poll deployment status if we have a shared result
  const { data: deploymentStatus } = useQuery({
    queryKey: ['deployment-status', sharedResult?.prNumber],
    queryFn: () => api.getDeploymentStatus(sharedResult!.prNumber),
    enabled: !!sharedResult,
    refetchInterval: (query) => {
      // Stop polling when deployment is successful or failed
      const data = query.state.data;
      if (data?.status === 'success' || data?.status === 'failure') {
        return false;
      }
      return 5000; // Poll every 5 seconds
    }
  });

  const handleShared = (result: api.ShareResult) => {
    setSharedResult(result);
  };

  const handleCreateAnother = () => {
    setSharedResult(null);
  };

  return (
    <div style={{ position: 'fixed', bottom: 16, right: 16, zIndex: 9999, maxWidth: 400 }}>
      <Card>
        <Card.Heading>🎨 Prototype Tool</Card.Heading>
        <Card.Description>
          <Stack direction="column" gap={2}>
            {!sharedResult ? (
              <>
                <SetupWizard />
                <ShareForm onShared={handleShared} />
              </>
            ) : (
              <Stack direction="column" gap={2}>
                <Alert 
                  title={sharedResult.isUpdate ? "Prototype updated!" : "Prototype shared!"} 
                  severity="success"
                >
                  {sharedResult.isUpdate 
                    ? `Your prototype has been updated. The PR will be rebuilt.`
                    : `Your prototype has been created and a PR has been opened.`
                  }
                </Alert>

                <Stack direction="column" gap={1}>
                  <Text>
                    <strong>Branch:</strong> {sharedResult.branchName}
                  </Text>
                  
                  <LinkButton 
                    href={sharedResult.prUrl} 
                    target="_blank"
                    variant="secondary"
                    size="sm"
                    fill="outline"
                  >
                    View pull request #{sharedResult.prNumber}
                  </LinkButton>

                  {deploymentStatus && (
                    <div style={{ marginTop: 8 }}>
                      <Stack direction="column" gap={1}>
                      {deploymentStatus.status === 'pending' && (
                        <Stack gap={1} alignItems="center">
                          <Spinner size="sm" />
                          <Text color="secondary">Waiting for deployment to start...</Text>
                        </Stack>
                      )}
                      
                      {deploymentStatus.status === 'building' && (
                        <Stack gap={1} alignItems="center">
                          <Spinner size="sm" />
                          <Text color="secondary">Building and deploying...</Text>
                        </Stack>
                      )}
                      
                      {deploymentStatus.status === 'success' && deploymentStatus.url && (
                        <>
                          <Alert title="Deployment Complete!" severity="success">
                            Your prototype is live!
                          </Alert>
                          <LinkButton 
                            href={deploymentStatus.url} 
                            target="_blank"
                            variant="primary"
                            size="sm"
                          >
                            Open preview
                          </LinkButton>
                        </>
                      )}
                      
                      {deploymentStatus.status === 'failure' && (
                        <Alert title="Deployment Failed" severity="error">
                          Check the PR for details or try sharing again.
                        </Alert>
                      )}
                      </Stack>
                    </div>
                  )}
                </Stack>

                <Button 
                  variant="secondary" 
                  size="sm"
                  onClick={handleCreateAnother}
                  style={{ marginTop: 8 }}
                >
                  Share another prototype
                </Button>
              </Stack>
            )}
          </Stack>
        </Card.Description>
      </Card>
    </div>
  );
}
