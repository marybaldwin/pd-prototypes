import { useEffect } from 'react';
import { PrototypeOverlay } from './overlay/PrototypeOverlay';
import { Prototype } from './prototype/Prototype';
import { AppChrome } from './AppChrome';
import { AppChromeProvider } from './AppChromeContext';

/**
 * App component - Infrastructure
 * Wraps the user's prototype with overlay (production-ready)
 */
export default function App() {
  // Update document title based on metadata (for dev mode only, production has it in HTML)
  useEffect(() => {
    // Only needed in dev mode; production builds inject title at build time
    if (import.meta.env.DEV) {
      fetch('./metadata.json')
        .then(res => res.json())
        .then(data => {
          const prototypeName = data.name || 'prototype';
          const username = data.username;
          
          // Set title: "{prototype-name} | {username}" or just "{prototype-name}"
          document.title = username ? `${prototypeName} | ${username}` : prototypeName;
        })
        .catch(() => {
          // Keep default title if metadata fails to load
        });
    }
  }, []);

  return (
    <AppChromeProvider>
      <PrototypeOverlay />
      <AppChrome>
        <Prototype />
      </AppChrome>
    </AppChromeProvider>
  );
}