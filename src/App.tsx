import { useEffect } from 'react';
import { Prototype } from './prototype/Prototype';
import { PrototypeInfo } from './components/PrototypeInfo';

/**
 * App component - Renders the prototype with minimal infrastructure
 */
export default function App() {
	// Update document title based on metadata (dev mode only, production has it in HTML)
	useEffect(() => {
		if (import.meta.env.DEV) {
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

			{/* Deployed: Metadata badge for viewers */}
			{import.meta.env.PROD && <PrototypeInfo />}
		</>
	);
}
