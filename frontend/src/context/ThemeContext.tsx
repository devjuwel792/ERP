import React, { createContext, useContext, useState, useEffect } from 'react';

export interface ThemeConfig {
  layout: 'vertical' | 'horizontal' | 'twocolumn' | 'semibox';
  colorScheme: 'light' | 'dark';
  sidebarVisibility: 'show' | 'hidden';
  layoutWidth: 'fluid' | 'boxed';
  layoutPosition: 'fixed' | 'scrollable';
  topbarColor: 'light' | 'dark';
  sidebarSize: 'default' | 'compact' | 'icon' | 'hover';
  sidebarView: 'default' | 'detached';
  sidebarColor: 'light' | 'dark' | 'gradient';
  sidebarBackground: 'none' | 'pattern-1' | 'pattern-2' | 'pattern-3';
  preloader: 'enable' | 'disable';
}

const DEFAULT_THEME: ThemeConfig = {
  layout: 'vertical',
  colorScheme: 'light',
  sidebarVisibility: 'show',
  layoutWidth: 'fluid',
  layoutPosition: 'fixed',
  topbarColor: 'light',
  sidebarSize: 'default',
  sidebarView: 'default',
  sidebarColor: 'light', // Velzon Material light sidebar (#ffffff, primary accents)
  sidebarBackground: 'none',
  preloader: 'disable',
};

interface ThemeContextType {
  theme: ThemeConfig;
  updateTheme: (updates: Partial<ThemeConfig>) => void;
  resetTheme: () => void;
  toggleThemeMode: () => void;
  toggleSidebarSize: () => void;
  isCustomizerOpen: boolean;
  setIsCustomizerOpen: (open: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<ThemeConfig>(() => {
    try {
      const saved = localStorage.getItem('vz_theme_config');
      return saved ? { ...DEFAULT_THEME, ...JSON.parse(saved) } : DEFAULT_THEME;
    } catch {
      return DEFAULT_THEME;
    }
  });

  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('vz_theme_config', JSON.stringify(theme));
    
    // Apply dark class to documentElement
    const root = document.documentElement;
    if (theme.colorScheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Apply layout attributes
    root.setAttribute('data-layout', theme.layout);
    root.setAttribute('data-topbar', theme.topbarColor);
    root.setAttribute('data-sidebar-size', theme.sidebarSize);
    root.setAttribute('data-sidebar', theme.sidebarColor);
  }, [theme]);

  const updateTheme = (updates: Partial<ThemeConfig>) => {
    setTheme(prev => ({ ...prev, ...updates }));
  };

  const resetTheme = () => {
    setTheme(DEFAULT_THEME);
  };

  const toggleThemeMode = () => {
    setTheme(prev => ({
      ...prev,
      colorScheme: prev.colorScheme === 'dark' ? 'light' : 'dark',
    }));
  };

  const toggleSidebarSize = () => {
    setTheme(prev => ({
      ...prev,
      sidebarSize: prev.sidebarSize === 'compact' ? 'default' : 'compact',
    }));
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        updateTheme,
        resetTheme,
        toggleThemeMode,
        toggleSidebarSize,
        isCustomizerOpen,
        setIsCustomizerOpen,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

