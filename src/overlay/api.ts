// Frontend API client for overlay
const API_BASE = 'http://localhost:3200';

// Re-export ComboboxOption for convenience
export type { ComboboxOption } from '@grafana/ui';

export interface SetupStatus {
  configured: boolean;
  username?: string;
}

export interface ValidationResult {
  valid: boolean;
  username?: string;
  error?: string;
}

export interface User {
  username: string;
  name: string;
}

export interface ValidatePrototypeResult {
  valid: boolean;
  exists: boolean;
  error?: string;
}

export interface ShareResult {
  success: boolean;
  prUrl: string;
  prNumber: number;
  branchName: string;
  previewUrl: string;
  isUpdate: boolean;
}

export interface DeploymentStatus {
  status: 'pending' | 'building' | 'success' | 'failure';
  url?: string;
}

export interface MCPTool {
  name: string;
  description?: string;
  parameters: string[];
}

export interface MCPServer {
  name: string;
  connection: string;
  connected: boolean;
  status: string;
  scope: 'project' | 'global';
  agents: Array<'claude' | 'cursor'>;
  tools: MCPTool[];
  healthy: boolean; // true = actively connected, false = registered but connection failing
}

export interface MCPStatusResponse {
  servers: MCPServer[];
}

// Setup endpoints
export async function getSetupStatus(): Promise<SetupStatus> {
  const res = await fetch(`${API_BASE}/setup/status`);
  if (!res.ok) throw new Error('Failed to get setup status');
  return res.json();
}

export async function validateToken(token: string): Promise<ValidationResult> {
  const res = await fetch(`${API_BASE}/setup/validate-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token })
  });
  if (!res.ok) throw new Error('Failed to validate token');
  return res.json();
}

export async function saveToken(token: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/setup/save-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token })
  });
  if (!res.ok) throw new Error('Failed to save token');
  return res.json();
}

// User endpoint
export async function getUser(): Promise<User> {
  const res = await fetch(`${API_BASE}/api/user`);
  if (!res.ok) throw new Error('Failed to get user');
  return res.json();
}

// Prototype validation
export async function validatePrototype(name: string): Promise<ValidatePrototypeResult> {
  const url = new URL(`${API_BASE}/api/validate-prototype`);
  url.searchParams.set('name', name);
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('Failed to validate prototype');
  return res.json();
}

// Share prototype
export async function sharePrototype(name: string, isUpdate?: boolean): Promise<ShareResult> {
  const res = await fetch(`${API_BASE}/api/share`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, isUpdate })
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to share prototype');
  }
  return res.json();
}

// Check deployment status (poll this after sharing)
export async function getDeploymentStatus(prNumber: number): Promise<DeploymentStatus> {
  const res = await fetch(`${API_BASE}/api/deployment-status/${prNumber}`);
  if (!res.ok) throw new Error('Failed to get deployment status');
  return res.json();
}

// Get MCP server connection status
export async function getMCPStatus(): Promise<MCPStatusResponse> {
  const res = await fetch(`${API_BASE}/api/mcp-status`);
  if (!res.ok) throw new Error('Failed to get MCP status');
  return res.json();
}

// Prototype Manager APIs

/**
 * Prototype deployment status
 * - Local: 📍 Never shared, no PR exists
 * - Deployed: 🚀 PR exists, live on GitHub Pages
 * - OutOfSync: ⚠️ Local & remote diverged (future enhancement)
 */
export enum PrototypeStatus {
  Local = 'local',
  Deployed = 'deployed',
  OutOfSync = 'out-of-sync' // Not yet implemented in backend
}

export enum PRStatus {
  Open = 'open',
  Closed = 'closed'
}

export interface PrototypeInfo {
  name: string;
  branchName: string;
  username: string;
  status: PrototypeStatus;
  hasWipCommit: boolean;
  isCurrent: boolean;
  lastModified: string;
  createdAt: string;
  prInfo?: {
    number: number;
    url: string;
    previewUrl: string;
    status: PRStatus;
  };
}

export interface PrototypeListResponse {
  prototypes: PrototypeInfo[];
  currentBranch: string;
  isOnMainBranch: boolean;
  hasUncommittedChanges: boolean;
}

export interface CreatePrototypeRequest {
  name: string;
  fromBranch?: string;
  saveCurrentWork?: boolean;
}

export interface CreatePrototypeResponse {
  success: boolean;
  branchName: string;
  hasWipCommit: boolean;
}

export interface SwitchPrototypeRequest {
  targetBranch: string;
}

export interface SwitchPrototypeResponse {
  success: boolean;
  hasWipCommit: boolean;
  autoSaved: boolean;
}

export interface RenamePrototypeRequest {
  oldName: string;
  newName: string;
}

export interface RenamePrototypeResponse {
  success: boolean;
  newBranchName: string;
  isDeployed: boolean;
  warning?: string;
}

export interface DeletePrototypeResponse {
  success: boolean;
  closedPR?: number;
  switchedToBranch: string;
}

export interface AutoSaveResponse {
  success: boolean;
  commitHash: string | null;
  wasAmended: boolean;
}

export interface ConvertWipRequest {
  message: string;
}

export interface ConvertWipResponse {
  success: boolean;
  commitHash: string;
}

// List all prototypes
export async function listPrototypes(): Promise<PrototypeListResponse> {
  const res = await fetch(`${API_BASE}/api/prototypes`);
  if (!res.ok) throw new Error('Failed to list prototypes');
  return res.json();
}

// Create new prototype
export async function createPrototype(data: CreatePrototypeRequest): Promise<CreatePrototypeResponse> {
  const res = await fetch(`${API_BASE}/api/prototype/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to create prototype');
  }
  return res.json();
}

// Switch to prototype
export async function switchPrototype(data: SwitchPrototypeRequest): Promise<SwitchPrototypeResponse> {
  // Add timeout since server will restart after checkout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  
  try {
    const res = await fetch(`${API_BASE}/api/prototype/switch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to switch prototype');
    }
    return res.json();
  } catch (error) {
    clearTimeout(timeoutId);
    // If request times out or fails, assume switch worked (server restarted)
    if (error instanceof Error && error.name === 'AbortError') {
      return { success: true, autoSaved: false, hasWipCommit: false };
    }
    throw error;
  }
}

// Rename prototype
export async function renamePrototype(data: RenamePrototypeRequest): Promise<RenamePrototypeResponse> {
  const res = await fetch(`${API_BASE}/api/prototype/rename`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to rename prototype');
  }
  return res.json();
}

// Delete prototype
export async function deletePrototype(name: string, deleteRemote: boolean = false): Promise<DeletePrototypeResponse> {
  const url = new URL(`${API_BASE}/api/prototype/${encodeURIComponent(name)}`);
  if (deleteRemote) {
    url.searchParams.set('deleteRemote', 'true');
  }
  
  const res = await fetch(url.toString(), {
    method: 'DELETE'
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to delete prototype');
  }
  return res.json();
}

// Auto-save current work
export async function autoSave(): Promise<AutoSaveResponse> {
  const res = await fetch(`${API_BASE}/api/prototype/auto-save`, {
    method: 'POST'
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to auto-save');
  }
  return res.json();
}

// Convert WIP commit to real commit
export async function convertWipCommit(data: ConvertWipRequest): Promise<ConvertWipResponse> {
  const res = await fetch(`${API_BASE}/api/prototype/commit-wip`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to convert WIP commit');
  }
  return res.json();
}
