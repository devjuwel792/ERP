import { useEffect, useState, useMemo } from 'react';
import screensData from '../../features/screens/screensCatalogData.json';

interface ScreenItem {
  id: number;
  catId: number;
  category: string;
  subCategory: string;
  name: string;
  route: string;
  description: string;
}

const productManagementScreens: ScreenItem[] = [
  {
    id: 99001,
    catId: 99,
    category: 'Product Management',
    subCategory: 'Catalog',
    name: 'Products & Catalog Matrix',
    route: '/product-management/products',
    description: 'Enterprise product catalog, SKU, stock levels, multi-currency pricing, and variants',
  },
  {
    id: 99002,
    catId: 99,
    category: 'Product Management',
    subCategory: 'Brands',
    name: 'Brand Management',
    route: '/product-management/brands',
    description: 'Manufacturer and supplier brand registry with logos, slugs, and status control',
  },
  {
    id: 99003,
    catId: 99,
    category: 'Product Management',
    subCategory: 'Taxonomy',
    name: 'Category Hierarchy',
    route: '/product-management/categories',
    description: 'Multi-level nested category trees, parent-child taxonomy, and image banners',
  },
  {
    id: 99004,
    catId: 99,
    category: 'Product Management',
    subCategory: 'Specifications',
    name: 'Attributes & Color Swatches',
    route: '/product-management/attributes',
    description: 'Dynamic product attributes, color hex values, sizes, and variant options',
  },
  {
    id: 99005,
    catId: 99,
    category: 'Product Management',
    subCategory: 'Inventory UOM',
    name: 'Units of Measure (UOM)',
    route: '/product-management/units',
    description: 'UOM conversion formulas (multiply/divide), base units, and packaging factors',
  },
];

const allScreens = [...productManagementScreens, ...(screensData as ScreenItem[])];

export function SearchPalette({
  onSelectScreen,
}: {
  onSelectScreen?: (screen: ScreenItem) => void;
}) {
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

  const results = useMemo(() => {
    if (!query.trim()) {
      // Default top suggestions across major domains
      return allScreens.slice(0, 10);
    }
    const q = query.toLowerCase().trim();
    return allScreens
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.route.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
      )
      .slice(0, 25);
  }, [query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
        <div className="p-3 border-b border-slate-200 flex items-center gap-2">
          <span className="text-slate-400 pl-1 text-sm">🔍</span>
          <input
            type="text"
            autoFocus
            placeholder="Search across all 1,250+ enterprise screens & routes (Ctrl+K)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full px-2 py-1.5 text-sm outline-none text-slate-800 placeholder-slate-400"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-xs text-slate-400 hover:text-slate-600 px-2 py-0.5"
            >
              Clear
            </button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto p-2 text-sm text-slate-600 divide-y divide-slate-100">
          {results.map((screen) => (
            <div
              key={screen.id}
              onClick={() => {
                if (onSelectScreen) onSelectScreen(screen);
                setIsOpen(false);
              }}
              className="p-2.5 hover:bg-indigo-50/60 rounded-lg cursor-pointer transition flex flex-col gap-0.5"
            >
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-800 text-xs flex items-center gap-1.5">
                  <span className="text-indigo-600 font-mono text-[11px] bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-100">
                    {screen.route}
                  </span>
                  <span>{screen.name}</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium whitespace-nowrap">
                  {screen.category.replace(' Screens', '')}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-1">
                {screen.description}
              </p>
            </div>
          ))}

          {results.length === 0 && (
            <div className="p-6 text-center text-xs text-slate-400">
              No screens found matching "{query}".
            </div>
          )}
        </div>

        <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between items-center">
          <span>
            Indexing <strong className="text-indigo-600">{allScreens.length} screens</strong> across 43 categories
          </span>
          <span>
            Press <kbd className="px-1.5 py-0.5 bg-slate-200 rounded text-slate-700 font-mono">Esc</kbd> to close
          </span>
        </div>
      </div>
    </div>
  );
}
