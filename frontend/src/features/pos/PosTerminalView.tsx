import { useState } from 'react';

interface PosProduct {
  id: string;
  name: string;
  category: 'Hardware' | 'Accessories' | 'Office' | 'Network';
  price: number;
  barcode: string;
  stock: number;
}

interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

interface CompletedSale {
  saleId: string;
  date: string;
  items: CartItem[];
  subTotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: 'Cash' | 'bKash / MFS' | 'Card';
  tenderAmount: number;
  changeAmount: number;
}

const posCatalog: PosProduct[] = [
  { id: '1', name: 'Dell Precision Workstation', category: 'Hardware', price: 115000, barcode: '8901001', stock: 14 },
  { id: '2', name: 'Ergonomic Mesh Chair', category: 'Office', price: 18500, barcode: '8901002', stock: 8 },
  { id: '3', name: 'Cat6 Industrial Cable 305M', category: 'Network', price: 21000, barcode: '8901003', stock: 42 },
  { id: '4', name: 'Wireless 2D Barcode Scanner', category: 'Accessories', price: 4500, barcode: '8901004', stock: 19 },
  { id: '5', name: 'APC Smart-UPS 3000VA', category: 'Hardware', price: 89000, barcode: '8901005', stock: 4 },
  { id: '6', name: 'Logitech MX Master 3S Mouse', category: 'Accessories', price: 11500, barcode: '8901006', stock: 25 },
  { id: '7', name: 'Thermal POS Receipt Roll (10 Pack)', category: 'Office', price: 1200, barcode: '8901007', stock: 50 },
  { id: '8', name: 'Cisco Gigabit 24-Port Switch', category: 'Network', price: 38000, barcode: '8901008', stock: 12 },
];

