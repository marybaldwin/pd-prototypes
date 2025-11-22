/**
 * Debug Context for Prototype Manager
 * Provides state management for debug mode and mock data overrides
 */

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type * as api from '../../api';
import { ComponentState } from '../../api';
import { PRESET_SCENARIOS, type PresetScenarioKey } from '../__fixtures__/mockPrototypeData';

export interface DebugState {
	// Core debug mode flag
	enabled: boolean;
	setEnabled: (enabled: boolean) => void;

	// Current scenario data
	currentScenario: PresetScenarioKey;
	setCurrentScenario: (scenario: PresetScenarioKey) => void;
	prototypeListData: api.PrototypeListResponse | null;
	setPrototypeListData: (data: api.PrototypeListResponse) => void;

	// Component state simulation
	componentState: ComponentState;
	setComponentState: (state: ComponentState) => void;
	errorMessage: string;
	setErrorMessage: (message: string) => void;

	// Git status overrides
	hasUncommittedChanges: boolean;
	setHasUncommittedChanges: (has: boolean) => void;
	aheadCount: number;
	setAheadCount: (count: number) => void;
	behindCount: number;
	setBehindCount: (count: number) => void;

	// Utility functions
	reset: () => void;
	loadPreset: (key: PresetScenarioKey) => void;
}

// =============================================================================
// Context
// =============================================================================

const DebugContext = createContext<DebugState | null>(null);

const STORAGE_KEY = 'prototype-manager-debug';

interface StoredDebugState {
	currentScenario: PresetScenarioKey;
	componentState: ComponentState;
	errorMessage: string;
	hasUncommittedChanges: boolean;
	aheadCount: number;
	behindCount: number;
}

// =============================================================================
// Provider Component
// =============================================================================

interface DebugProviderProps {
	children: React.ReactNode;
}

export function DebugProvider({ children }: DebugProviderProps) {
	// Load initial state from localStorage
	const loadStoredState = (): Partial<StoredDebugState> => {
		try {
			const stored = localStorage.getItem(STORAGE_KEY);
			if (stored) {
				return JSON.parse(stored);
			}
		} catch (error) {
			console.warn('Failed to load debug state from localStorage:', error);
		}
		return {};
	};

	const stored = loadStoredState();

	// Core state - always start with debug mode OFF
	// User must explicitly enable it each session via keyboard shortcut or debug tab
	const [enabled, setEnabled] = useState<boolean>(false);
	const [currentScenario, setCurrentScenario] = useState<PresetScenarioKey>(
		stored.currentScenario ?? 'no-prototypes',
	);
	const [prototypeListData, setPrototypeListData] = useState<api.PrototypeListResponse | null>(
		enabled ? PRESET_SCENARIOS[stored.currentScenario ?? 'no-prototypes'].data : null,
	);

	// Component state
	const [componentState, setComponentState] = useState<ComponentState>(
		stored.componentState ?? ComponentState.Normal,
	);
	const [errorMessage, setErrorMessage] = useState<string>(
		stored.errorMessage ?? 'Failed to load prototypes',
	);

	// Git status overrides
	const [hasUncommittedChanges, setHasUncommittedChanges] = useState<boolean>(
		stored.hasUncommittedChanges ?? false,
	);
	const [aheadCount, setAheadCount] = useState<number>(stored.aheadCount ?? 0);
	const [behindCount, setBehindCount] = useState<number>(stored.behindCount ?? 0);

	// Persist to localStorage whenever state changes (but not 'enabled' - that always starts false)
	useEffect(() => {
		if (!enabled) return;

		const stateToStore: StoredDebugState = {
			currentScenario,
			componentState,
			errorMessage,
			hasUncommittedChanges,
			aheadCount,
			behindCount,
		};

		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToStore));
		} catch (error) {
			console.warn('Failed to save debug state to localStorage:', error);
		}
	}, [
		enabled,
		currentScenario,
		componentState,
		errorMessage,
		hasUncommittedChanges,
		aheadCount,
		behindCount,
	]);

	// Load preset scenario
	const loadPreset = useCallback((key: PresetScenarioKey) => {
		const preset = PRESET_SCENARIOS[key];
		setCurrentScenario(key);
		setPrototypeListData(preset.data);
		// Apply any git status from the preset
		setHasUncommittedChanges(preset.data.hasUncommittedChanges);
	}, []);

	// Reset to defaults
	const reset = () => {
		setEnabled(false);
		setCurrentScenario('no-prototypes');
		setPrototypeListData(null);
		setComponentState(ComponentState.Normal);
		setErrorMessage('Failed to load prototypes');
		setHasUncommittedChanges(false);
		setAheadCount(0);
		setBehindCount(0);
		localStorage.removeItem(STORAGE_KEY);
	};

	// When enabling, load the current scenario
	useEffect(() => {
		if (enabled && !prototypeListData) {
			loadPreset(currentScenario);
		}
	}, [enabled, currentScenario, prototypeListData, loadPreset]);

	const value: DebugState = {
		enabled,
		setEnabled,
		currentScenario,
		setCurrentScenario,
		prototypeListData,
		setPrototypeListData,
		componentState,
		setComponentState,
		errorMessage,
		setErrorMessage,
		hasUncommittedChanges,
		setHasUncommittedChanges,
		aheadCount,
		setAheadCount,
		behindCount,
		setBehindCount,
		reset,
		loadPreset,
	};

	return <DebugContext.Provider value={value}>{children}</DebugContext.Provider>;
}

// =============================================================================
// Hook
// =============================================================================

export function useDebugContext(): DebugState {
	const context = useContext(DebugContext);
	if (!context) {
		throw new Error('useDebugContext must be used within a DebugProvider');
	}
	return context;
}

// =============================================================================
// Optional Hook (doesn't throw if outside provider)
// =============================================================================

export function useDebugContextOptional(): DebugState | null {
	return useContext(DebugContext);
}
