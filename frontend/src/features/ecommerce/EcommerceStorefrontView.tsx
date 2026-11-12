import { useState, useMemo } from 'react';
import { useGetEcommerceOrdersQuery, useUpdateEcommerceOrderStatusMutation } from './ecommerceApi';

export interface StoreOrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  channel: 'Shopify Store' | 'Daraz Marketplace' | 'WooCommerce' | 'Direct Web';
  itemsCount: number;
  totalAmount: number;
  paymentStatus: 'Paid' | 'COD' | 'Pending';
  fulfillmentStatus: 'Unfulfilled' | 'Packed' | 'Shipped' | 'Delivered';
  orderDate: string;
}

const initialOrders: StoreOrderItem[] = [
  { id: '1', orderNumber: 'WEB-9821', customerName: 'Fahim Morshed', channel: 'Shopify Store', itemsCount: 3, totalAmount: 48500, paymentStatus: 'Paid', fulfillmentStatus: 'Shipped', orderDate: 'Today, 10:24 AM' },
  { id: '2', orderNumber: 'WEB-9822', customerName: 'Nusrat Jahan', channel: 'Direct Web', itemsCount: 1, totalAmount: 18500, paymentStatus: 'COD', fulfillmentStatus: 'Unfulfilled', orderDate: 'Today, 11:15 AM' },
  { id: '3', orderNumber: 'WEB-9823', customerName: 'Kamal Hossain', channel: 'Daraz Marketplace', itemsCount: 5, totalAmount: 112000, paymentStatus: 'Paid', fulfillmentStatus: 'Packed', orderDate: 'Yesterday' },
  { id: '4', orderNumber: 'WEB-9824', customerName: 'Sadia Afroz', channel: 'WooCommerce', itemsCount: 2, totalAmount: 32000, paymentStatus: 'Paid', fulfillmentStatus: 'Delivered', orderDate: '2 days ago' },
];

export function EcommerceStorefrontView() {
  const { data: remoteOrders } = useGetEcommerceOrdersQuery();
  const [updateStatus] = useUpdateEcommerceOrderStatusMutation();

  const [orders, setOrders] = useState<StoreOrderItem[]>(initialOrders);
  const [search, setSearch] = useState('');
  const [selectedChannel, setSelectedChannel] = useState('All');

  const displayList = useMemo(() => {
    if (remoteOrders && remoteOrders.length > 0) {
      return remoteOrders.map(ro => ({
        id: ro.id,
        orderNumber: ro.orderNumber,
        customerName: ro.customerName,
        channel: (ro.channel as any) || 'Shopify Store',
        itemsCount: ro.itemsCount || 1,
        totalAmount: ro.totalAmount || 0,
        paymentStatus: (ro.paymentStatus as any) || 'Paid',
        fulfillmentStatus: (ro.fulfillmentStatus as any) || 'Unfulfilled',
        orderDate: ro.orderDate ? ro.orderDate.split('T')[0] : 'Today',
      }));
    }
    return orders;
  }, [remoteOrders, orders]);

  const filtered = displayList.filter((o) => {
    const matchesSearch = o.orderNumber.toLowerCase().includes(search.toLowerCase()) || o.customerName.toLowerCase().includes(search.toLowerCase());
    const matchesChannel = selectedChannel === 'All' || o.channel === selectedChannel;
    return matchesSearch && matchesChannel;
  });

  const handleAdvanceFulfillment = async (id: string) => {
    const item = displayList.find(o => o.id === id);
    const next: StoreOrderItem['fulfillmentStatus'] =
      item?.fulfillmentStatus === 'Unfulfilled'
        ? 'Packed'
        : item?.fulfillmentStatus === 'Packed'
        ? 'Shipped'
        : item?.fulfillmentStatus === 'Shipped'
        ? 'Delivered'
        : 'Unfulfilled';

    try {
      await updateStatus({ id, fulfillmentStatus: next }).unwrap();
    } catch {
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, fulfillmentStatus: next } : o))
      );
    }
  };

  const handleCancelOrder = (id: string) => {
    if (window.confirm('Cancel and refund this e-commerce order?')) {
      setOrders((prev) => prev.filter((o) => o.id !== id));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span>🌐</span> Omnichannel E-commerce & Storefront (Category 16)
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              Multi-Channel Sync
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Synchronized web orders, marketplace inventory buffers, and courier fulfillment dispatch
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
        <input
          type="text"
          placeholder="Search by order # or customer name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none"
        />

        <div className="flex items-center gap-1.5 text-xs overflow-x-auto">
          {['All', 'Shopify Store', 'Direct Web', 'Daraz Marketplace', 'WooCommerce'].map((c) => (
            <button
              key={c}
              onClick={() => setSelectedChannel(c)}
              className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer shrink-0 ${
                selectedChannel === c
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold">
              <th className="py-2.5 px-3">Order # & Date</th>
              <th className="py-2.5 px-3">Channel Source</th>
              <th className="py-2.5 px-3">Customer</th>
              <th className="py-2.5 px-3">Items</th>
              <th className="py-2.5 px-3">Total (BDT)</th>
              <th className="py-2.5 px-3">Payment</th>
              <th className="py-2.5 px-3">Fulfillment Status</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="py-3 px-3">
                  <div className="font-bold text-slate-900 dark:text-white">{o.orderNumber}</div>
                  <div className="text-[11px] text-slate-400">{o.orderDate}</div>
                </td>
                <td className="py-3 px-3 font-semibold text-slate-600 dark:text-slate-400">
                  {o.channel}
                </td>
                <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                  {o.customerName}
                </td>
                <td className="py-3 px-3 text-slate-500">{o.itemsCount} Items</td>
                <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                  ৳ {o.totalAmount.toLocaleString()}
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      o.paymentStatus === 'Paid'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    ● {o.paymentStatus}
                  </span>
                </td>
                <td className="py-3 px-3">
                  <button
                    onClick={() => handleAdvanceFulfillment(o.id)}
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 cursor-pointer hover:bg-blue-200 transition"
                    title="Click to advance fulfillment stage"
                  >
                    📦 {o.fulfillmentStatus} →
                  </button>
                </td>
                <td className="py-3 px-3 text-right">
                  <button
                    onClick={() => handleCancelOrder(o.id)}
                    className="p-1 px-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
