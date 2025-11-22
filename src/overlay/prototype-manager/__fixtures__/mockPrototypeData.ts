/**
 * Mock data fixtures for testing prototype manager UI flows
 * without actual git operations or API calls
 */

import * as api from '../../api';

// =============================================================================
// Mock Prototype Data
// =============================================================================

const mockUsername = 'testuser';
const now = new Date();
const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
const lastMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

/**
 * Scenario: No prototypes exist yet
 */
export const mockNoPrototypes: api.PrototypeListResponse = {
	prototypes: [],
	currentBranch: 'main',
	isOnMainBranch: true,
	hasUncommittedChanges: false,
};

/**
 * Scenario: On main branch with uncommitted changes
 */
export const mockMainWithChanges: api.PrototypeListResponse = {
	prototypes: [],
	currentBranch: 'main',
	isOnMainBranch: true,
	hasUncommittedChanges: true,
};

/**
 * Scenario: Single local prototype (never published)
 */
export const mockSingleLocalPrototype: api.PrototypeListResponse = {
	prototypes: [
		{
			name: 'feature-alpha',
			branchName: `p/${mockUsername}/feature-alpha`,
			username: mockUsername,
			status: api.PrototypeStatus.Local,
			hasWipCommit: false,
			isCurrent: true,
			hasChangesToPublish: true,
			lastModified: yesterday.toISOString(),
			createdAt: lastWeek.toISOString(),
		},
	],
	currentBranch: `p/${mockUsername}/feature-alpha`,
	isOnMainBranch: false,
	hasUncommittedChanges: false,
};

/**
 * Scenario: Single prototype with WIP commit
 */
export const mockPrototypeWithWip: api.PrototypeListResponse = {
	prototypes: [
		{
			name: 'feature-wip',
			branchName: `p/${mockUsername}/feature-wip`,
			username: mockUsername,
			status: api.PrototypeStatus.Local,
			hasWipCommit: true,
			isCurrent: true,
			hasChangesToPublish: true,
			lastModified: now.toISOString(),
			createdAt: yesterday.toISOString(),
		},
	],
	currentBranch: `p/${mockUsername}/feature-wip`,
	isOnMainBranch: false,
	hasUncommittedChanges: true,
};

/**
 * Scenario: Single deployed prototype with open PR
 */
export const mockDeployedPrototype: api.PrototypeListResponse = {
	prototypes: [
		{
			name: 'feature-deployed',
			branchName: `p/${mockUsername}/feature-deployed`,
			username: mockUsername,
			status: api.PrototypeStatus.Deployed,
			hasWipCommit: false,
			isCurrent: true,
			hasChangesToPublish: false,
			lastModified: yesterday.toISOString(),
			createdAt: lastWeek.toISOString(),
			prInfo: {
				number: 42,
				url: 'https://github.com/test-org/test-repo/pull/42',
				previewUrl: `https://test-org.github.io/test-repo/${mockUsername}/feature-deployed/`,
				status: api.PRStatus.Open,
			},
		},
	],
	currentBranch: `p/${mockUsername}/feature-deployed`,
	isOnMainBranch: false,
	hasUncommittedChanges: false,
};

/**
 * Scenario: Multiple prototypes with mixed statuses
 */
export const mockMultiplePrototypes: api.PrototypeListResponse = {
	prototypes: [
		{
			name: 'feature-current',
			branchName: `p/${mockUsername}/feature-current`,
			username: mockUsername,
			status: api.PrototypeStatus.Local,
			hasWipCommit: false,
			isCurrent: true,
			hasChangesToPublish: true,
			lastModified: now.toISOString(),
			createdAt: yesterday.toISOString(),
		},
		{
			name: 'feature-deployed',
			branchName: `p/${mockUsername}/feature-deployed`,
			username: mockUsername,
			status: api.PrototypeStatus.Deployed,
			hasWipCommit: false,
			isCurrent: false,
			hasChangesToPublish: false,
			lastModified: yesterday.toISOString(),
			createdAt: lastWeek.toISOString(),
			prInfo: {
				number: 42,
				url: 'https://github.com/test-org/test-repo/pull/42',
				previewUrl: `https://test-org.github.io/test-repo/${mockUsername}/feature-deployed/`,
				status: api.PRStatus.Open,
			},
		},
		{
			name: 'feature-old-wip',
			branchName: `p/${mockUsername}/feature-old-wip`,
			username: mockUsername,
			status: api.PrototypeStatus.Local,
			hasWipCommit: true,
			isCurrent: false,
			hasChangesToPublish: false,
			lastModified: lastWeek.toISOString(),
			createdAt: lastMonth.toISOString(),
		},
		{
			name: 'feature-closed-pr',
			branchName: `p/${mockUsername}/feature-closed-pr`,
			username: mockUsername,
			status: api.PrototypeStatus.Deployed,
			hasWipCommit: false,
			isCurrent: false,
			hasChangesToPublish: false,
			lastModified: lastMonth.toISOString(),
			createdAt: lastMonth.toISOString(),
			prInfo: {
				number: 35,
				url: 'https://github.com/test-org/test-repo/pull/35',
				previewUrl: `https://test-org.github.io/test-repo/${mockUsername}/feature-closed-pr/`,
				status: api.PRStatus.Closed,
			},
		},
	],
	currentBranch: `p/${mockUsername}/feature-current`,
	isOnMainBranch: false,
	hasUncommittedChanges: false,
};

