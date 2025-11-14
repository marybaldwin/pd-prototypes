import { PrototypeOverlay } from './overlay/PrototypeOverlay';
import { Prototype } from './prototype/Prototype';
import { AppChrome } from './AppChrome';
import { AppChromeProvider } from './AppChromeContext';

/**
 * App component - Infrastructure
 * Wraps the user's prototype with overlay (production-ready)
 */
export default function App() {
  return (
    <AppChromeProvider>
      <PrototypeOverlay />
      <AppChrome>
        <Prototype />
      </AppChrome>
    </AppChromeProvider>
  );
}