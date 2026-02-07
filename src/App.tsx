import React, { useEffect } from 'react';
import { PrototypeInfo } from './components/PrototypeInfo';
import { Prototype } from './prototype/Prototype';

// Lazy-load Agentation only in dev — tree-shaken from production builds
const Agentation = import.meta.env.DEV
	? React.lazy(() => import('agentation').then((m) => ({ default: m.Agentation })))
	: null;

/**
 * App component - Renders the prototype with minimal infrastructure
 */
export default function App() {
	// Update document title from metadata in production (deployed previews)
	// In dev, index.html's default "Prototype" title is sufficient
	useEffect(() => {
		if (import.meta.env.PROD) {
			fetch('./metadata.json')
				.then((res) => res.json())
				.then((data) => {
					const prototypeName = data.name || 'prototype';
					const author = data.author;
					document.title = author ? `${prototypeName} | ${author}` : prototypeName;
				})
				.catch(() => {
					// Keep default title if metadata fails to load
				});
		}
	}, []);

	return (
		<>
			<Prototype />

			{/* Dev: Agentation toolbar for AI feedback annotations */}
			{import.meta.env.DEV && Agentation && (
				<React.Suspense fallback={null}>
					<Agentation endpoint="http://localhost:4747" />
				</React.Suspense>
			)}

			{/* Deployed: Metadata badge for viewers */}
			{import.meta.env.PROD && <PrototypeInfo />}
		</>
	);
}
