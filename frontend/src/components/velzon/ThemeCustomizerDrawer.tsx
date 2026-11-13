import React, { useState } from 'react';
import { Check, RotateCcw, X, Palette, Pipette } from 'lucide-react';
import { useTheme, BRAND_COLORS } from '../../context/ThemeContext';

// ── Reusable option button ─────────────────────────────────────────────────────
const OptionBtn: React.FC<{
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ active, onClick, children, className = '' }) => {
  const { activeBrandColor } = useTheme();
  const p = activeBrandColor.primary;
  const rgb = activeBrandColor.primaryRgb;
  return (
    <button
      type="button"
      onClick={onClick}
      style={active ? {
        borderColor: p,
        backgroundColor: `rgba(${rgb}, 0.1)`,
        color: p,
      } : {}}
      className={`p-2 rounded border text-center transition cursor-pointer text-[11px] ${
        active
          ? 'font-semibold'
          : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99] hover:border-[#ced4da] dark:hover:border-[#3a3f46]'
      } ${className}`}
    >
      {children}
    </button>
  );
};

// ── Section label ──────────────────────────────────────────────────────────────
const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-2.5 uppercase tracking-wider text-[10px]">
    {children}
  </label>
);

// ── Divider ────────────────────────────────────────────────────────────────────
const Divider = () => <hr className="border-[#e9ebec] dark:border-[#2a2f34]" />;