/**
 * Scenario: Many prototypes (20+) for performance testing
 */
export const mockManyPrototypes: api.PrototypeListResponse = {
	prototypes: Array.from({ length: 25 }, (_, i) => ({
		name: `feature-${i + 1}`,
		branchName: `p/${mockUsername}/feature-${i + 1}`,
		username: mockUsername,
		status: i % 3 === 0 ? api.PrototypeStatus.Deployed : api.PrototypeStatus.Local,
		hasWipCommit: i % 5 === 0,
		isCurrent: i === 0,
		hasChangesToPublish: i === 0,
		lastModified: new Date(now.getTime() - i * 24 * 60 * 60 * 1000).toISOString(),
		createdAt: new Date(now.getTime() - (i + 7) * 24 * 60 * 60 * 1000).toISOString(),
		...(i % 3 === 0 && {
			prInfo: {
				number: 100 + i,
				url: `https://github.com/test-org/test-repo/pull/${100 + i}`,
				previewUrl: `https://test-org.github.io/test-repo/${mockUsername}/feature-${i + 1}/`,
				status: api.PRStatus.Open,
			},
		}),
	})),
	currentBranch: `p/${mockUsername}/feature-1`,
	isOnMainBranch: false,
	hasUncommittedChanges: false,
};

/**
 * Scenario: Long prototype names (edge case testing)
 */
export const mockLongNames: api.PrototypeListResponse = {
	prototypes: [
		{
			name: 'very-long-prototype-name-that-might-overflow-the-ui-container',
			branchName: `p/${mockUsername}/very-long-prototype-name-that-might-overflow-the-ui-container`,
			username: mockUsername,
			status: api.PrototypeStatus.Local,
			hasWipCommit: false,
			isCurrent: true,
			hasChangesToPublish: true,
			lastModified: now.toISOString(),
			createdAt: yesterday.toISOString(),
		},
		{
			name: 'another-extremely-long-name-with-many-hyphens-and-words',
			branchName: `p/${mockUsername}/another-extremely-long-name-with-many-hyphens-and-words`,
			username: mockUsername,
			status: api.PrototypeStatus.Deployed,
			hasWipCommit: false,
			isCurrent: false,
			hasChangesToPublish: false,
			lastModified: yesterday.toISOString(),
			createdAt: lastWeek.toISOString(),
			prInfo: {
				number: 999,
				url: 'https://github.com/test-org/test-repo/pull/999',
				previewUrl: `https://test-org.github.io/test-repo/${mockUsername}/another-extremely-long-name-with-many-hyphens-and-words/`,
				status: api.PRStatus.Open,
			},
		},
	],
	currentBranch: `p/${mockUsername}/very-long-prototype-name-that-might-overflow-the-ui-container`,
	isOnMainBranch: false,
	hasUncommittedChanges: false,
};

/**
 * Scenario: On non-prototype branch
 */
export const mockNonPrototypeBranch: api.PrototypeListResponse = {
	prototypes: [
		{
			name: 'feature-alpha',
			branchName: `p/${mockUsername}/feature-alpha`,
			username: mockUsername,
			status: api.PrototypeStatus.Local,
			hasWipCommit: false,
			isCurrent: false,
			hasChangesToPublish: false,
			lastModified: yesterday.toISOString(),
			createdAt: lastWeek.toISOString(),
		},
	],
	currentBranch: 'some-other-branch',
	isOnMainBranch: false,
	hasUncommittedChanges: false,
};

/**
 * Scenario: Detached HEAD state
 */