export function PosTerminalView() {
  const [cart, setCart] = useState<CartItem[]>([
    { id: '2', name: 'Ergonomic Mesh Chair', price: 18500, qty: 1 },
    { id: '4', name: 'Wireless 2D Barcode Scanner', price: 4500, qty: 2 },
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [tenderCash, setTenderCash] = useState<string>('');
  const [completedSale, setCompletedSale] = useState<CompletedSale | null>(null);

  const filteredCatalog = posCatalog.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.barcode.includes(searchQuery);
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const addToCart = (product: PosProduct) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { id: product.id, name: product.name, price: product.price, qty: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: Math.max(0, item.qty + delta) } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountPercent(0);
    setTenderCash('');
  };

  const subTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discountAmount = Math.round((subTotal * discountPercent) / 100);
  const taxableAmount = subTotal - discountAmount;
  const tax = Math.round(taxableAmount * 0.05); // 5% VAT
  const totalPayable = taxableAmount + tax;

  const handleCheckout = (method: 'Cash' | 'bKash / MFS' | 'Card') => {
    if (cart.length === 0) return;

    const tender =
      method === 'Cash'
        ? parseFloat(tenderCash) || totalPayable
        : totalPayable;
    const change = Math.max(0, tender - totalPayable);

    const sale: CompletedSale = {
      saleId: `POS-TX-${Date.now().toString().slice(-6)}`,
      date: new Date().toLocaleString(),
      items: [...cart],
      subTotal,
      discount: discountAmount,
      tax,
      total: totalPayable,
      paymentMethod: method,
      tenderAmount: tender,
      changeAmount: change,
    };

    setCompletedSale(sale);
    clearCart();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🛒</span>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Retail Point of Sale (POS) — Section 13
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Terminal: Gulshan Counter 01 (POS-01) | Cashier: Super Admin | Branch: Primary Dhaka HQ
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold rounded-full border border-emerald-300 dark:border-emerald-800 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Shift Open (Active)
          </span>
        </div>
      </div>

      {/* POS Grid: Left catalog (2 cols), Right register cart (1 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Product Catalog Grid */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search & Category Pills */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-3 shadow-xs">
            <div className="relative">
              <input
                type="text"
                placeholder="Scan barcode or search product by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3.5 py-2.5 pl-10 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 transition"
              />
              <span className="absolute left-3.5 top-3 text-xs text-slate-400">🔍</span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1">
              {['All', 'Hardware', 'Accessories', 'Office', 'Network'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl font-medium transition cursor-pointer shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-emerald-600 text-white font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredCatalog.map((product) => (
              <button
                key={product.id}
                onClick={() => addToCart(product)}
                className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500 hover:shadow-md transition text-left cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                      {product.category}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Stock: {product.stock}
                    </span>
                  </div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white mt-2 group-hover:text-emerald-600 transition">
                    {product.name}
                  </h4>
                </div>

                <div className="mt-3 flex justify-between items-center border-t border-slate-100 dark:border-slate-800 pt-2">
                  <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                    ৳ {product.price.toLocaleString()}
                  </span>
                  <span className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center text-xs font-bold group-hover:bg-emerald-600 group-hover:text-white transition">
                    ＋
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Active POS Cart */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>Active Register Cart</span>
                <span className="text-xs px-2 py-0.2 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                  {cart.reduce((sum, i) => sum + i.qty, 0)} items
                </span>
              </h3>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-rose-600 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {/* Cart Items List */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto mt-2 space-y-1">
              {cart.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  Cart is empty. Click items on the left or scan barcode.
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="py-2.5 flex justify-between items-center text-xs">
                    <div className="flex-1 pr-2">
                      <div className="font-bold text-slate-800 dark:text-slate-200 truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        ৳ {item.price.toLocaleString()} each
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Qty adjustments */}
                      <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                        <button
                          onClick={() => updateQty(item.id, -1)}
                          className="px-2 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                        >
                          -
                        </button>
                        <span className="px-2 font-bold text-slate-800 dark:text-white">
                          {item.qty}
                        </span>
                        <button
                          onClick={() => updateQty(item.id, 1)}
                          className="px-2 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                        >
                          +
                        </button>
                      </div>

                      <span className="font-bold text-slate-900 dark:text-white min-w-[70px] text-right">
                        ৳ {(item.price * item.qty).toLocaleString()}
                      </span>

                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-slate-400 hover:text-rose-600 ml-1 cursor-pointer"
                        title="Remove item"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pricing Calculation Summary */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Gross Subtotal:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                ৳ {subTotal.toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between items-center text-slate-500">
              <span className="flex items-center gap-1.5">
                <span>Special Discount:</span>
                <select
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(parseInt(e.target.value) || 0)}
                  className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]"
                >
                  <option value={0}>0%</option>
                  <option value={5}>5%</option>
                  <option value={10}>10%</option>
                  <option value={15}>15%</option>
                </select>
              </span>
              <span className="text-emerald-600 font-semibold">- ৳ {discountAmount.toLocaleString()}</span>
            </div>

            <div className="flex justify-between text-slate-500">
              <span>VAT / Sales Tax (5%):</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                ৳ {tax.toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between items-center text-slate-900 dark:text-white font-black text-base pt-2 border-t border-slate-200 dark:border-slate-700">
              <span>Total Payable:</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-lg">
                ৳ {totalPayable.toLocaleString()}
              </span>
            </div>

            {/* Quick Cash Tender input */}
            <div className="pt-2">
              <label className="text-[11px] font-bold text-slate-500 block mb-1">
                Tendered Cash (Optional for change calculation):
              </label>
              <input
                type="number"
                placeholder={`e.g. ${totalPayable}`}
                value={tenderCash}
                onChange={(e) => setTenderCash(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>

            {/* Checkout Action Buttons */}
            <div className="grid grid-cols-3 gap-2 pt-2">
              <button
                disabled={cart.length === 0}
                onClick={() => handleCheckout('Cash')}
                className="py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-sm shadow-emerald-600/20 transition cursor-pointer"
              >
                💵 Cash
              </button>
              <button
                disabled={cart.length === 0}
                onClick={() => handleCheckout('bKash / MFS')}
                className="py-2.5 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-sm shadow-pink-600/20 transition cursor-pointer"
              >
                📱 bKash / MFS
              </button>
              <button
                disabled={cart.length === 0}
                onClick={() => handleCheckout('Card')}
                className="py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-sm shadow-indigo-600/20 transition cursor-pointer"
              >
                💳 Card
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* COMPLETED SALE RECEIPT MODAL */}
      {completedSale && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 font-mono text-xs">
            <div className="text-center border-b border-dashed border-slate-200 dark:border-slate-700 pb-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
                Horizon Retail Store
              </h3>
              <p className="text-[11px] text-slate-400">Gulshan-1 Avenue, Dhaka-1212</p>
              <p className="text-[10px] text-slate-400 mt-1">VAT Reg: 002391024-0102</p>
            </div>

            <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Invoice:</span>
                <span className="font-bold text-slate-900 dark:text-white">{completedSale.saleId}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{completedSale.date}</span>
              </div>
              <div className="flex justify-between">
                <span>Payment:</span>
                <span className="font-bold text-emerald-600">{completedSale.paymentMethod}</span>
              </div>
            </div>

            {/* Items */}
            <div className="border-t border-b border-dashed border-slate-200 dark:border-slate-700 py-2 space-y-1.5">
              {completedSale.items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span className="truncate max-w-[170px]">
                    {item.name} x{item.qty}
                  </span>
                  <span>৳ {(item.price * item.qty).toLocaleString()}</span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal:</span>
                <span>৳ {completedSale.subTotal.toLocaleString()}</span>
              </div>
              {completedSale.discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount:</span>
                  <span>- ৳ {completedSale.discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500">
                <span>VAT (5%):</span>
                <span>৳ {completedSale.tax.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-slate-700">
                <span>NET TOTAL:</span>
                <span>৳ {completedSale.total.toLocaleString()}</span>
              </div>
              {completedSale.paymentMethod === 'Cash' && (
                <>
                  <div className="flex justify-between text-slate-500 pt-1">
                    <span>Tendered:</span>
                    <span>৳ {completedSale.tenderAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-600">
                    <span>Change:</span>
                    <span>৳ {completedSale.changeAmount.toLocaleString()}</span>
                  </div>
                </>
              )}
            </div>

            <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-dashed border-slate-200 dark:border-slate-700">
              *** Thank You for Shopping with Us! ***
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setCompletedSale(null)}
                className="flex-1 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-sans hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print();
                }}
                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-sans cursor-pointer flex items-center justify-center gap-1"
              >
                <span>🖨️</span> Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PosTerminalView;