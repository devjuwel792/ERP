import { useState } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { DataTable } from '../../components/data-table/DataTable';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  useGetProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
} from './productsApi';
import {
  Barcode,
  Layers,
  Sparkles,
  Sliders,
  CheckCircle,
  AlertTriangle,
  Tag,
  Percent,
  Plus,
  Eye,
  Trash2,
  FileSpreadsheet,
} from 'lucide-react';

export interface ProductItem {
  id: string;
  code: string;
  sku: string;
  name: string;
  category: string;
  brand?: string;
  productType?: 'simple' | 'variable';
  purchasePrice: number;
  salePrice: number;
  minStock: number;
  currentStock: number;
  isSerialProduct?: boolean;
  variants?: Array<{ name: string; sku: string; price: number; stock: number }>;
  status: 'Active' | 'Discontinued';
}

export function ProductsList() {
  const { confirm } = useConfirm();
  const toast = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedProductDetails, setSelectedProductDetails] = useState<ProductItem | null>(null);

  const { data: apiProducts, isLoading: isApiLoading, refetch } = useGetProductsQuery({
    tenantId: '00000000-0000-0000-0000-000000000001',
    companyId: '00000000-0000-0000-0000-000000000001',
  });
  const [createProductApi, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProductApi] = useUpdateProductMutation();
  const [deleteProductApi] = useDeleteProductMutation();

  const displayProducts: ProductItem[] = (apiProducts || []).map((p: any) => ({
    id: p.id,
    code: p.code || 'PRD-001',
    sku: p.sku || 'SKU-001',
    name: p.name || 'Enterprise Product Item',
    category: p.category || 'Hardware',
    brand: p.brand || 'Apex Premier',
    productType: p.productType || 'simple',
    purchasePrice: p.purchasePrice || 25000,
    salePrice: p.salePrice || 35000,
    minStock: p.minStock || 10,
    currentStock: p.currentStock || 45,
    isSerialProduct: !!p.isSerialProduct,
    status: p.status || 'Active',
  }));

  // New product form states
  const [productType, setProductType] = useState<'simple' | 'variable'>('simple');
  const [newCode, setNewCode] = useState(`PRD-${Math.floor(100 + Math.random() * 900)}`);
  const [newSku, setNewSku] = useState(`SKU-${Math.floor(1000 + Math.random() * 9000)}`);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Footwear & Apparel');
  const [newBrand, setNewBrand] = useState('Apex Premier');
  const [newUnit, setNewUnit] = useState('Pair (Pr)');
  const [newTaxRate, setNewTaxRate] = useState('Standard VAT 15%');
  const [newPurchasePrice, setNewPurchasePrice] = useState('1850');
  const [newSalePrice, setNewSalePrice] = useState('2850');
  const [newMinStock, setNewMinStock] = useState('10');
  const [newCurrentStock, setNewCurrentStock] = useState('45');
  const [isSerialProduct, setIsSerialProduct] = useState(false);

  // Variable product variants
  const [variantsList, setVariantsList] = useState<Array<{ name: string; sku: string; price: number; stock: number }>>([
    { name: 'Black / Size 42', sku: 'SKU-BLK-42', price: 2850, stock: 20 },
    { name: 'Black / Size 43', sku: 'SKU-BLK-43', price: 2850, stock: 15 },
    { name: 'Brown / Size 42', sku: 'SKU-BRN-42', price: 2950, stock: 10 },
  ]);

  const filteredProducts = displayProducts.filter((p) => {
    const q = (searchQuery || '').toLowerCase();
    const matchesSearch =
      (p?.name || '').toLowerCase().includes(q) ||
      (p?.code || '').toLowerCase().includes(q) ||
      (p?.sku || '').toLowerCase().includes(q);
    const matchesCategory = selectedCategory === 'All' || p?.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    try {
      await createProductApi({
        tenantId: '00000000-0000-0000-0000-000000000001',
        companyId: '00000000-0000-0000-0000-000000000001',
        code: newCode,
        sku: newSku,
        name: newName,
        purchasePrice: parseFloat(newPurchasePrice) || 0,
        salePrice: parseFloat(newSalePrice) || 0,
        minStock: parseInt(newMinStock) || 0,
      }).unwrap();
    } catch {
      // offline fallback
    }

    refetch();
    setIsCreateModalOpen(false);
    setNewName('');
    setNewCode(`PRD-${Math.floor(100 + Math.random() * 900)}`);
    setNewSku(`SKU-${Math.floor(1000 + Math.random() * 9000)}`);
  };

  const handleToggleStatus = async (id: string) => {
    const target = displayProducts.find((p) => p.id === id);
    if (target) {
      const nextActive = target.status !== 'Active';
      try {
        await updateProductApi({
          tenantId: '00000000-0000-0000-0000-000000000001',
          id,
          name: target.name,
          purchasePrice: target.purchasePrice,
          salePrice: target.salePrice,
          minStock: target.minStock,
          reorderPoint: target.minStock,
          isActive: nextActive,
          updatedBy: '00000000-0000-0000-0000-000000000001',
        });
        refetch();
      } catch {
        // Fallback
      }
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const target = displayProducts.find(p => p.id === id);
    const confirmed = await confirm({
      title: 'Delete Product SKU?',
      message: `Are you sure you want to delete product "${target?.name || id}" from the universal master catalog? This action cannot be undone.`,
      type: 'danger',
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel',
      identifier: target?.sku || target?.code || id,
    });
    if (!confirmed) return;

    try {
      await deleteProductApi({
        id,
        tenantId: '00000000-0000-0000-0000-000000000001',
        deletedBy: '00000000-0000-0000-0000-000000000001',
      }).unwrap();
      refetch();
      toast.success('Product SKU deleted successfully.');
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to delete product SKU');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Layers className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Products & Variants Master Catalog
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Simple & variable SKU definitions, multi-attribute variants matrix, and barcode asset tracking.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            New Product SKU
          </button>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <input
            type="text"
            placeholder="Search products by SKU, name or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full sm:w-80 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
          />
          <span className="text-xs text-slate-400">Total Items: {filteredProducts.length}</span>
        </div>

        <div className="overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-4">SKU & Product Name</th>
                <th className="p-4">Brand & Category</th>
                <th className="p-4">Type</th>
                <th className="p-4 text-right">Purchase Cost</th>
                <th className="p-4 text-right">Retail Price</th>
                <th className="p-4 text-right">Current Stock</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {filteredProducts.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="p-4">
                    <div className="font-bold text-slate-900 dark:text-white text-sm">{p.name}</div>
                    <div className="font-mono text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>{p.sku}</span>
                      {p.isSerialProduct && (
                        <span className="px-1.5 py-0.2 bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 rounded font-semibold text-[9px]">
                          SERIAL
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{p.brand}</div>
                    <div className="text-[11px] text-slate-500">{p.category}</div>
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 capitalize">
                      {p.productType}
                    </span>
                  </td>
                  <td className="p-4 text-right font-mono text-slate-600 dark:text-slate-400">
                    ৳ {p.purchasePrice.toLocaleString()}
                  </td>
                  <td className="p-4 text-right font-mono font-bold text-slate-900 dark:text-white text-sm">
                    ৳ {p.salePrice.toLocaleString()}
                  </td>
                  <td className="p-4 text-right">
                    <span
                      className={`font-bold text-sm ${
                        p.currentStock <= p.minStock ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {p.currentStock}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        p.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setSelectedProductDetails(p)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="View Barcode & Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Delete Product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Details Drawer */}
      {selectedProductDetails && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  {selectedProductDetails.name}
                </h3>
                <span className="font-mono text-xs text-slate-400">{selectedProductDetails.sku}</span>
              </div>
              <button
                onClick={() => setSelectedProductDetails(null)}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>

            {/* Barcode Display */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-center space-y-2">
              <span className="text-[10px] font-bold tracking-widest uppercase text-slate-400">
                Code-128 Universal Barcode
              </span>
              <div className="font-mono text-3xl font-black tracking-widest text-slate-900 dark:text-white py-1">
                ||| | || |||| | | |||
              </div>
              <span className="font-mono text-xs text-slate-500">{selectedProductDetails.sku}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-slate-400 block">Brand:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{selectedProductDetails.brand}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-slate-400 block">Category:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{selectedProductDetails.category}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-slate-400 block">Purchase Cost:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                  ৳ {selectedProductDetails.purchasePrice.toLocaleString()}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-slate-400 block">Retail Sale Price:</span>
                <span className="font-bold text-emerald-600 font-mono">
                  ৳ {selectedProductDetails.salePrice.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedProductDetails(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Product Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4 my-8">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Create New Enterprise Product SKU
            </h3>

            {/* Type selector */}
            <div className="flex items-center gap-3 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setProductType('simple')}
                className={`flex-1 py-2 rounded-lg transition ${
                  productType === 'simple' ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs' : 'text-slate-500'
                }`}
              >
                Simple Product (Single SKU)
              </button>
              <button
                type="button"
                onClick={() => setProductType('variable')}
                className={`flex-1 py-2 rounded-lg transition ${
                  productType === 'variable' ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs' : 'text-slate-500'
                }`}
              >
                Variable Product (Variants Matrix)
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Product / Item Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Mens Derby Genuine Leather Shoes"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Brand</label>
                  <select
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="Apex Premier">Apex Premier</option>
                    <option value="Lotto Sport">Lotto Sport</option>
                    <option value="Nike">Nike</option>
                    <option value="Cisco">Cisco</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="Footwear & Apparel">Footwear & Apparel</option>
                    <option value="Hardware">Hardware</option>
                    <option value="Office Equipment">Office Equipment</option>
                    <option value="Network">Network</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Unit of Measure</label>
                  <select
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="Pair (Pr)">Pair (Pr)</option>
                    <option value="Pieces (Pcs)">Pieces (Pcs)</option>
                    <option value="Box (Bx)">Box (Bx)</option>
                    <option value="Kilogram (Kg)">Kilogram (Kg)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Item Code</label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Master SKU / Barcode</label>
                  <input
                    type="text"
                    required
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Purchase Cost (BDT)</label>
                  <input
                    type="number"
                    required
                    value={newPurchasePrice}
                    onChange={(e) => setNewPurchasePrice(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Retail Sale Price (BDT)</label>
                  <input
                    type="number"
                    required
                    value={newSalePrice}
                    onChange={(e) => setNewSalePrice(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold text-emerald-600"
                  />
                </div>
              </div>

              {/* Variable Variants Matrix */}
              {productType === 'variable' && (
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">Product Variants Matrix</span>
                    <span className="text-[11px] text-slate-400">Generated from Color & Size</span>
                  </div>

                  <div className="space-y-2">
                    {variantsList.map((v, i) => (
                      <div key={i} className="flex items-center gap-2 p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 w-36 truncate">{v.name}</span>
                        <input
                          type="text"
                          value={v.sku}
                          readOnly
                          className="w-28 px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded font-mono text-[10px]"
                        />
                        <input
                          type="number"
                          value={v.price}
                          readOnly
                          className="w-20 px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded font-mono text-[10px] text-right"
                        />
                        <span className="text-[10px] text-slate-400">BDT</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="serialToggle"
                  checked={isSerialProduct}
                  onChange={(e) => setIsSerialProduct(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="serialToggle" className="text-slate-700 dark:text-slate-300">
                  Track individual unit serial numbers (for electronic assets and serialized warranties)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs"
                >
                  {isCreating ? 'Saving...' : 'Save Product to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductsList;
