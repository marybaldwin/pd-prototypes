import { createTheme } from '@grafana/data';
import { GlobalStyles, ThemeContext } from '@grafana/ui';
import type { ReactNode } from 'react';

const theme = createTheme({ colors: { mode: 'dark' } });

export function ThemeProvider({ children }: { children: ReactNode }) {
	return (
		<ThemeContext.Provider value={theme}>
			<GlobalStyles />
			{children}
		</ThemeContext.Provider>
	);
}
