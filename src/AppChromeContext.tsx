import { createContext, type ReactNode, useContext, useState } from 'react';

interface AppChromeContextValue {
	showAppChrome: boolean;
	setShowAppChrome: (show: boolean) => void;
	showAppToolbar: boolean;
	setShowAppToolbar: (show: boolean) => void;
}

const AppChromeContext = createContext<AppChromeContextValue | undefined>(
	undefined,
);

export function AppChromeProvider({ children }: { children: ReactNode }) {
	const [showAppChrome, setShowAppChrome] = useState(false);
	const [showAppToolbar, setShowAppToolbar] = useState(false);

	return (
		<AppChromeContext.Provider
			value={{
				showAppChrome,
				setShowAppChrome,
				showAppToolbar,
				setShowAppToolbar,
			}}
		>
			{children}
		</AppChromeContext.Provider>
	);
}

export function useAppChrome() {
	const context = useContext(AppChromeContext);
	if (context === undefined) {
		throw new Error('useAppChrome must be used within an AppChromeProvider');
	}
	return context;
}
