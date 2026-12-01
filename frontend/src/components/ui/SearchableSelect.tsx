import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronDown, Check, X } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface SearchableSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string, selectedOption?: SelectOption) => void;
  onSearchChange?: (searchTerm: string) => void;
  isLoading?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  label?: string;
  required?: boolean;
  searchable?: boolean;
  error?: string;
  disabled?: boolean;
  isClearable?: boolean;
  size?: 'sm' | 'md';
  className?: string;
  id?: string;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  onSearchChange,
  isLoading = false,
  placeholder = 'Select an option...',
  searchPlaceholder = 'Search...',
  label,
  required = false,
  searchable = true,
  error,
  disabled = false,
  isClearable = false,
  size = 'md',
  className = '',
  id,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [cachedSelected, setCachedSelected] = useState<SelectOption | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 220,
  });

  const updateMenuPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const width = Math.max(rect.width, 200);
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedMenuHeight = 290;
    const openUpward = spaceBelow < estimatedMenuHeight && rect.top > spaceBelow;
    const top = openUpward
      ? Math.max(8, rect.top - Math.min(estimatedMenuHeight, rect.top - 8) - 4)
      : rect.bottom + 4;
    const left = Math.min(rect.left, Math.max(8, window.innerWidth - width - 8));
    setMenuPos({ top, left, width });
  }, []);

  const selectedOption = useMemo(() => {
    const found = options.find((opt) => opt.value === value);
    if (found) return found;
    if (cachedSelected && cachedSelected.value === value) return cachedSelected;
    return null;
  }, [options, value, cachedSelected]);

  useEffect(() => {
    const found = options.find((opt) => opt.value === value);
    if (found) setCachedSelected(found);
    else if (!value) setCachedSelected(null);
  }, [options, value]);

  // Debounced server-side database search when onSearchChange is provided
  useEffect(() => {
    if (!onSearchChange) return;
    const timer = setTimeout(() => {
      onSearchChange(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search, onSearchChange]);

  const filteredOptions = useMemo(() => {
    // When onSearchChange is provided, filtering is performed 100% by the database
    if (onSearchChange) return options;
    if (!search.trim()) return options;
    const q = search.toLowerCase();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
    );
  }, [options, search, onSearchChange]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [search, isOpen]);

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      const inContainer = containerRef.current && containerRef.current.contains(target);
      const inMenu = menuRef.current && menuRef.current.contains(target);
      if (!inContainer && !inMenu) {
        setIsOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Position menu & focus search input on open
  useEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();
    if (inputRef.current) {
      inputRef.current.focus();
    }
    const handleReposition = () => updateMenuPosition();
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [isOpen, updateMenuPosition]);

  const handleSelect = (opt: SelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value, opt);
    setIsOpen(false);
    setSearch('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setSearch('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        if (!disabled) setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setSearch('');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredOptions[highlightedIndex];
      if (target && !target.disabled) {
        handleSelect(target);
      }
    }
  };

  const sizeClasses =
    size === 'sm'
      ? 'min-h-[34px] px-3 py-1.5 text-xs rounded-lg'
      : 'min-h-[38px] px-3 py-2 text-xs rounded-lg';

  return (
    <div className={`relative w-full ${className}`} ref={containerRef} onKeyDown={handleKeyDown}>
      {label && (
        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {/* Trigger Button */}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full ${sizeClasses} border flex items-center justify-between transition-all cursor-pointer select-none text-left ${
          disabled
            ? 'bg-gray-100 dark:bg-[#1a1d21] opacity-50 cursor-not-allowed border-gray-200 dark:border-[#2a2f34]'
            : error
            ? 'border-rose-500 bg-white dark:bg-[#1f2226] focus:ring-2 focus:ring-rose-500/20'
            : isOpen
            ? 'border-[var(--color-primary,#4a37b3)] ring-2 ring-[var(--color-primary,#4a37b3)]/20 bg-white dark:bg-[#1f2226]'
            : 'border-slate-300 dark:border-[#2a2f34] bg-white dark:bg-[#1f2226] hover:border-slate-400 dark:hover:border-[#383e45]'
        }`}
      >
        <div className="flex items-center gap-2 overflow-hidden flex-1 mr-1">
          {selectedOption ? (
            <div className="flex items-center gap-1.5 truncate">
              {selectedOption.icon}
              <span className="font-medium text-slate-800 dark:text-[#ced4da] truncate">
                {selectedOption.label}
              </span>
              {selectedOption.sublabel && (
                <span className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                  ({selectedOption.sublabel})
                </span>
              )}
            </div>
          ) : (
            <span className="text-slate-400 dark:text-slate-500 truncate">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 text-slate-400">
          {isClearable && selectedOption && !disabled && (
            <span
              onClick={handleClear}
              className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-[#31363c] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              title="Clear selection"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-[var(--color-primary,#4a37b3)]' : ''
            }`}
          />
        </div>
      </button>

      {error && <p className="mt-1 text-xs text-rose-500 font-medium">{error}</p>}

      {/* Dropdown Menu Popup (Portal to escape overflow-hidden/overflow-x-auto containers) */}
      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              zIndex: 9999,
            }}
            onKeyDown={handleKeyDown}
            className="bg-white dark:bg-[#262a2f] border border-slate-200 dark:border-[#2a2f34] rounded-lg shadow-2xl overflow-hidden"
          >
          {/* Search Header */}
          {searchable && (
            <div className="p-1.5 border-b border-slate-100 dark:border-[#2a2f34] bg-slate-50 dark:bg-[#1f2226]">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  ref={inputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-white dark:bg-[#262a2f] border border-slate-200 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[var(--color-primary,#4a37b3)]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto p-1 space-y-0.5 text-xs">
            {isLoading ? (
              <div className="py-5 text-center text-slate-400 dark:text-slate-500">
                <p className="text-xs">Searching database...</p>
              </div>
            ) : filteredOptions.length === 0 ? (
              <div className="py-5 text-center text-slate-400 dark:text-slate-500">
                <p className="text-xs">No options found</p>
                {search && (
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    No results matching &ldquo;{search}&rdquo;
                  </p>
                )}
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <div
                    key={opt.value}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelect(opt)}
                    className={`px-2.5 py-1.5 rounded cursor-pointer flex items-center justify-between transition-colors select-none ${
                      opt.disabled
                        ? 'opacity-40 cursor-not-allowed text-slate-400'
                        : isSelected
                        ? 'bg-[var(--color-primary,#4a37b3)] text-white font-semibold'
                        : isHighlighted
                        ? 'bg-[var(--color-primary-soft,rgba(74,55,179,0.12))] text-[var(--color-primary,#4a37b3)] dark:text-white'
                        : 'text-slate-700 dark:text-[#ced4da] hover:bg-slate-100 dark:hover:bg-[#31363c]'
                    }`}
                  >
                    <div className="flex items-center gap-2 overflow-hidden flex-1">
                      {opt.icon}
                      <div className="truncate">
                        <span className="block truncate">{opt.label}</span>
                        {opt.sublabel && (
                          <span
                            className={`text-[10px] block truncate ${
                              isSelected ? 'text-white/80' : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {opt.sublabel}
                          </span>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-white shrink-0 ml-2" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>,
          document.body
        )}
    </div>
  );
};