// ── Main Drawer ────────────────────────────────────────────────────────────────
export const ThemeCustomizerDrawer: React.FC = () => {
  const {
    theme, activeBrandColor,
    updateTheme, setBrandColor, resetTheme,
    isCustomizerOpen, setIsCustomizerOpen,
  } = useTheme();

  const [customHex, setCustomHex] = useState(theme.customBrandColor || '#4eb529');
  const [customHexInput, setCustomHexInput] = useState(theme.customBrandColor || '#4eb529');

  if (!isCustomizerOpen) return null;

  const p = activeBrandColor.primary;
  const rgb = activeBrandColor.primaryRgb;

  const handleCustomHexChange = (val: string) => {
    setCustomHexInput(val);
    // Validate and apply if valid hex
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      setCustomHex(val);
      setBrandColor('custom', val);
    }
  };

  const handleColorPickerChange = (val: string) => {
    setCustomHex(val);
    setCustomHexInput(val);
    setBrandColor('custom', val);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCustomizerOpen(false)}
      />

      {/* Drawer */}
      <div className="absolute inset-y-0 right-0 flex pl-10">
        <div className="w-screen max-w-sm bg-white dark:bg-[#262a2f] border-l border-[#e9ebec] dark:border-[#2a2f34] shadow-2xl flex flex-col">

          {/* Header */}
          <div className="px-5 py-4 border-b border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] flex items-center justify-between flex-shrink-0">
            <div>
              <h5 className="text-[14px] font-semibold text-[#212529] dark:text-[#ced4da] flex items-center gap-2">
                <Palette className="w-4 h-4" style={{ color: p }} />
                Theme Customizer
              </h5>
              <p className="text-[11px] text-[#878a99] mt-0.5">
                Personalize layout, colors &amp; navigation
              </p>
            </div>
            <button
              onClick={() => setIsCustomizerOpen(false)}
              className="w-7 h-7 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">

            {/* ── BRAND COLOR ─────────────────────────────── */}
            <div>
              <SectionLabel>🎨 Primary Color</SectionLabel>

              {/* Preset swatches grid */}
              <div className="grid grid-cols-5 gap-2 mb-3">
                {BRAND_COLORS.map(color => {
                  const isActive = theme.brandColorId === color.id;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      title={color.label}
                      onClick={() => setBrandColor(color.id)}
                      className="relative group flex flex-col items-center gap-1"
                    >
                      <span
                        className="w-9 h-9 rounded flex items-center justify-center transition-all ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#262a2f]"
                        style={{
                          backgroundColor: color.primary,
                          ringColor: isActive ? color.primary : 'transparent',
                          border: isActive ? `2px solid ${color.primary}` : '2px solid transparent',
                          boxShadow: isActive ? `0 0 0 2px ${color.primary}` : 'none',
                        }}
                      >
                        {isActive && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                      </span>
                      <span className="text-[9px] text-[#878a99] group-hover:text-[#495057] dark:group-hover:text-[#ced4da] text-center leading-tight">
                        {color.label}
                      </span>
                    </button>
                  );
                })}

                {/* Custom color swatch */}
                <button
                  type="button"
                  title="Custom color"
                  onClick={() => setBrandColor('custom', customHex)}
                  className="relative group flex flex-col items-center gap-1"
                >
                  <span
                    className="w-9 h-9 rounded flex items-center justify-center transition-all"
                    style={{
                      backgroundColor: theme.brandColorId === 'custom' ? customHex : '#f3f3f9',
                      border: theme.brandColorId === 'custom' ? `2px solid ${customHex}` : '2px dashed #ced4da',
                      boxShadow: theme.brandColorId === 'custom' ? `0 0 0 2px ${customHex}` : 'none',
                    }}
                  >
                    {theme.brandColorId === 'custom'
                      ? <Check className="w-4 h-4 text-white" strokeWidth={3} />
                      : <Pipette className="w-3.5 h-3.5 text-[#878a99]" />
                    }
                  </span>
                  <span className="text-[9px] text-[#878a99] group-hover:text-[#495057] dark:group-hover:text-[#ced4da] text-center leading-tight">
                    Custom
                  </span>
                </button>
              </div>

              {/* Custom hex picker — always visible */}
              <div className="flex items-center gap-2 p-3 rounded bg-[#f3f3f9] dark:bg-[#31363c] border border-[#e9ebec] dark:border-[#2a2f34]">
                {/* Native color picker */}
                <label className="relative w-8 h-8 rounded overflow-hidden cursor-pointer flex-shrink-0 border border-[#ced4da]">
                  <input
                    type="color"
                    value={theme.brandColorId === 'custom' ? customHex : activeBrandColor.primary}
                    onChange={e => handleColorPickerChange(e.target.value)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <span
                    className="block w-full h-full rounded"
                    style={{ backgroundColor: theme.brandColorId === 'custom' ? customHex : activeBrandColor.primary }}
                  />
                </label>

                <div className="flex-1">
                  <div className="text-[10px] text-[#878a99] mb-1 font-medium">HEX VALUE</div>
                  <input
                    type="text"
                    value={theme.brandColorId === 'custom' ? customHexInput : activeBrandColor.primary}
                    onChange={e => handleCustomHexChange(e.target.value)}
                    onFocus={() => setBrandColor('custom', customHex)}
                    maxLength={7}
                    placeholder="#4eb529"
                    className="w-full h-7 px-2 text-[12px] font-mono border border-[#ced4da] dark:border-[#2a2f34] rounded bg-white dark:bg-[#262a2f] text-[#495057] dark:text-[#ced4da] focus:outline-none"
                    style={{ borderColor: theme.brandColorId === 'custom' && /^#[0-9a-fA-F]{6}$/.test(customHexInput) ? customHex : undefined }}
                  />
                </div>

                {/* Live preview dot */}
                <div className="flex-shrink-0 text-center">
                  <div
                    className="w-8 h-8 rounded"
                    style={{ backgroundColor: theme.brandColorId === 'custom' ? customHex : activeBrandColor.primary }}
                  />
                  <div className="text-[9px] text-[#878a99] mt-1">Preview</div>
                </div>
              </div>

              {/* Active color info */}
              <div className="mt-2 flex items-center gap-2 text-[11px] text-[#878a99]">
                <span
                  className="inline-block w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: p }}
                />
                <span>
                  Active: <span className="font-semibold font-mono" style={{ color: p }}>{p}</span>
                  {' — '}{activeBrandColor.label}
                </span>
              </div>
            </div>

            <Divider />

            {/* ── COLOR SCHEME ───────────────────────────── */}
            <div>
              <SectionLabel>Color Scheme</SectionLabel>
              <div className="grid grid-cols-2 gap-2">
                <OptionBtn active={theme.colorScheme === 'light'} onClick={() => updateTheme({ colorScheme: 'light' })}>
                  ☀️ Light
                </OptionBtn>
                <OptionBtn active={theme.colorScheme === 'dark'} onClick={() => updateTheme({ colorScheme: 'dark' })}>
                  🌙 Dark
                </OptionBtn>
              </div>
            </div>

            <Divider />

            {/* ── LAYOUT ─────────────────────────────────── */}
            <div>
              <SectionLabel>Layout</SectionLabel>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'vertical', label: 'Vertical' },
                  { id: 'horizontal', label: 'Horizontal' },
                  { id: 'twocolumn', label: 'Two Column' },
                  { id: 'semibox', label: 'Semi Box' },
                ].map(item => (
                  <OptionBtn key={item.id} active={theme.layout === item.id} onClick={() => updateTheme({ layout: item.id as any })}>
                    {item.label}
                  </OptionBtn>
                ))}
              </div>
            </div>

            {/* ── LAYOUT WIDTH ───────────────────────────── */}
            <div>
              <SectionLabel>Layout Width</SectionLabel>
              <div className="grid grid-cols-2 gap-2">
                <OptionBtn active={theme.layoutWidth === 'fluid'} onClick={() => updateTheme({ layoutWidth: 'fluid' })}>Fluid</OptionBtn>
                <OptionBtn active={theme.layoutWidth === 'boxed'} onClick={() => updateTheme({ layoutWidth: 'boxed' })}>Boxed</OptionBtn>
              </div>
            </div>

            {/* ── LAYOUT POSITION ────────────────────────── */}
            <div>
              <SectionLabel>Layout Position</SectionLabel>
              <div className="grid grid-cols-2 gap-2">
                <OptionBtn active={theme.layoutPosition === 'fixed'} onClick={() => updateTheme({ layoutPosition: 'fixed' })}>Fixed</OptionBtn>
                <OptionBtn active={theme.layoutPosition === 'scrollable'} onClick={() => updateTheme({ layoutPosition: 'scrollable' })}>Scrollable</OptionBtn>
              </div>
            </div>

            <Divider />

            {/* ── TOPBAR ─────────────────────────────────── */}
            <div>
              <SectionLabel>Topbar Color</SectionLabel>
              <div className="grid grid-cols-2 gap-2">
                <OptionBtn active={theme.topbarColor === 'light'} onClick={() => updateTheme({ topbarColor: 'light' })}>Light</OptionBtn>
                <OptionBtn active={theme.topbarColor === 'dark'} onClick={() => updateTheme({ topbarColor: 'dark' })}>Dark</OptionBtn>
              </div>
            </div>

            <Divider />

            {/* ── SIDEBAR SIZE ───────────────────────────── */}
            <div>
              <SectionLabel>Sidebar Size</SectionLabel>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'default', label: 'Default' },
                  { id: 'compact', label: 'Compact' },
                  { id: 'icon', label: 'Icon View' },
                  { id: 'hover', label: 'Hover View' },
                ].map(item => (
                  <OptionBtn key={item.id} active={theme.sidebarSize === item.id} onClick={() => updateTheme({ sidebarSize: item.id as any })}>
                    {item.label}
                  </OptionBtn>
                ))}
              </div>
            </div>

            {/* ── SIDEBAR VIEW ───────────────────────────── */}
            <div>
              <SectionLabel>Sidebar View</SectionLabel>
              <div className="grid grid-cols-2 gap-2">
                <OptionBtn active={theme.sidebarView === 'default'} onClick={() => updateTheme({ sidebarView: 'default' })}>Default</OptionBtn>
                <OptionBtn active={theme.sidebarView === 'detached'} onClick={() => updateTheme({ sidebarView: 'detached' })}>Detached</OptionBtn>
              </div>
            </div>

            {/* ── SIDEBAR COLOR ──────────────────────────── */}
            <div>
              <SectionLabel>Sidebar Color</SectionLabel>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'light', label: 'Light' },
                  { id: 'dark', label: 'Dark' },
                  { id: 'gradient', label: 'Gradient' },
                ].map(item => (
                  <OptionBtn key={item.id} active={theme.sidebarColor === item.id} onClick={() => updateTheme({ sidebarColor: item.id as any })}>
                    {item.label}
                  </OptionBtn>
                ))}
              </div>
            </div>

            <Divider />

            {/* ── PRELOADER ──────────────────────────────── */}
            <div>
              <SectionLabel>Preloader</SectionLabel>
              <div className="grid grid-cols-2 gap-2">
                <OptionBtn active={theme.preloader === 'enable'} onClick={() => updateTheme({ preloader: 'enable' })}>Enable</OptionBtn>
                <OptionBtn active={theme.preloader === 'disable'} onClick={() => updateTheme({ preloader: 'disable' })}>Disable</OptionBtn>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-5 py-4 border-t border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] flex gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={resetTheme}
              className="flex-1 h-9 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f] text-[#495057] dark:text-[#ced4da] text-[12px] font-medium transition cursor-pointer flex items-center justify-center gap-1.5 hover:bg-[#f3f3f9] dark:hover:bg-[#31363c]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setIsCustomizerOpen(false)}
              className="flex-1 h-9 rounded text-white text-[12px] font-semibold transition cursor-pointer flex items-center justify-center gap-1.5"
              style={{ backgroundColor: p }}
            >
              <Check className="w-3.5 h-3.5" />
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
