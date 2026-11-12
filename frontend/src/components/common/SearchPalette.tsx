import { useEffect, useState } from 'react';

export function SearchPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white rounded-lg shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-3 border-b border-slate-200">
          <input
            type="text"
            autoFocus
            placeholder="Type a command, search menu, or customer (Ctrl+K)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full px-3 py-2 text-sm outline-none text-slate-800 placeholder-slate-400"
          />
        </div>
        <div className="max-h-60 overflow-y-auto p-2 text-sm text-slate-600">
          <div className="px-3 py-2 hover:bg-slate-100 rounded cursor-pointer flex justify-between">
            <span className="font-medium text-slate-800">📊 Executive Dashboard</span>
            <span className="text-xs text-slate-400">Section 1</span>
          </div>
          <div className="px-3 py-2 hover:bg-slate-100 rounded cursor-pointer flex justify-between">
            <span className="font-medium text-slate-800">🏢 Organization & Branches</span>
            <span className="text-xs text-slate-400">Section 2</span>
          </div>
          <div className="px-3 py-2 hover:bg-slate-100 rounded cursor-pointer flex justify-between">
            <span className="font-medium text-slate-800">📦 Master Product Catalog</span>
            <span className="text-xs text-slate-400">Section 4</span>
          </div>
          <div className="px-3 py-2 hover:bg-slate-100 rounded cursor-pointer flex justify-between">
            <span className="font-medium text-slate-800">📒 Chart of Accounts & General Ledger</span>
            <span className="text-xs text-slate-400">Section 5</span>
          </div>
          <div className="px-3 py-2 hover:bg-slate-100 rounded cursor-pointer flex justify-between">
            <span className="font-medium text-slate-800">🛒 Retail Point of Sale (POS)</span>
            <span className="text-xs text-slate-400">Section 13</span>
          </div>
          <div className="px-3 py-2 hover:bg-slate-100 rounded cursor-pointer flex justify-between">
            <span className="font-medium text-slate-800">📈 Sales Orders & Distribution</span>
            <span className="text-xs text-slate-400">Section 10</span>
          </div>
          <div className="px-3 py-2 hover:bg-slate-100 rounded cursor-pointer flex justify-between">
            <span className="font-medium text-slate-800">🚚 Procurement & Purchase Orders</span>
            <span className="text-xs text-slate-400">Section 7</span>
          </div>
          <div className="px-3 py-2 hover:bg-slate-100 rounded cursor-pointer flex justify-between">
            <span className="font-medium text-slate-800">🏭 Inventory & Warehouse Locations</span>
            <span className="text-xs text-slate-400">Section 8 & 9</span>
          </div>
          <div className="px-3 py-2 hover:bg-slate-100 rounded cursor-pointer flex justify-between">
            <span className="font-medium text-slate-800">🎯 CRM Leads & Pipelines</span>
            <span className="text-xs text-slate-400">Section 11</span>
          </div>
        </div>
        <div className="p-2 bg-slate-50 border-t border-slate-100 text-xs text-slate-400 text-right">
          Press <kbd className="px-1.5 py-0.5 bg-slate-200 rounded text-slate-600">Esc</kbd> to close
        </div>
      </div>
    </div>
  );
}

