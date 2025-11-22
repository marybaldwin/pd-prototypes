/**
 * Debug utilities for Prototype Manager testing
 * Exports debug context, panel, and related utilities
 */

export { ComponentState } from '../../api';
export type { DebugState } from './DebugContext';
export { DebugProvider, useDebugContext, useDebugContextOptional } from './DebugContext';
export { ErrorBoundary } from './ErrorBoundary';
export { PrototypeDebugPanel } from './PrototypeDebugPanel';
