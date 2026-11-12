import { DataTable } from '../../components/data-table/DataTable';
import { type ColumnDef } from '@tanstack/react-table';

export interface SalesOrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  orderDate: string;
  totalAmount: number;
  status: string;
}

const sampleSalesOrders: SalesOrderItem[] = [
  { id: '1', orderNumber: 'SO-2026-0001', customerName: 'Apex Technologies Corp', orderDate: '2026-11-12', totalAmount: 345000, status: 'Confirmed' },
  { id: '2', orderNumber: 'SO-2026-0002', customerName: 'Dhaka Bank Ltd HQ', orderDate: '2026-11-11', totalAmount: 185000, status: 'Processing' },
  { id: '3', orderNumber: 'SO-2026-0003', customerName: 'Chittagong Port Authority', orderDate: '2026-11-10', totalAmount: 520000, status: 'Delivered' }
];

const columns: ColumnDef<SalesOrderItem>[] = [
  { accessorKey: 'orderNumber', header: 'SO Number' },
  { accessorKey: 'customerName', header: 'Customer' },
  { accessorKey: 'orderDate', header: 'Date' },
  { 
    accessorKey: 'totalAmount', 
    header: 'Total Amount',
    cell: ({ row }) => `৳ ${row.original.totalAmount.toLocaleString()}`
  },
  { 
    accessorKey: 'status', 
    header: 'Status',
    cell: ({ row }) => {
      const s = row.original.status;
      const color = s === 'Delivered' ? 'bg-green-100 text-green-800' : s === 'Confirmed' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800';
      return <span className={`px-2 py-0.5 rounded text-xs font-medium ${color}`}>{s}</span>;
    }
  }
];

export function SalesOrdersList() {
  return (
    <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-xs space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Sales & Order Management (Section 10)</h3>
          <p className="text-xs text-slate-500">Order-to-cash pipeline, automated allocation, delivery tracking</p>
        </div>
        <button className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded hover:bg-emerald-700">
          + New Sales Order
        </button>
      </div>
      <DataTable columns={columns} data={sampleSalesOrders} />
    </div>
  );
}

