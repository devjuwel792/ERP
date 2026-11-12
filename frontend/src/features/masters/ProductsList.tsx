import { DataTable } from '../../components/data-table/DataTable';
import { type ColumnDef } from '@tanstack/react-table';

export interface ProductItem {
  id: string;
  code: string;
  sku: string;
  name: string;
  purchasePrice: number;
  salePrice: number;
  minStock: number;
  status: string;
}

const sampleProducts: ProductItem[] = [
  { id: '1', code: 'PRD-LPT-01', sku: 'SKU-DELL-5520', name: 'Dell Precision Core-i7 Workstation', purchasePrice: 85000, salePrice: 115000, minStock: 5, status: 'Active' },
  { id: '2', code: 'PRD-CHR-02', sku: 'SKU-ERGO-001', name: 'Ergonomic Executive Mesh Chair', purchasePrice: 12000, salePrice: 18500, minStock: 10, status: 'Active' },
  { id: '3', code: 'PRD-CAB-03', sku: 'SKU-CAT6-1000', name: 'Schneider Cat6 Industrial Cable 305M', purchasePrice: 14500, salePrice: 21000, minStock: 15, status: 'Active' }
];

const columns: ColumnDef<ProductItem>[] = [
  { accessorKey: 'code', header: 'Item Code' },
  { accessorKey: 'sku', header: 'SKU' },
  { accessorKey: 'name', header: 'Product Name' },
  { 
    accessorKey: 'purchasePrice', 
    header: 'Purchase Price',
    cell: ({ row }) => `৳ ${row.original.purchasePrice.toLocaleString()}`
  },
  { 
    accessorKey: 'salePrice', 
    header: 'Sale Price',
    cell: ({ row }) => `৳ ${row.original.salePrice.toLocaleString()}`
  },
  { accessorKey: 'minStock', header: 'Min Stock' },
  { 
    accessorKey: 'status', 
    header: 'Status',
    cell: ({ row }) => (
      <span className="px-2 py-0.5 rounded text-xs bg-emerald-100 text-emerald-800 font-medium">
        {row.original.status}
      </span>
    )
  }
];

export function ProductsList() {
  return (
    <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-xs space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Master Product Catalog (Section 4)</h3>
          <p className="text-xs text-slate-500">Universal Item master with dual UOM, SKU barcodes, and pricing tiers</p>
        </div>
        <button className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded hover:bg-blue-700">
          + Add Product
        </button>
      </div>
      <DataTable columns={columns} data={sampleProducts} />
    </div>
  );
}

