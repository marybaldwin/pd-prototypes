import { DevOnly } from './overlay/dev-only';
import { PrototypeOverlay } from './overlay/PrototypeOverlay';
import { Prototype } from './prototype/Prototype';

/**
 * App component - Infrastructure
 * Wraps the user's prototype with dev-only overlay
 */
export default function App() {
  return (
    <>
      <DevOnly>
        <PrototypeOverlay />
      </DevOnly>
      <Prototype />
    </>
  );
}