import { createTheme } from '@grafana/data';
import { GlobalStyles, ThemeContext } from '@grafana/ui';
import type { ReactNode } from 'react';

declare const __LOFI_SKIN__: boolean;

const theme = createTheme({ colors: { mode: 'dark' } });

/**
 * Provides the Grafana theme context. When the prototype uses the lo-fi skin
 * (`"skin": "lofi"` in prototype.json), Grafana's GlobalStyles are skipped
 * entirely — they clash with the wireframe palette and force !important hacks.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
	return (
		<ThemeContext.Provider value={theme}>
			{!__LOFI_SKIN__ && <GlobalStyles />}
			{children}
		</ThemeContext.Provider>
	);
}