export const mockDetachedHead: api.PrototypeListResponse = {
	prototypes: [
		{
			name: 'feature-alpha',
			branchName: `p/${mockUsername}/feature-alpha`,
			username: mockUsername,
			status: api.PrototypeStatus.Local,
			hasWipCommit: false,
			isCurrent: false,
			hasChangesToPublish: false,
			lastModified: yesterday.toISOString(),
			createdAt: lastWeek.toISOString(),
		},
	],
	currentBranch: 'unknown',
	isOnMainBranch: false,
	hasUncommittedChanges: false,
};

// =============================================================================
// Mock API Response Functions
// =============================================================================

/**
 * Simulated API delay (for realistic loading states)
 */
const simulateDelay = (ms: number = 500) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Mock successful create prototype response
 */
export const mockCreatePrototypeSuccess = async (): Promise<api.CreatePrototypeResponse> => {
	await simulateDelay(800);
	return {
		success: true,
		branchName: `p/${mockUsername}/new-prototype`,
		hasWipCommit: false,
	};
};

/**
 * Mock successful switch prototype response
 */
export const mockSwitchPrototypeSuccess = async (): Promise<api.SwitchPrototypeResponse> => {
	await simulateDelay(600);
	return {
		success: true,
		hasWipCommit: false,
		autoSaved: true,
	};
};

/**
 * Mock successful rename prototype response
 */
export const mockRenamePrototypeSuccess = async (): Promise<api.RenamePrototypeResponse> => {
	await simulateDelay(700);
	return {
		success: true,
		newBranchName: `p/${mockUsername}/renamed-prototype`,
		isDeployed: false,
	};
};

/**
 * Mock successful delete prototype response
 */
export const mockDeletePrototypeSuccess = async (): Promise<api.DeletePrototypeResponse> => {
	await simulateDelay(600);
	return {
		success: true,
		switchedToBranch: 'main',
	};
};

/**
 * Mock successful auto-save response
 */
export const mockAutoSaveSuccess = async (): Promise<api.AutoSaveResponse> => {
	await simulateDelay(300);
	return {
		success: true,
		commitHash: 'abc123def456',
		wasAmended: true,
	};
};

/**
 * Mock successful convert WIP response
 */
export const mockConvertWipSuccess = async (): Promise<api.ConvertWipResponse> => {
	await simulateDelay(400);
	return {
		success: true,
		commitHash: 'def789abc012',
	};
};

/**
 * Mock error responses
 */
export const mockErrorResponse = async (message: string): Promise<never> => {
	await simulateDelay(300);
	throw new Error(message);
};

// =============================================================================
// Preset Scenarios (for quick testing)
// =============================================================================

export const PRESET_SCENARIOS = {
	'no-prototypes': {
		label: 'No prototypes',
		description: 'Clean main branch, no prototypes exist',
		data: mockNoPrototypes,
	},
	'main-with-changes': {
		label: 'Main with uncommitted changes',
		description: 'On main with unsaved work',
		data: mockMainWithChanges,
	},
	'single-local': {
		label: 'Single local prototype',
		description: 'One prototype, never published',
		data: mockSingleLocalPrototype,
	},
	'with-wip': {
		label: 'Prototype with WIP commit',
		description: 'Has uncommitted work saved as WIP',
		data: mockPrototypeWithWip,
	},
	deployed: {
		label: 'Deployed prototype',
		description: 'Has active PR and preview URL',
		data: mockDeployedPrototype,
	},
	'multiple-mixed': {
		label: 'Multiple prototypes (mixed)',
		description: 'Various statuses: local, deployed, WIP',
		data: mockMultiplePrototypes,
	},
	'many-prototypes': {
		label: '20+ prototypes',
		description: 'Performance testing with many items',
		data: mockManyPrototypes,
	},
	'long-names': {
		label: 'Long prototype names',
		description: 'Edge case: very long names',
		data: mockLongNames,
	},
	'non-prototype-branch': {
		label: 'Non-prototype branch',
		description: 'On a regular branch (not p/{user}/{name})',
		data: mockNonPrototypeBranch,
	},
	'detached-head': {
		label: 'Detached HEAD',
		description: 'Not on any branch',
		data: mockDetachedHead,
	},
} as const;

export type PresetScenarioKey = keyof typeof PRESET_SCENARIOS;

// =============================================================================
// Mock API Functions for Publish
// =============================================================================

/**
 * Mock successful publish operation
 */
export const mockPublishPrototypeSuccess = async (isUpdate = false): Promise<api.PublishResult> => {
	await simulateDelay(1500);
	return {
		success: true,
		prUrl: 'https://github.com/test-org/test-repo/pull/123',
		prNumber: 123,
		branchName: `p/${mockUsername}/test-prototype`,
		previewUrl: `https://test-org.github.io/test-repo/${mockUsername}/test-prototype/`,
		isUpdate,
	};
};
