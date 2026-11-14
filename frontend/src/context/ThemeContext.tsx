import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

// ── Brand color palette presets ────────────────────────────────────────────────
export interface BrandColor {
  id: string;
  label: string;
  primary: string;    // hex
  primaryRgb: string; // "r, g, b"
  hover: string;      // darker shade for hover
}

export const BRAND_COLORS: BrandColor[] = [
  { id: 'ecommerce', label: 'E-Commerce Royal Indigo', primary: '#4a37b3', primaryRgb: '74, 55, 179', hover: '#3d2c99' },
  { id: 'green',   label: 'Forest Green', primary: '#4eb529', primaryRgb: '78, 181, 41',   hover: '#3d9221' },
  { id: 'blue',    label: 'Ocean Blue',   primary: '#3577f1', primaryRgb: '53, 119, 241',  hover: '#2563d4' },
  { id: 'purple',  label: 'Royal Purple', primary: '#7c3aed', primaryRgb: '124, 58, 237',  hover: '#6827d1' },
  { id: 'teal',    label: 'Teal',         primary: '#0ab39c', primaryRgb: '10, 179, 156',  hover: '#089680' },
  { id: 'orange',  label: 'Sunset',       primary: '#ff7c08', primaryRgb: '255, 124, 8',   hover: '#e06a00' },
  { id: 'red',     label: 'Crimson',      primary: '#f06548', primaryRgb: '240, 101, 72',  hover: '#d44e34' },
  { id: 'pink',    label: 'Rose',         primary: '#e91e8c', primaryRgb: '233, 30, 140',  hover: '#c71677' },
  { id: 'indigo',  label: 'Indigo',       primary: '#405189', primaryRgb: '64, 81, 137',   hover: '#344171' },
  { id: 'cyan',    label: 'Cyan',         primary: '#299cdb', primaryRgb: '41, 156, 219',  hover: '#1a82be' },
  { id: 'amber',   label: 'Amber',        primary: '#d4800a', primaryRgb: '212, 128, 10',  hover: '#b56b06' },
];

export const DEFAULT_BRAND_COLOR_ID = 'ecommerce';

// ── Apply brand palette to CSS custom properties ───────────────────────────────
export function applyBrandTheme(color: BrandColor) {
  const root = document.documentElement;
  const { primary, primaryRgb, hover } = color;

  // Core brand vars
  root.style.setProperty('--color-primary', primary);
  root.style.setProperty('--color-primary-soft', `rgba(${primaryRgb}, 0.15)`);
  root.style.setProperty('--vz-primary', primary);
  root.style.setProperty('--vz-primary-rgb', primaryRgb);

  // Sidebar accent
  root.style.setProperty('--vz-sidebar-hover', primary);
  root.style.setProperty('--vz-sidebar-active-color', primary);
  root.style.setProperty('--vz-sidebar-active-bg', `rgba(${primaryRgb}, 0.1)`);

  // Persist hover shade as a custom prop (used by JS-rendered elements)
  root.style.setProperty('--color-primary-hover', hover);

  // Update global CSS overrides for bg-blue-600 etc (via data attr)
  root.setAttribute('data-brand-color', color.id);
}

// ── Theme config ───────────────────────────────────────────────────────────────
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
  brandColorId: string;
  customBrandColor: string; // hex, used when brandColorId === 'custom'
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
  sidebarColor: 'dark',
  sidebarBackground: 'none',
  preloader: 'disable',
  brandColorId: DEFAULT_BRAND_COLOR_ID,
  customBrandColor: '#4a37b3',
};

// ── Context ────────────────────────────────────────────────────────────────────
interface ThemeContextType {
  theme: ThemeConfig;
  activeBrandColor: BrandColor;
  updateTheme: (updates: Partial<ThemeConfig>) => void;
  setBrandColor: (colorId: string, customHex?: string) => void;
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

  // Derive active brand color object
  const activeBrandColor: BrandColor = (() => {
    if (theme.brandColorId === 'custom') {
      const hex = theme.customBrandColor || '#4a37b3';
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      // darken by 15%
      const darken = (v: number) => Math.max(0, Math.round(v * 0.82)).toString(16).padStart(2, '0');
      return {
        id: 'custom',
        label: 'Custom',
        primary: hex,
        primaryRgb: `${r}, ${g}, ${b}`,
        hover: `#${darken(r)}${darken(g)}${darken(b)}`,
      };
    }
    return BRAND_COLORS.find(c => c.id === theme.brandColorId) ?? BRAND_COLORS[0];
  })();

  // Apply theme side-effects
  useEffect(() => {
    localStorage.setItem('vz_theme_config', JSON.stringify(theme));
    const root = document.documentElement;

    // Dark mode
    if (theme.colorScheme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');

    // Layout attributes
    root.setAttribute('data-layout', theme.layout);
    root.setAttribute('data-topbar', theme.topbarColor);
    root.setAttribute('data-sidebar-size', theme.sidebarSize);
    root.setAttribute('data-sidebar', theme.sidebarColor);

    // Brand color
    applyBrandTheme(activeBrandColor);
  }, [theme, activeBrandColor]);

  const updateTheme = useCallback((updates: Partial<ThemeConfig>) => {
    setTheme(prev => ({ ...prev, ...updates }));
  }, []);

  const setBrandColor = useCallback((colorId: string, customHex?: string) => {
    setTheme(prev => ({
      ...prev,
      brandColorId: colorId,
      customBrandColor: colorId === 'custom' ? (customHex ?? prev.customBrandColor) : prev.customBrandColor,
    }));
  }, []);

  const resetTheme = useCallback(() => {
    setTheme(DEFAULT_THEME);
  }, []);

  const toggleThemeMode = useCallback(() => {
    setTheme(prev => ({
      ...prev,
      colorScheme: prev.colorScheme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const toggleSidebarSize = useCallback(() => {
    setTheme(prev => ({
      ...prev,
      sidebarSize: prev.sidebarSize === 'compact' ? 'default' : 'compact',
    }));
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        activeBrandColor,
        updateTheme,
        setBrandColor,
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
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
}
