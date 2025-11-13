import { ReactNode, useState, createContext, useContext } from 'react';
import { ThemeContext, GlobalStyles, ComboboxOption } from '@grafana/ui';
import { getThemeById, getBuiltInThemes, GrafanaTheme2 } from '@grafana/data';

/**
 * Extra theme IDs available in Grafana.
 * 
 * Source: @grafana/data/dist/types/themes/themeDefinitions/
 * 
 * To update this list:
 * 1. Check node_modules/@grafana/data/dist/types/themes/themeDefinitions/
 * 2. Add any new theme file names (without .d.ts extension)
 * 3. Exclude 'debug' (intentionally ugly theme for debugging)
 * 
 * The theme names and styling come from Grafana's registry dynamically.
 */
const EXTRA_THEME_IDS = [
  'aubergine',
  'desertbloom',
  'gildedgrove',
  'gloom',
  'mars',
  'matrix',
  'sapphiredusk',
  'synthwave',
  'tron',
  'victorian',
  'zen',
] as const;

// Get all themes from Grafana's registry (includes dark, light, system + extras)
const themeRegistry = getBuiltInThemes([...EXTRA_THEME_IDS]);

export type ThemeId = string;

// Theme options are built dynamically with names from Grafana's registry
export const AVAILABLE_THEMES: Array<ComboboxOption<ThemeId>> = themeRegistry.map((theme) => ({
  value: theme.id,
  label: theme.name,
}));

interface ThemeContextType {
  theme: GrafanaTheme2;
  themeId: ThemeId;
  setThemeId: (id: ThemeId) => void;
}

const AppThemeContext = createContext<ThemeContextType | null>(null);

export function useAppTheme() {
  const context = useContext(AppThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used within AppThemeProvider');
  }
  return context;
}

interface AppThemeProviderProps {
  children: ReactNode;
}

export function AppThemeProvider({ children }: AppThemeProviderProps) {
  const [themeId, setThemeId] = useState<ThemeId>('dark');
  const theme = getThemeById(themeId);

  return (
    <AppThemeContext.Provider value={{ theme, themeId, setThemeId }}>
      <ThemeContext.Provider value={theme}>
        <GlobalStyles />
        {children}
      </ThemeContext.Provider>
    </AppThemeContext.Provider>
  );
}
