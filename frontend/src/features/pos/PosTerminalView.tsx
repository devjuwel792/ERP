import { useState } from 'react';

interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

const posProducts = [
  { id: '1', name: 'Dell Precision Workstation', price: 115000 },
  { id: '2', name: 'Ergonomic Mesh Chair', price: 18500 },
  { id: '3', name: 'Cat6 Industrial Cable 305M', price: 21000 },
  { id: '4', name: 'Wireless Barcode Scanner', price: 4500 }
];

export function PosTerminalView() {
  const [cart, setCart] = useState<CartItem[]>([
    { id: '2', name: 'Ergonomic Mesh Chair', price: 18500, qty: 1 }
  ]);

  const addToCart = (p: typeof posProducts[0]) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === p.id);
      if (existing) {
        return prev.map(item => item.id === p.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { id: p.id, name: p.name, price: p.price, qty: 1 }];
    });
  };

  const subTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = subTotal * 0.05; // 5% VAT
  const total = subTotal + tax;

  return (
    <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b pb-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Retail & Point of Sale (POS) — Section 13</h3>
          <p className="text-xs text-slate-500">Terminal: Gulshan Counter 01 (POS-01) | Cashier: Super Admin</p>
        </div>
        <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
          Shift Open
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left 2 Cols: Product Grid */}
        <div className="md:col-span-2 space-y-3">
          <input 
            type="text" 
            placeholder="Scan barcode or search product..." 
            className="w-full px-3 py-2 border rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
          />
          <div className="grid grid-cols-2 gap-3">
            {posProducts.map(p => (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                className="p-3 text-left border rounded hover:border-blue-500 hover:shadow-xs transition bg-slate-50"
              >
                <div className="font-semibold text-sm text-slate-800">{p.name}</div>
                <div className="text-xs text-blue-600 font-bold mt-1">৳ {p.price.toLocaleString()}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Right Col: Register Cart */}
        <div className="border rounded-lg p-4 bg-slate-50 flex flex-col justify-between space-y-4">
          <div>
            <h4 className="font-bold text-sm text-slate-800 border-b pb-2">Active Cart</h4>
            <div className="divide-y divide-slate-200 mt-2 max-h-48 overflow-y-auto">
              {cart.map(item => (
                <div key={item.id} className="py-2 flex justify-between text-xs">
                  <div>
                    <span className="font-medium text-slate-800">{item.name}</span>
                    <span className="text-slate-500 block">x{item.qty}</span>
                  </div>
                  <span className="font-semibold text-slate-800">৳ {(item.price * item.qty).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t pt-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span>৳ {subTotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>VAT (5%):</span>
              <span>৳ {tax.toLocaleString()}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-slate-900 pt-1 border-t">
              <span>Payable:</span>
              <span className="text-blue-600">৳ {total.toLocaleString()}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-3">
              <button className="w-full py-2 bg-emerald-600 text-white font-bold rounded text-xs hover:bg-emerald-700">
                Cash
              </button>
              <button className="w-full py-2 bg-pink-600 text-white font-bold rounded text-xs hover:bg-pink-700">
                bKash / MFS
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

