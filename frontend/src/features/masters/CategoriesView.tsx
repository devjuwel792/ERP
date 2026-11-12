import { useState } from 'react';

export interface CategoryItem {
  id: string;
  name: string;
  code: string;
  parentCategory: string;
  itemCount: number;
  vatRate: number;
}

const initialCategories: CategoryItem[] = [
  { id: '1', name: 'Workstations & Laptops', code: 'CAT-IT-01', parentCategory: 'Hardware & IT', itemCount: 42, vatRate: 5 },
  { id: '2', name: 'Ergonomic Office Furniture', code: 'CAT-FUR-02', parentCategory: 'General Equipment', itemCount: 28, vatRate: 7.5 },
  { id: '3', name: 'Network Infrastructure & Cables', code: 'CAT-NET-03', parentCategory: 'Electrical & Net', itemCount: 65, vatRate: 5 },
  { id: '4', name: 'Industrial Power Supplies & UPS', code: 'CAT-PWR-04', parentCategory: 'Electrical & Net', itemCount: 19, vatRate: 15 },
];

export function CategoriesView() {
  const [categories] = useState<CategoryItem[]>(initialCategories);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🏷️</span> Item & Product Categories
          </h3>
          <p className="text-xs text-slate-400">Category tax classes, default COA general ledger mappings, and stock groupings</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Add Category
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {categories.map(c => (
          <div key={c.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="font-bold text-slate-900 dark:text-white">{c.name}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Code: {c.code} • Parent: {c.parentCategory} • Default VAT: {c.vatRate}%
              </div>
            </div>
            <span className="font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-xl">
              {c.itemCount} SKUs
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

