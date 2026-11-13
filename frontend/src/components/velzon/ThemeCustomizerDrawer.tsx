import React from 'react';
import { useTheme } from '../../context/ThemeContext';

export const ThemeCustomizerDrawer: React.FC = () => {
  const { theme, updateTheme, resetTheme, isCustomizerOpen, setIsCustomizerOpen } = useTheme();

  if (!isCustomizerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCustomizerOpen(false)}
      />

      {/* Drawer content */}
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-sm bg-white dark:bg-[#262a2f] border-l border-[#e9ebec] dark:border-[#2a2f34] shadow-2xl flex flex-col justify-between">
          {/* Header */}
          <div className="p-4 border-b border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between bg-[#f3f6f9] dark:bg-[#31363c]">
            <div>
              <h5 className="text-[15px] font-semibold text-[#495057] dark:text-[#ced4da] flex items-center gap-2">
                <span>ðŸŽ¨</span> Theme Customizer
              </h5>
              <p className="text-[11px] text-[#878a99] mt-0.5">
                Choose your layout, colors and navigation styles
              </p>
            </div>
            <button
              onClick={() => setIsCustomizerOpen(false)}
              className="w-7 h-7 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              âœ•
            </button>
          </div>

          {/* Body Settings */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5 text-[12px]">
            {/* Color Scheme */}
            <div>
              <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-2 uppercase tracking-wider text-[11px]">
                Color Scheme
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateTheme({ colorScheme: 'light' })}
                  className={`p-2.5 rounded border text-center transition cursor-pointer flex items-center justify-center gap-2 ${
                    theme.colorScheme === 'light'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  <span>â˜€ï¸</span> Light
                </button>
                <button
                  type="button"
                  onClick={() => updateTheme({ colorScheme: 'dark' })}
                  className={`p-2.5 rounded border text-center transition cursor-pointer flex items-center justify-center gap-2 ${
                    theme.colorScheme === 'dark'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  <span>ðŸŒ™</span> Dark
                </button>
              </div>
            </div>

            {/* Layout Type */}
            <div>
              <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-2 uppercase tracking-wider text-[11px]">
                Layout
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'vertical', label: 'Vertical' },
                  { id: 'horizontal', label: 'Horizontal' },
                  { id: 'twocolumn', label: 'Two Column' },
                  { id: 'semibox', label: 'Semi Box' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateTheme({ layout: item.id as any })}
                    className={`p-2 rounded border text-center transition cursor-pointer ${
                      theme.layout === item.id
                        ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                        : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Layout Width */}
            <div>
              <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-2 uppercase tracking-wider text-[11px]">
                Layout Width
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateTheme({ layoutWidth: 'fluid' })}
                  className={`p-2 rounded border text-center transition cursor-pointer ${
                    theme.layoutWidth === 'fluid'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  Fluid
                </button>
                <button
                  type="button"
                  onClick={() => updateTheme({ layoutWidth: 'boxed' })}
                  className={`p-2 rounded border text-center transition cursor-pointer ${
                    theme.layoutWidth === 'boxed'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  Boxed
                </button>
              </div>
            </div>

            {/* Layout Position */}
            <div>
              <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-2 uppercase tracking-wider text-[11px]">
                Layout Position
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateTheme({ layoutPosition: 'fixed' })}
                  className={`p-2 rounded border text-center transition cursor-pointer ${
                    theme.layoutPosition === 'fixed'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  Fixed
                </button>
                <button
                  type="button"
                  onClick={() => updateTheme({ layoutPosition: 'scrollable' })}
                  className={`p-2 rounded border text-center transition cursor-pointer ${
                    theme.layoutPosition === 'scrollable'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  Scrollable
                </button>
              </div>
            </div>

            {/* Topbar Color */}
            <div>
              <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-2 uppercase tracking-wider text-[11px]">
                Topbar Color
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateTheme({ topbarColor: 'light' })}
                  className={`p-2 rounded border text-center transition cursor-pointer ${
                    theme.topbarColor === 'light'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => updateTheme({ topbarColor: 'dark' })}
                  className={`p-2 rounded border text-center transition cursor-pointer ${
                    theme.topbarColor === 'dark'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  Dark
                </button>
              </div>
            </div>

            {/* Sidebar Size */}
            <div>
              <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-2 uppercase tracking-wider text-[11px]">
                Sidebar Size
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'default', label: 'Default' },
                  { id: 'compact', label: 'Compact' },
                  { id: 'icon', label: 'Icon View' },
                  { id: 'hover', label: 'Hover View' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateTheme({ sidebarSize: item.id as any })}
                    className={`p-2 rounded border text-center transition cursor-pointer ${
                      theme.sidebarSize === item.id
                        ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                        : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sidebar View */}
            <div>
              <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-2 uppercase tracking-wider text-[11px]">
                Sidebar View
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateTheme({ sidebarView: 'default' })}
                  className={`p-2 rounded border text-center transition cursor-pointer ${
                    theme.sidebarView === 'default'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  Default
                </button>
                <button
                  type="button"
                  onClick={() => updateTheme({ sidebarView: 'detached' })}
                  className={`p-2 rounded border text-center transition cursor-pointer ${
                    theme.sidebarView === 'detached'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  Detached
                </button>
              </div>
            </div>

            {/* Sidebar Color */}
            <div>
              <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-2 uppercase tracking-wider text-[11px]">
                Sidebar Color
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'light', label: 'Light' },
                  { id: 'dark', label: 'Dark (#4b38b3)' },
                  { id: 'gradient', label: 'Gradient' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateTheme({ sidebarColor: item.id as any })}
                    className={`p-2 rounded border text-center transition cursor-pointer text-[11px] ${
                      theme.sidebarColor === item.id
                        ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                        : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Preloader */}
            <div>
              <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-2 uppercase tracking-wider text-[11px]">
                Preloader
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateTheme({ preloader: 'enable' })}
                  className={`p-2 rounded border text-center transition cursor-pointer ${
                    theme.preloader === 'enable'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  Enable
                </button>
                <button
                  type="button"
                  onClick={() => updateTheme({ preloader: 'disable' })}
                  className={`p-2 rounded border text-center transition cursor-pointer ${
                    theme.preloader === 'disable'
                      ? 'border-[#4b38b3] bg-[rgba(75,56,179,0.08)] text-[#4b38b3] font-semibold'
                      : 'border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]'
                  }`}
                >
                  Disable
                </button>
              </div>
            </div>
          </div>

          {/* Footer with Reset */}
          <div className="p-4 border-t border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] flex gap-2">
            <button
              type="button"
              onClick={resetTheme}
              className="flex-1 h-9 rounded bg-[#f06548] hover:bg-[#cc563d] text-white text-[12px] font-medium transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>â†º</span> Reset to Default
            </button>
            <button
              type="button"
              onClick={() => setIsCustomizerOpen(false)}
              className="px-4 h-9 rounded bg-[#4b38b3] hover:bg-[#3a2c9e] text-white text-[12px] font-medium transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

