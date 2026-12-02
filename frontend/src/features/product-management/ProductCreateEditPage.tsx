import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Save,
  X,
  Package,
  Layers,
  DollarSign,
  Boxes,
  Percent,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Image as ImageIcon,
  Barcode as BarcodeIcon,
  Sparkles,
  RefreshCw,
  Eye,
  Sliders,
  TrendingUp,
  FileText,
  Calendar,
  ExternalLink,
  Factory,
  Check,
  Plus,
  Trash2,
  RotateCcw,
  Copy,
  Hash,
  ChevronRight,
  QrCode,
  Printer,
} from 'lucide-react';
import {
  useGetProductByIdEnhancedQuery,
  useCreateProductEnhancedMutation,
  useUpdateProductEnhancedMutation,
  useGetCategoriesQuery,
  useGetBrandsQuery,
  useGetUnitsQuery,
  useGetAttributesQuery,
  useGetProductExtrasQuery,
  useSaveProductExtrasMutation,
  type ProductVariantItem,
} from './productManagementApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { toast } from '../../context/ToastContext';

// Attributes model for dynamic variant generation
interface SystemAttribute {
  id: string;
  name: string;
  code: string;
  defaultValues: string[];
}

interface VariantMatrixRow {
  id?: string;
  variantName: string;
  sku: string;
  barcode: string;
  price: number;
  costPrice: number;
  currentStock: number;
}

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function generateBasewiseBarcode(baseSkuOrCode: string, sequence: number = 0): string {
  const clean = (baseSkuOrCode || 'ERP').trim().toUpperCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = ((hash << 5) - hash + clean.charCodeAt(i)) | 0;
  }
  const positiveHash = Math.abs(hash);
  // Format: '890' (3 digits) + 6 digits derived from base hash + 3 digits from sequence
  const hashPart = (positiveHash % 1000000).toString().padStart(6, '0');
  const seqPart = (sequence % 1000).toString().padStart(3, '0');
  const payload = `890${hashPart}${seqPart}`;

  // Calculate EAN-13 check digit modulo 10
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(payload[i], 10) * (i % 2 === 0 ? 1 : 3);
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return `${payload}${checkDigit}`;
}

function cleanSkuPart(text: string): string {
  return text
    .replace(/[^\w]/g, '')
    .toUpperCase()
    .substring(0, 5);
}

export function ProductCreateEditPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);

  // Queries & Mutations
  const { data: serverProduct, isLoading: isFetchingProduct } = useGetProductByIdEnhancedQuery(id || '', {
    skip: !id,
  });

  const { data: categoriesData } = useGetCategoriesQuery({});
  const { data: brandsData } = useGetBrandsQuery({});
  const { data: unitsData } = useGetUnitsQuery({});
  const { data: attributesData } = useGetAttributesQuery({});

  const [createProduct, { isLoading: isCreating }] = useCreateProductEnhancedMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductEnhancedMutation();
  const isSaving = isCreating || isUpdating;

  // Active form tab
  const [activeTab, setActiveTab] = useState<'general' | 'inventory' | 'pricing' | 'attributes' | 'media'>('general');
  const [autoSlug, setAutoSlug] = useState(true);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Form State (Product Master) - Branch Allocation Removed
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    sku: '',
    barcode: '',
    slug: '',
    shortDescription: '',
    description: '',
    productType: 'unmanufactured' as 'unmanufactured' | 'manufactured',
    isSerialProduct: false,
    categoryId: '',
    brandId: '',
    unitId: '',
    purchasePrice: 0,
    salePrice: 0,
    standardCost: 0,
    manageStock: true,
    soldIndividually: false,
    quantity: 0,
    lowStockThreshold: 5,
    minStock: 2,
    maxStock: 500,
    reorderPoint: 10,
    publishStatus: 'publish',
    isActive: true,
    imageUrl: '',
    galleryUrls: '',
  });

  // Dynamic Attribute & Variant Generator State (Powered by Database Attributes)
  const [selectedAttributeIds, setSelectedAttributeIds] = useState<string[]>([]);
  const [selectedValuesByAttr, setSelectedValuesByAttr] = useState<Record<string, string[]>>({});
  const [newCustomValues, setNewCustomValues] = useState<Record<string, string>>({});
  const [variants, setVariants] = useState<VariantMatrixRow[]>([]);

  // QR Code, Structured Specifications & Documents
  const [qrCode, setQrCode] = useState('');
  const [specifications, setSpecifications] = useState<Array<{ key: string; value: string }>>([]);
  const [documents, setDocuments] = useState<Array<{ title: string; type: string; url: string }>>([]);

  const { data: extrasData } = useGetProductExtrasQuery(id || '', { skip: !isEditMode || !id });
  const [saveProductExtras] = useSaveProductExtrasMutation();

  useEffect(() => {
    if (isEditMode && extrasData) {
      setQrCode(extrasData.qrCode || '');
      if (extrasData.specificationsJson) {
        try {
          setSpecifications(JSON.parse(extrasData.specificationsJson) || []);
        } catch {
          setSpecifications([]);
        }
      }
      if (extrasData.documentsJson) {
        try {
          setDocuments(JSON.parse(extrasData.documentsJson) || []);
        } catch {
          setDocuments([]);
        }
      }
    }
  }, [isEditMode, extrasData]);

  // Consolidate Backend Attributes from database
  const allAttributes = useMemo(() => {
    const list: SystemAttribute[] = [];
    if (attributesData?.data && Array.isArray(attributesData.data)) {
      attributesData.data.forEach((backendAttr: any) => {
        if (!list.some((a) => a.id === backendAttr.id || a.code === backendAttr.code)) {
          list.push({
            id: backendAttr.id,
            name: backendAttr.name,
            code: backendAttr.code || backendAttr.name.toUpperCase().substring(0, 4),
            defaultValues: backendAttr.values?.map((v: any) => v.value) || [],
          });
        }
      });
    }
    return list;
  }, [attributesData]);

  // Load existing data from database when editing
  useEffect(() => {
    if (isEditMode && serverProduct) {
      const src = serverProduct;
      setFormData({
        name: src.name || '',
        code: src.code || '',
        sku: src.sku || '',
        barcode: src.barcode || '',
        slug: src.slug || '',
        shortDescription: src.shortDescription || '',
        description: src.description || '',
        productType: (src.productType as 'unmanufactured' | 'manufactured') || 'unmanufactured',
        isSerialProduct: Boolean(src.isSerialProduct),
        categoryId: src.categoryId || '',
        brandId: src.brandId || '',
        unitId: src.unitId || '',
        purchasePrice: src.purchasePrice || 0,
        salePrice: src.salePrice || 0,
        standardCost: src.standardCost || 0,
        manageStock: src.manageStock ?? true,
        soldIndividually: src.soldIndividually ?? false,
        quantity: src.quantity || 0,
        lowStockThreshold: src.lowStockThreshold || 5,
        minStock: src.minStock || 2,
        maxStock: src.maxStock || 500,
        reorderPoint: src.reorderPoint || 10,
        publishStatus: src.publishStatus || 'publish',
        isActive: src.isActive ?? true,
        imageUrl: src.imageUrl || '',
        galleryUrls: '',
      });
      setAutoSlug(false);

      // Load existing variants if present
      if (src.variants && Array.isArray(src.variants) && src.variants.length > 0) {
        setVariants(
          src.variants.map((v: any) => ({
            id: v.id,
            variantName: v.variantName || 'Default Variant',
            sku: v.sku || `${src.sku}-VAR`,
            barcode: v.barcode || '',
            price: Number(v.price ?? src.salePrice ?? 0),
            costPrice: Number(v.costPrice ?? src.purchasePrice ?? 0),
            currentStock: Number(v.currentStock ?? 0),
          }))
        );
      }
    }
  }, [isEditMode, serverProduct]);

  // Sync auto slug and code
  const handleNameChange = (val: string) => {
    setFormData((prev) => {
      const next = { ...prev, name: val };
      if (autoSlug) {
        next.slug = generateSlug(val);
      }
      if (!prev.code && val) {
        next.code = 'PRD-' + val.substring(0, 3).toUpperCase() + '-' + Math.floor(100 + Math.random() * 900);
      }
      return next;
    });
    if (fieldErrors.name) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy.name;
        return copy;
      });
    }
  };

  // Calculations for Pricing & Margins
  const profitMargin = useMemo(() => {
    const sale = Number(formData.salePrice) || 0;
    const purchase = Number(formData.purchasePrice) || 0;
    const profit = sale - purchase;
    const marginPct = sale > 0 ? (profit / sale) * 100 : 0;
    const markupPct = purchase > 0 ? (profit / purchase) * 100 : 0;
    return {
      profit,
      marginPct: marginPct.toFixed(1),
      markupPct: markupPct.toFixed(1),
      isPositive: profit >= 0,
    };
  }, [formData.salePrice, formData.purchasePrice]);

  // Variant Generator: Cartesian Product Calculation
  const potentialCombinationsCount = useMemo(() => {
    const activeAttrs = allAttributes.filter((a) => selectedAttributeIds.includes(a.id));
    if (activeAttrs.length === 0) return 0;
    return activeAttrs.reduce((total, attr) => {
      const vals = selectedValuesByAttr[attr.id] || [];
      return vals.length > 0 ? total * vals.length : total;
    }, 1);
  }, [allAttributes, selectedAttributeIds, selectedValuesByAttr]);

  const toggleAttributeSelection = (attrId: string) => {
    if (selectedAttributeIds.includes(attrId)) {
      setSelectedAttributeIds(selectedAttributeIds.filter((x) => x !== attrId));
    } else {
      setSelectedAttributeIds([...selectedAttributeIds, attrId]);
      if (!selectedValuesByAttr[attrId] || selectedValuesByAttr[attrId].length === 0) {
        const attrObj = allAttributes.find((a) => a.id === attrId);
        if (attrObj && attrObj.defaultValues.length > 0) {
          setSelectedValuesByAttr((prev) => ({
            ...prev,
            [attrId]: [attrObj.defaultValues[0]],
          }));
        }
      }
    }
  };

  const toggleAttributeValue = (attrId: string, val: string) => {
    const current = selectedValuesByAttr[attrId] || [];
    if (current.includes(val)) {
      setSelectedValuesByAttr({
        ...selectedValuesByAttr,
        [attrId]: current.filter((x) => x !== val),
      });
    } else {
      setSelectedValuesByAttr({
        ...selectedValuesByAttr,
        [attrId]: [...current, val],
      });
    }
  };

  const handleAddCustomValue = (attrId: string) => {
    const customVal = (newCustomValues[attrId] || '').trim();
    if (!customVal) return;

    const current = selectedValuesByAttr[attrId] || [];
    if (!current.includes(customVal)) {
      setSelectedValuesByAttr({
        ...selectedValuesByAttr,
        [attrId]: [...current, customVal],
      });
    }
    setNewCustomValues({ ...newCustomValues, [attrId]: '' });
  };

  const handleGenerateVariantMatrix = () => {
    const baseSku = (formData.sku || 'SKU').trim().toUpperCase();
    if (!baseSku) {
      setNotification({
        type: 'error',
        message: 'Base SKU is required in Tab 1 (General Specs) before generating variants.',
      });
      toast.error('Base SKU is required in Tab 1 (General Specs) before generating variants.', 'SKU Missing');
      setActiveTab('general');
      return;
    }

    const activeAttrs = allAttributes.filter((a) => selectedAttributeIds.includes(a.id));
    const chosen = activeAttrs
      .map((attr) => ({
        id: attr.id,
        code: attr.code,
        name: attr.name,
        values: (selectedValuesByAttr[attr.id] || []).filter((v) => v.trim() !== ''),
      }))
      .filter((a) => a.values.length > 0);

    if (chosen.length === 0) {
      setNotification({
        type: 'error',
        message: 'Please select at least one attribute and check at least one value to generate variants.',
      });
      toast.error('Please select at least one attribute and check at least one value to generate variants.', 'No Attributes Chosen');
      return;
    }

    // Compute Cartesian product
    let combos: Array<Array<{ code: string; name: string; val: string }>> = [[]];
    for (const attr of chosen) {
      const nextCombos: Array<Array<{ code: string; name: string; val: string }>> = [];
      for (const existing of combos) {
        for (const val of attr.values) {
          nextCombos.push([...existing, { code: attr.code, name: attr.name, val }]);
        }
      }
      combos = nextCombos;
    }

    const newRows: VariantMatrixRow[] = combos.map((combo, idx) => {
      const variantName = combo.map((c) => c.val).join(' / ');
      const skuSuffix = combo.map((c) => cleanSkuPart(c.val)).join('-');
      const rowSku = `${baseSku}-${skuSuffix}`;
      return {
        variantName,
        sku: rowSku,
        barcode: generateBasewiseBarcode(baseSku, idx + 1),
        price: Number(formData.salePrice) || 0,
        costPrice: Number(formData.purchasePrice) || 0,
        currentStock: 0,
      };
    });

    setVariants(newRows);
    const successMsg = `Generated ${newRows.length} SKU variant combinations from ${chosen.length} attributes.`;
    setNotification({
      type: 'success',
      message: successMsg,
    });
    toast.success(successMsg, 'Matrix Generated');
  };

  const handleAddCustomVariantRow = () => {
    const baseSku = (formData.sku || 'SKU').trim().toUpperCase();
    const nextIdx = variants.length + 1;
    setVariants((prev) => [
      ...prev,
      {
        variantName: `Variant Option ${nextIdx}`,
        sku: `${baseSku}-VAR${nextIdx}`,
        barcode: generateBasewiseBarcode(baseSku, nextIdx),
        price: Number(formData.salePrice) || 0,
        costPrice: Number(formData.purchasePrice) || 0,
        currentStock: 0,
      },
    ]);
  };

  const handleUpdateVariant = (index: number, field: keyof VariantMatrixRow, value: any) => {
    setVariants((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleDeleteVariant = (index: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const handleApplyBasePricesToAllVariants = () => {
    setVariants((prev) =>
      prev.map((v) => ({
        ...v,
        price: Number(formData.salePrice) || 0,
        costPrice: Number(formData.purchasePrice) || 0,
      }))
    );
    const msg = `Applied base price (৳${formData.salePrice}) and cost (৳${formData.purchasePrice}) to all ${variants.length} variants.`;
    setNotification({
      type: 'success',
      message: msg,
    });
    toast.success(msg, 'Pricing Applied');
  };

  // Comprehensive Field Validation (All Field Check)
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    // 1. Name
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errors.name = 'Product title is strictly required (minimum 2 characters).';
    }

    // 2. SKU
    if (!formData.sku.trim()) {
      errors.sku = 'Stock Keeping Unit (SKU) is required for inventory identification.';
    }

    // 3. Category
    if (!formData.categoryId) {
      errors.categoryId = 'Please select a Category taxonomy for this product.';
    }

    // 4. Unit of Measure
    if (!formData.unitId) {
      errors.unitId = 'Please select a Unit of Measure (UOM).';
    }

    // 5. Pricing checks
    const sale = Number(formData.salePrice);
    const purchase = Number(formData.purchasePrice);
    if (isNaN(sale) || sale < 0) {
      errors.salePrice = 'Sale price must be a valid number greater than or equal to 0.';
    }
    if (isNaN(purchase) || purchase < 0) {
      errors.purchasePrice = 'Cost / Purchase price must be a valid number greater than or equal to 0.';
    }

    // 6. Inventory thresholds
    const qty = Number(formData.quantity);
    const minS = Number(formData.minStock);
    const maxS = Number(formData.maxStock);
    const lowS = Number(formData.lowStockThreshold);
    const reorder = Number(formData.reorderPoint);

    if (isNaN(qty) || qty < 0) {
      errors.quantity = 'Opening stock quantity cannot be negative.';
    }
    if (isNaN(minS) || minS < 0) {
      errors.minStock = 'Minimum safety stock cannot be negative.';
    }
    if (isNaN(maxS) || maxS < minS) {
      errors.maxStock = 'Maximum capacity cannot be less than minimum safety stock.';
    }
    if (isNaN(lowS) || lowS < 0) {
      errors.lowStockThreshold = 'Low stock alert threshold cannot be negative.';
    }
    if (isNaN(reorder) || reorder < 0) {
      errors.reorderPoint = 'Reorder point cannot be negative.';
    }

    // 7. Variant row validations
    if (variants.length > 0) {
      const seenSkus = new Set<string>();
      variants.forEach((v, idx) => {
        if (!v.variantName.trim()) {
          errors[`variant_${idx}_name`] = `Variant #${idx + 1} name is required.`;
        }
        if (!v.sku.trim()) {
          errors[`variant_${idx}_sku`] = `Variant #${idx + 1} SKU is required.`;
        } else if (seenSkus.has(v.sku.trim().toUpperCase())) {
          errors[`variant_${idx}_sku`] = `Duplicate SKU "${v.sku}" found in variant #${idx + 1}.`;
        } else {
          seenSkus.add(v.sku.trim().toUpperCase());
        }
      });
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      // Auto switch to tab containing first error
      if (errors.name || errors.sku) {
        setActiveTab('general');
      } else if (errors.salePrice || errors.purchasePrice) {
        setActiveTab('pricing');
      } else if (errors.quantity || errors.minStock || errors.maxStock || errors.lowStockThreshold || errors.reorderPoint) {
        setActiveTab('inventory');
      } else if (Object.keys(errors).some((k) => k.startsWith('variant_'))) {
        setActiveTab('attributes');
      }

      const firstKey = Object.keys(errors)[0];
      setNotification({
        type: 'error',
        message: `Validation Alert: ${errors[firstKey]}`,
      });
      toast.error(errors[firstKey], 'Validation Alert');
      return false;
    }

    return true;
  };

  // Form Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    // Prepare variant payload
    const variantsPayload: ProductVariantItem[] = variants.map((v) => ({
      variantName: v.variantName.trim(),
      sku: v.sku.trim().toUpperCase(),
      barcode: v.barcode?.trim() || undefined,
      price: Number(v.price) || 0,
      costPrice: Number(v.costPrice) || 0,
      currentStock: Number(v.currentStock) || 0,
      isActive: true,
    }));

    try {
      if (isEditMode && id) {
        await updateProduct({
          id,
          name: formData.name.trim(),
          code: formData.code.trim() || undefined,
          sku: formData.sku.trim().toUpperCase(),
          barcode: formData.barcode.trim() || undefined,
          shortDescription: formData.shortDescription.trim() || undefined,
          description: formData.description.trim() || undefined,
          productType: formData.productType,
          isSerialProduct: formData.isSerialProduct,
          categoryId: formData.categoryId || undefined,
          brandId: formData.brandId || undefined,
          unitId: formData.unitId || undefined,
          purchasePrice: Number(formData.purchasePrice),
          salePrice: Number(formData.salePrice),
          standardCost: Number(formData.standardCost),
          minStock: Number(formData.minStock),
          maxStock: Number(formData.maxStock),
          reorderPoint: Number(formData.reorderPoint),
          publishStatus: formData.publishStatus,
          manageStock: formData.manageStock,
          soldIndividually: formData.soldIndividually,
          lowStockThreshold: Number(formData.lowStockThreshold),
          quantity: Number(formData.quantity),
          isActive: formData.isActive,
          variants: variantsPayload,
        }).unwrap();
        await saveProductExtras({
          id,
          qrCode: qrCode.trim() || formData.sku.trim().toUpperCase() || formData.barcode.trim() || undefined,
          specificationsJson: JSON.stringify(specifications.filter((s) => s.key.trim())),
          documentsJson: JSON.stringify(documents.filter((d) => d.title.trim() || d.url.trim())),
        }).catch(() => {});
        const successMsg = 'Product catalog entry updated successfully!';
        setNotification({ type: 'success', message: successMsg });
        toast.success(successMsg, 'Product Updated');
      } else {
        const created = await createProduct({
          name: formData.name.trim(),
          code: formData.code.trim() || ('PRD-' + Math.floor(1000 + Math.random() * 9000)),
          sku: formData.sku.trim().toUpperCase(),
          barcode: formData.barcode.trim() || undefined,
          shortDescription: formData.shortDescription.trim() || undefined,
          description: formData.description.trim() || undefined,
          productType: formData.productType,
          isSerialProduct: formData.isSerialProduct,
          categoryId: formData.categoryId || undefined,
          brandId: formData.brandId || undefined,
          unitId: formData.unitId || undefined,
          purchasePrice: Number(formData.purchasePrice),
          salePrice: Number(formData.salePrice),
          standardCost: Number(formData.standardCost),
          minStock: Number(formData.minStock),
          maxStock: Number(formData.maxStock),
          reorderPoint: Number(formData.reorderPoint),
          publishStatus: formData.publishStatus,
          manageStock: formData.manageStock,
          soldIndividually: formData.soldIndividually,
          lowStockThreshold: Number(formData.lowStockThreshold),
          quantity: Number(formData.quantity),
          isActive: formData.isActive,
          variants: variantsPayload,
        }).unwrap();
        if (created?.id) {
          await saveProductExtras({
            id: created.id,
            qrCode: qrCode.trim() || formData.sku.trim().toUpperCase() || formData.barcode.trim() || undefined,
            specificationsJson: JSON.stringify(specifications.filter((s) => s.key.trim())),
            documentsJson: JSON.stringify(documents.filter((d) => d.title.trim() || d.url.trim())),
          }).catch(() => {});
        }
        const successMsg = 'New catalog product created and registered!';
        setNotification({ type: 'success', message: successMsg });
        toast.success(successMsg, 'Product Created');
      }

      setTimeout(() => {
        navigate('/product-management/products');
      }, 700);
    } catch (err: any) {
      console.error('Save product error:', err);
      // Fallback feedback if API returns an error response
      const errMsg = err?.data?.message || err?.message || 'Failed to save product to database.';
      setNotification({
        type: 'error',
        message: `Error: ${errMsg}`,
      });
      toast.error(errMsg, 'Product Save Error');
    }
  };

  const categories = categoriesData?.data || [];
  const brands = brandsData?.data || [];
  const units = unitsData?.data || [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* ── BREADCRUMBS & TOP HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link to="/product-management/products" className="hover:text-[var(--color-primary,#4a37b3)] transition flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Products Catalog
            </Link>
            <span>/</span>
            <span className="text-slate-700 dark:text-slate-300 font-medium">
              {isEditMode ? 'Edit Product' : 'Create Product'}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[var(--color-primary,#4a37b3)] to-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              {formData.productType === 'manufactured' ? <Factory className="w-5 h-5" /> : <Package className="w-5 h-5" />}
            </div>
            {isEditMode ? (
              <span>
                Edit Product: <span className="text-[var(--color-primary,#4a37b3)]">{formData.name || 'Loading...'}</span>
              </span>
            ) : (
              'Create New Catalog Product'
            )}
          </h1>
          <p className="text-xs text-slate-500">
            {isEditMode
              ? 'Update specifications, inventory thresholds, production type, and attribute variant matrix.'
              : 'Add a new product with classified production type, multi-attribute variant matrix generator, and verified fields.'}
          </p>
        </div>

        {/* TOP ACTION BUTTONS */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/product-management/products')}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" /> Discard
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving}
            className="px-5 py-2 bg-[var(--color-primary,#4a37b3)] hover:opacity-90 text-white text-xs font-bold rounded-lg shadow-md transition flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isEditMode ? 'Update Product' : 'Save & Publish Product'}
          </button>
        </div>
      </div>

      {/* NOTIFICATION BANNER */}
      {notification && (
        <div
          className={`p-4 rounded-xl text-xs font-medium flex items-center justify-between border ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
              : 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ── 2-COLUMN MAIN LAYOUT ── */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: MAIN WORKSPACE (8 COLS) */}
        <div className="lg:col-span-8 space-y-6">
          {/* TAB BAR NAVIGATION */}
          <div className="bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap gap-1 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('general')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'general'
                  ? 'bg-[var(--color-primary,#4a37b3)] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> 1. General & Specs
              {(fieldErrors.name || fieldErrors.sku) && (
                <span className="w-2 h-2 rounded-full bg-rose-500 inline-block ml-1" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'inventory'
                  ? 'bg-[var(--color-primary,#4a37b3)] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Boxes className="w-3.5 h-3.5" /> 2. Inventory & Stock
              {(fieldErrors.quantity || fieldErrors.minStock || fieldErrors.maxStock) && (
                <span className="w-2 h-2 rounded-full bg-rose-500 inline-block ml-1" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pricing')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'pricing'
                  ? 'bg-[var(--color-primary,#4a37b3)] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" /> 3. Pricing & Margins
              {(fieldErrors.salePrice || fieldErrors.purchasePrice) && (
                <span className="w-2 h-2 rounded-full bg-rose-500 inline-block ml-1" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('attributes')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'attributes'
                  ? 'bg-[var(--color-primary,#4a37b3)] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" /> 4. Attributes & Variants ({variants.length})
              {Object.keys(fieldErrors).some((k) => k.startsWith('variant_')) && (
                <span className="w-2 h-2 rounded-full bg-rose-500 inline-block ml-1" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('media')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'media'
                  ? 'bg-[var(--color-primary,#4a37b3)] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" /> 5. Images & Media
            </button>
          </div>

          {/* TAB 1: GENERAL & SPECIFICATIONS */}
          {activeTab === 'general' && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-xs">
              {/* ── PRODUCT CLASSIFICATION / TYPE (MANUFACTURED VS UNMANUFACTURED) ── */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[var(--color-primary,#4a37b3)]" />
                      Product Operational Type / Classification <span className="text-rose-500">*</span>
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Determine whether this item is directly procured/traded or produced via manufacturing Bill of Materials (BOM).
                    </p>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                    formData.productType === 'manufactured'
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}>
                    {formData.productType === 'manufactured' ? 'Production Mode' : 'Trading Mode'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Option 1: Unmanufactured */}
                  <div
                    onClick={() => setFormData({ ...formData, productType: 'unmanufactured' })}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      formData.productType === 'unmanufactured'
                        ? 'border-[var(--color-primary,#4a37b3)] bg-[var(--color-primary-soft,rgba(74,55,179,0.06))] text-slate-900 dark:text-white shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/60'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      formData.productType === 'unmanufactured'
                        ? 'bg-[var(--color-primary,#4a37b3)] text-white'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500'
                    }`}>
                      <Boxes className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <span>Unmanufactured / Trading Goods</span>
                        {formData.productType === 'unmanufactured' && (
                          <Check className="w-3.5 h-3.5 text-[var(--color-primary,#4a37b3)]" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Finished goods purchased from vendors and suppliers for direct resale or distribution. No internal assembly required.
                      </p>
                    </div>
                  </div>

                  {/* Option 2: Manufactured */}
                  <div
                    onClick={() => setFormData({ ...formData, productType: 'manufactured' })}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      formData.productType === 'manufactured'
                        ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/20 text-slate-900 dark:text-white shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/60'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      formData.productType === 'manufactured'
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500'
                    }`}>
                      <Factory className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <span>Manufactured / Production Goods</span>
                        {formData.productType === 'manufactured' && (
                          <Check className="w-3.5 h-3.5 text-purple-600" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Produced internally through raw materials, manufacturing work orders, and Bill of Materials (BOM) formulas.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── PRODUCT SERIAL TRACKING TYPE (SERIALIZED VS STANDARD / NON-SERIAL) ── */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Hash className="w-4 h-4 text-[var(--color-primary,#4a37b3)]" />
                      Product Tracking Type (Serial vs Standard) <span className="text-rose-500">*</span>
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Select whether this product is tracked by individual serial numbers / IMEI or by standard quantity/batch.
                    </p>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 ${
                    formData.isSerialProduct
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                      : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                  }`}>
                    {formData.isSerialProduct ? (
                      <>
                        <Hash className="w-3 h-3" /> Serialized Item
                      </>
                    ) : (
                      <>
                        <Boxes className="w-3 h-3" /> Standard Item
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Option 1: Standard (Non-Serial) */}
                  <div
                    onClick={() => setFormData({ ...formData, isSerialProduct: false })}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      !formData.isSerialProduct
                        ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/20 text-slate-900 dark:text-white shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/60'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      !formData.isSerialProduct
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500'
                    }`}>
                      <Boxes className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <span>Standard Product (Non-Serial)</span>
                        {!formData.isSerialProduct && (
                          <Check className="w-3.5 h-3.5 text-blue-600" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Tracked by aggregate quantity and batch/lot. Ideal for consumables, standard merchandise, supplies, and commodity goods.
                      </p>
                    </div>
                  </div>

                  {/* Option 2: Serialized */}
                  <div
                    onClick={() => setFormData({ ...formData, isSerialProduct: true })}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      formData.isSerialProduct
                        ? 'border-amber-600 bg-amber-50/50 dark:bg-amber-950/20 text-slate-900 dark:text-white shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/60'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      formData.isSerialProduct
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500'
                    }`}>
                      <Hash className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <span>Serialized Product (Serial Tracked)</span>
                        {formData.isSerialProduct && (
                          <Check className="w-3.5 h-3.5 text-amber-600" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Every individual unit requires a unique serial number, IMEI, or asset tag upon purchase, inventory receiving, warranty tracking, and sales delivery.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* BASIC DETAILS */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Product Title / Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Cisco Catalyst 9300 48-Port PoE+ Switch"
                    className={`w-full px-3.5 py-2.5 text-xs rounded-lg border bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 font-medium ${
                      fieldErrors.name
                        ? 'border-rose-400 focus:ring-rose-400 bg-rose-50/20'
                        : 'border-slate-200 dark:border-slate-700 focus:ring-[var(--color-primary,#4a37b3)]'
                    }`}
                  />
                  {fieldErrors.name && (
                    <span className="text-[11px] text-rose-500 font-medium mt-1 block">
                      {fieldErrors.name}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        URL Slug <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setAutoSlug(!autoSlug)}
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded cursor-pointer ${
                          autoSlug ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {autoSlug ? 'Auto-sync ON' : 'Manual Edit'}
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      disabled={autoSlug}
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 font-mono disabled:opacity-75"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Internal System Code
                    </label>
                    <input
                      type="text"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      placeholder="e.g. PRD-NET-002"
                      className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      SKU (Stock Keeping Unit) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.sku}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setFormData({ ...formData, sku: val });
                        if (fieldErrors.sku) {
                          setFieldErrors((prev) => {
                            const c = { ...prev };
                            delete c.sku;
                            return c;
                          });
                        }
                      }}
                      placeholder="e.g. CISCO-C9300-48P"
                      className={`w-full px-3.5 py-2 text-xs rounded-lg border bg-white dark:bg-slate-800 font-mono font-bold text-[var(--color-primary,#4a37b3)] ${
                        fieldErrors.sku
                          ? 'border-rose-400 focus:ring-rose-400 bg-rose-50/20'
                          : 'border-slate-200 dark:border-slate-700 focus:ring-[var(--color-primary,#4a37b3)]'
                      }`}
                    />
                    {fieldErrors.sku && (
                      <span className="text-[11px] text-rose-500 font-medium mt-1 block">
                        {fieldErrors.sku}
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <BarcodeIcon className="w-3.5 h-3.5 text-slate-400" /> Master Base Barcode (EAN-13 / Code)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const base = formData.sku || formData.code || formData.name || 'ERP';
                          const generated = generateBasewiseBarcode(base, 0);
                          setFormData({ ...formData, barcode: generated });
                          toast.info(`Generated base-wise barcode: ${generated}`, 'Base Barcode');
                        }}
                        className="text-[10px] font-semibold text-[var(--color-primary,#4a37b3)] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" /> Generate Base Barcode
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        value={formData.barcode}
                        onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                        placeholder="e.g. 8901234560007"
                        className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono"
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
                      <span>Base barcode for master product. Child variants &amp; serial units derive from this base prefix.</span>
                      {formData.barcode && (
                        <span className="font-mono text-[9px] bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">
                          Base Prefix: {formData.barcode.substring(0, 9)}...
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Short Summary (Catalog Excerpt)
                  </label>
                  <input
                    type="text"
                    value={formData.shortDescription}
                    onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                    placeholder="Brief 1-line feature highlight for POS and quote tables..."
                    className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Full Description & Technical Specifications
                  </label>
                  <textarea
                    rows={4}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Detailed specifications, power ratings, package contents, warranty terms..."
                    className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  />
                </div>

                {/* Structured Key-Value Specifications */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Structured Specifications (Key-Value)
                    </label>
                    <button
                      type="button"
                      onClick={() => setSpecifications((prev) => [...prev, { key: '', value: '' }])}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-lg border border-indigo-200 dark:border-indigo-800"
                    >
                      <Plus className="w-3 h-3" /> Add Specification
                    </button>
                  </div>
                  {specifications.length === 0 ? (
                    <p className="text-[11px] text-slate-400">No structured specifications added yet (e.g. Weight: 1.5 kg, Voltage: 220V).</p>
                  ) : (
                    <div className="space-y-2">
                      {specifications.map((sp, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Spec Name (e.g. Material)"
                            value={sp.key}
                            onChange={(e) =>
                              setSpecifications((prev) => prev.map((r, i) => (i === idx ? { ...r, key: e.target.value } : r)))
                            }
                            className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                          />
                          <input
                            type="text"
                            placeholder="Value (e.g. Stainless Steel)"
                            value={sp.value}
                            onChange={(e) =>
                              setSpecifications((prev) => prev.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r)))
                            }
                            className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => setSpecifications((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INVENTORY & STOCK CONTROL */}
          {activeTab === 'inventory' && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <Boxes className="w-4 h-4 text-[var(--color-primary,#4a37b3)]" /> Stock Control & Warehouse Thresholds
                </h3>
                <span className="text-[11px] text-slate-400">Inventory thresholds</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.manageStock}
                    onChange={(e) => setFormData({ ...formData, manageStock: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-[var(--color-primary,#4a37b3)] focus:ring-[var(--color-primary,#4a37b3)]"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Enable Real-time Stock Management
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Automatically decrements stock on sales orders and delivery challans.
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.soldIndividually}
                    onChange={(e) => setFormData({ ...formData, soldIndividually: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-[var(--color-primary,#4a37b3)] focus:ring-[var(--color-primary,#4a37b3)]"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Sold Individually
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Limit customer to purchase maximum 1 unit per invoice/order.
                    </div>
                  </div>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Opening / Current Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                    className={`w-full px-3.5 py-2 text-xs rounded-lg border bg-white dark:bg-slate-800 font-mono font-bold text-slate-800 dark:text-slate-200 ${
                      fieldErrors.quantity ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                  {fieldErrors.quantity && (
                    <span className="text-[11px] text-rose-500 font-medium mt-1 block">{fieldErrors.quantity}</span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Low Stock Threshold (Alert)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.lowStockThreshold}
                    onChange={(e) => setFormData({ ...formData, lowStockThreshold: Number(e.target.value) })}
                    className={`w-full px-3.5 py-2 text-xs rounded-lg border bg-white dark:bg-slate-800 font-mono text-amber-600 ${
                      fieldErrors.lowStockThreshold ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                  {fieldErrors.lowStockThreshold && (
                    <span className="text-[11px] text-rose-500 font-medium mt-1 block">{fieldErrors.lowStockThreshold}</span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Reorder Point
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.reorderPoint}
                    onChange={(e) => setFormData({ ...formData, reorderPoint: Number(e.target.value) })}
                    className={`w-full px-3.5 py-2 text-xs rounded-lg border bg-white dark:bg-slate-800 font-mono text-slate-700 dark:text-slate-300 ${
                      fieldErrors.reorderPoint ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                  {fieldErrors.reorderPoint && (
                    <span className="text-[11px] text-rose-500 font-medium mt-1 block">{fieldErrors.reorderPoint}</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Minimum Safety Stock (Buffer)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.minStock}
                    onChange={(e) => setFormData({ ...formData, minStock: Number(e.target.value) })}
                    className={`w-full px-3.5 py-2 text-xs rounded-lg border bg-white dark:bg-slate-800 font-mono text-slate-700 dark:text-slate-300 ${
                      fieldErrors.minStock ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                  {fieldErrors.minStock && (
                    <span className="text-[11px] text-rose-500 font-medium mt-1 block">{fieldErrors.minStock}</span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Maximum Warehouse Capacity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.maxStock}
                    onChange={(e) => setFormData({ ...formData, maxStock: Number(e.target.value) })}
                    className={`w-full px-3.5 py-2 text-xs rounded-lg border bg-white dark:bg-slate-800 font-mono text-slate-700 dark:text-slate-300 ${
                      fieldErrors.maxStock ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                  {fieldErrors.maxStock && (
                    <span className="text-[11px] text-rose-500 font-medium mt-1 block">{fieldErrors.maxStock}</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PRICING & PROFIT MARGINS */}
          {activeTab === 'pricing' && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-600" /> Pricing Structure & Margin Calculator
                </h3>
                <span className="text-[11px] text-slate-400">Currency: BDT (৳)</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Purchase / Cost Price (৳)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-xs text-slate-400 font-bold">৳</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={formData.purchasePrice}
                      onChange={(e) => setFormData({ ...formData, purchasePrice: Number(e.target.value) })}
                      className={`w-full pl-7 pr-3 py-2 text-xs rounded-lg border bg-white dark:bg-slate-800 font-mono font-bold text-slate-800 dark:text-slate-200 ${
                        fieldErrors.purchasePrice ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    />
                  </div>
                  {fieldErrors.purchasePrice && (
                    <span className="text-[11px] text-rose-500 font-medium mt-1 block">{fieldErrors.purchasePrice}</span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Regular Sale Price (৳) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-xs text-slate-400 font-bold">৳</span>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      value={formData.salePrice}
                      onChange={(e) => setFormData({ ...formData, salePrice: Number(e.target.value) })}
                      className={`w-full pl-7 pr-3 py-2 text-xs rounded-lg border bg-white dark:bg-slate-800 font-mono font-bold text-emerald-600 dark:text-emerald-400 ${
                        fieldErrors.salePrice ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    />
                  </div>
                  {fieldErrors.salePrice && (
                    <span className="text-[11px] text-rose-500 font-medium mt-1 block">{fieldErrors.salePrice}</span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Standard Cost (COGS) (৳)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-xs text-slate-400 font-bold">৳</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={formData.standardCost}
                      onChange={(e) => setFormData({ ...formData, standardCost: Number(e.target.value) })}
                      className="w-full pl-7 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-600 dark:text-slate-400"
                    />
                  </div>
                </div>
              </div>

              {/* LIVE MARGIN CALCULATION CARD */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-50/70 via-teal-50/50 to-blue-50/70 dark:from-emerald-950/20 dark:via-teal-950/20 dark:to-blue-950/20 border border-emerald-100 dark:border-emerald-900/50 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5" /> Margin Analytics
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    Gross profit and markup percentage per item sale.
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Gross Profit</div>
                    <div className={`text-base font-bold font-mono ${profitMargin.isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                      ৳{profitMargin.profit.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Gross Margin</div>
                    <div className="text-base font-bold font-mono text-[var(--color-primary,#4a37b3)]">
                      {profitMargin.marginPct}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Markup Rate</div>
                    <div className="text-base font-bold font-mono text-purple-600 dark:text-purple-400">
                      {profitMargin.markupPct}%
                    </div>
                  </div>
                </div>
              </div>

              {/* BRANCH PRICING & REGIONAL OVERRIDES CALLOUT */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Branch-Wise Pricing & Availability Overrides
                    </h4>
                    <p className="text-[11px] text-slate-500 max-w-md">
                      Set custom branch prices, localized promotional discounts, or mark stock out-of-stock without altering this global master catalog.
                    </p>
                  </div>
                </div>
                <Link
                  to="/product-management/branch-pricing"
                  className="px-3.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <span>Branch Pricing Matrix</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* TAB 4: ATTRIBUTES & DYNAMIC VARIANT GENERATOR */}
          {activeTab === 'attributes' && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-[var(--color-primary,#4a37b3)]" /> Attribute &amp; Variant Matrix System
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Select attributes, choose or add custom values, and dynamically generate Cartesian SKU variant combinations.
                  </p>
                </div>
                <Link
                  to="/product-management/attributes"
                  target="_blank"
                  className="text-xs text-[var(--color-primary,#4a37b3)] hover:underline font-semibold flex items-center gap-1"
                >
                  Manage Master Attributes <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              {/* STEP 1: ATTRIBUTE SELECTION */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Step 1: Select Applicable Attributes
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {selectedAttributeIds.length} attributes selected
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {allAttributes.map((attr) => {
                    const isSelected = selectedAttributeIds.includes(attr.id);
                    return (
                      <button
                        type="button"
                        key={attr.id}
                        onClick={() => toggleAttributeSelection(attr.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2 border cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--color-primary-soft,rgba(74,55,179,0.1))] border-[var(--color-primary,#4a37b3)] text-[var(--color-primary,#4a37b3)] shadow-xs'
                            : 'bg-white border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        <span>{attr.name}</span>
                        <span className="text-[10px] font-mono px-1 rounded bg-slate-100 dark:bg-slate-700">
                          {attr.code}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* STEP 2: VALUES PICKER FOR SELECTED ATTRIBUTES */}
              {selectedAttributeIds.length > 0 && (
                <div className="space-y-4 pt-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Step 2: Choose or Add Attribute Values
                  </span>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {allAttributes
                      .filter((attr) => selectedAttributeIds.includes(attr.id))
                      .map((attr) => {
                        const activeVals = selectedValuesByAttr[attr.id] || [];
                        const customValInput = newCustomValues[attr.id] || '';

                        return (
                          <div
                            key={attr.id}
                            className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/40 space-y-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                {attr.name} ({attr.code})
                              </span>
                              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                {activeVals.length} chosen
                              </span>
                            </div>

                            {/* Preset value chips */}
                            <div className="flex flex-wrap gap-1.5">
                              {attr.defaultValues.map((val) => {
                                const isChecked = activeVals.includes(val);
                                return (
                                  <button
                                    type="button"
                                    key={val}
                                    onClick={() => toggleAttributeValue(attr.id, val)}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition flex items-center gap-1 border cursor-pointer ${
                                      isChecked
                                        ? 'bg-[var(--color-primary,#4a37b3)] text-white border-[var(--color-primary,#4a37b3)] shadow-xs'
                                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                                    }`}
                                  >
                                    {isChecked && <Check className="w-3 h-3" />}
                                    <span>{val}</span>
                                  </button>
                                );
                              })}
                            </div>

                            {/* Add custom value inline */}
                            <div className="flex items-center gap-1.5 pt-1">
                              <input
                                type="text"
                                placeholder={`+ Add custom ${attr.name.toLowerCase()}...`}
                                value={customValInput}
                                onChange={(e) =>
                                  setNewCustomValues({ ...newCustomValues, [attr.id]: e.target.value })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddCustomValue(attr.id);
                                  }
                                }}
                                className="flex-1 px-2.5 py-1 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddCustomValue(attr.id)}
                                className="px-2.5 py-1 text-[11px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-300 transition cursor-pointer"
                              >
                                Add
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* STEP 3: GENERATOR ACTION BAR */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50 to-slate-50 dark:from-emerald-950/20 dark:via-teal-950/20 dark:to-slate-900 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--color-primary,#4a37b3)]" />
                    Variant Matrix Generator
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Generates all Cartesian cross-combinations of selected attributes into unique SKUs.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleGenerateVariantMatrix}
                    className="px-4 py-2 bg-[var(--color-primary,#4a37b3)] hover:opacity-90 text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>⚡ Generate Variant Matrix ({potentialCombinationsCount} Combinations)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddCustomVariantRow}
                    className="px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Manual Variant</span>
                  </button>
                </div>
              </div>

              {/* STEP 4: EDITABLE VARIANT MATRIX TABLE */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <span>Generated SKU Matrix</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
                      {variants.length} Variants
                    </span>
                  </div>

                  {variants.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleApplyBasePricesToAllVariants}
                        className="text-[10px] font-semibold text-emerald-600 hover:underline cursor-pointer"
                      >
                        Apply Base Price to All
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => setVariants([])}
                        className="text-[10px] font-semibold text-rose-500 hover:underline cursor-pointer"
                      >
                        Clear Matrix
                      </button>
                    </div>
                  )}
                </div>

                {variants.length === 0 ? (
                  <div className="p-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                    <Sliders className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      No product variants generated yet
                    </p>
                    <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                      Select attributes above (e.g. Color, Storage) and click "⚡ Generate Variant Matrix" or add custom rows manually.
                    </p>
                  </div>
                ) : (
                  <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700 font-semibold uppercase text-[10px] tracking-wider">
                          <tr>
                            <th className="px-3 py-2.5">Variant Title</th>
                            <th className="px-3 py-2.5">Variant SKU</th>
                            <th className="px-3 py-2.5">Barcode (EAN-13)</th>
                            <th className="px-3 py-2.5 text-right">Cost (৳)</th>
                            <th className="px-3 py-2.5 text-right">Sale Price (৳)</th>
                            <th className="px-3 py-2.5 text-center">Stock</th>
                            <th className="px-3 py-2.5 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                          {variants.map((v, idx) => {
                            const nameErr = fieldErrors[`variant_${idx}_name`];
                            const skuErr = fieldErrors[`variant_${idx}_sku`];

                            return (
                              <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                                <td className="px-3 py-2 max-w-xs">
                                  <input
                                    type="text"
                                    value={v.variantName}
                                    onChange={(e) => handleUpdateVariant(idx, 'variantName', e.target.value)}
                                    placeholder="Variant name"
                                    className={`w-full px-2 py-1 text-xs rounded border bg-white dark:bg-slate-800 font-medium ${
                                      nameErr ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
                                    }`}
                                  />
                                  {nameErr && (
                                    <span className="text-[9px] text-rose-500 block mt-0.5">{nameErr}</span>
                                  )}
                                </td>
                                <td className="px-3 py-2">
                                  <input
                                    type="text"
                                    value={v.sku}
                                    onChange={(e) =>
                                      handleUpdateVariant(idx, 'sku', e.target.value.toUpperCase())
                                    }
                                    placeholder="SKU"
                                    className={`w-full px-2 py-1 text-xs rounded border bg-white dark:bg-slate-800 font-mono font-bold text-[var(--color-primary,#4a37b3)] ${
                                      skuErr ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
                                    }`}
                                  />
                                  {skuErr && (
                                    <span className="text-[9px] text-rose-500 block mt-0.5">{skuErr}</span>
                                  )}
                                </td>
                                <td className="px-3 py-2">
                                  <input
                                    type="text"
                                    value={v.barcode}
                                    onChange={(e) => handleUpdateVariant(idx, 'barcode', e.target.value)}
                                    placeholder="Barcode"
                                    className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-600 dark:text-slate-300"
                                  />
                                </td>
                                <td className="px-3 py-2 text-right">
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={v.costPrice}
                                    onChange={(e) =>
                                      handleUpdateVariant(idx, 'costPrice', Number(e.target.value))
                                    }
                                    className="w-20 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-right"
                                  />
                                </td>
                                <td className="px-3 py-2 text-right">
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={v.price}
                                    onChange={(e) =>
                                      handleUpdateVariant(idx, 'price', Number(e.target.value))
                                    }
                                    className="w-20 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold text-emerald-600 text-right"
                                  />
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <input
                                    type="number"
                                    min="0"
                                    value={v.currentStock}
                                    onChange={(e) =>
                                      handleUpdateVariant(idx, 'currentStock', Number(e.target.value))
                                    }
                                    className="w-16 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-center"
                                  />
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteVariant(idx)}
                                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                    title="Delete Variant"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: IMAGES & MEDIA */}
          {activeTab === 'media' && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[var(--color-primary,#4a37b3)]" /> Featured Thumbnail & Media Gallery
                </h3>
                <span className="text-[11px] text-slate-400">Direct CDN / Image Links</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Primary Featured Image URL
                </label>
                <div className="flex gap-3">
                  <input
                    type="url"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="flex-1 px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        imageUrl:
                          'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80',
                      })
                    }
                    className="px-3 py-2 text-xs font-semibold bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Sample Image
                  </button>
                </div>
              </div>

              {formData.imageUrl && (
                <div className="p-4 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/40 flex items-center gap-4">
                  <img
                    src={formData.imageUrl}
                    alt="Product preview"
                    className="w-24 h-24 object-cover rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs"
                    onError={(e) => {
                      (e.target as any).src =
                        'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80';
                    }}
                  />
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Thumbnail Preview Active
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono break-all max-w-md">
                      {formData.imageUrl}
                    </div>
                    <div className="text-[10px] text-emerald-600 font-medium">✓ Ready for catalog rendering</div>
                  </div>
                </div>
              )}

              {/* QR Code Management */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-indigo-600" /> Product QR Code Management
                  </h4>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Printer className="w-3 h-3" /> Print QR Label
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="p-3 bg-white border border-slate-200 rounded-xl shrink-0">
                    {(() => {
                      const payload = qrCode.trim() || formData.sku.trim() || formData.barcode.trim() || 'SKU-PREVIEW';
                      let hash = 2166136261;
                      for (let i = 0; i < payload.length; i++) {
                        hash ^= payload.charCodeAt(i);
                        hash = Math.imul(hash, 16777619);
                      }
                      const cells: boolean[] = [];
                      for (let r = 0; r < 11; r++) {
                        for (let c = 0; c < 11; c++) {
                          const isFinder = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
                          const bit = ((hash >>> ((r * 11 + c) % 24)) ^ (r * 7 + c * 13)) & 1;
                          cells.push(isFinder || bit === 1);
                        }
                      }
                      return (
                        <svg width="88" height="88" viewBox="0 0 11 11" className="block">
                          <rect width="11" height="11" fill="#ffffff" />
                          {cells.map((on, i) =>
                            on ? <rect key={i} x={i % 11} y={Math.floor(i / 11)} width="1" height="1" fill="#0f172a" /> : null
                          )}
                        </svg>
                      );
                    })()}
                  </div>
                  <div className="flex-1 w-full space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      QR Code Payload (Defaults to SKU / Barcode)
                    </label>
                    <input
                      type="text"
                      value={qrCode}
                      onChange={(e) => setQrCode(e.target.value)}
                      placeholder={formData.sku || formData.barcode || 'Enter custom QR code or URL...'}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                    />
                    <p className="text-[11px] text-slate-400">
                      Active QR value: <span className="font-mono font-semibold text-indigo-600">{qrCode.trim() || formData.sku || formData.barcode || 'N/A'}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Product Documents */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-600" /> Product Documents (Datasheet, Manual, Warranty)
                  </h4>
                  <button
                    type="button"
                    onClick={() => setDocuments((prev) => [...prev, { title: '', type: 'Datasheet', url: '' }])}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded-lg border border-emerald-200 dark:border-emerald-800"
                  >
                    <Plus className="w-3 h-3" /> Add Document
                  </button>
                </div>
                {documents.length === 0 ? (
                  <p className="text-[11px] text-slate-400">No documents attached yet.</p>
                ) : (
                  <div className="space-y-2">
                    {documents.map((doc, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          placeholder="Document Title (e.g. User Manual)"
                          value={doc.title}
                          onChange={(e) =>
                            setDocuments((prev) => prev.map((d, i) => (i === idx ? { ...d, title: e.target.value } : d)))
                          }
                          className="sm:col-span-4 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                        />
                        <select
                          value={doc.type}
                          onChange={(e) =>
                            setDocuments((prev) => prev.map((d, i) => (i === idx ? { ...d, type: e.target.value } : d)))
                          }
                          className="sm:col-span-3 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                        >
                          <option value="Datasheet">Datasheet (PDF)</option>
                          <option value="Manual">User Manual</option>
                          <option value="Warranty">Warranty Card</option>
                          <option value="Certificate">Compliance / Cert</option>
                        </select>
                        <input
                          type="url"
                          placeholder="https://.../manual.pdf"
                          value={doc.url}
                          onChange={(e) =>
                            setDocuments((prev) => prev.map((d, i) => (i === idx ? { ...d, url: e.target.value } : d)))
                          }
                          className="sm:col-span-4 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                          className="sm:col-span-1 p-1.5 text-rose-500 hover:bg-rose-50 rounded justify-self-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: TAXONOMIES, CLASSIFICATION & PUBLISH WIDGET (4 COLS) */}
        <div className="lg:col-span-4 space-y-6">
          {/* PUBLISH & STATUS CARD */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Publishing Controls
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  formData.publishStatus === 'publish'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                ● {formData.publishStatus}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <SearchableSelect
                  label="Catalog Status"
                  options={[
                    { value: 'publish', label: 'Published (Visible in Catalog & POS)' },
                    { value: 'draft', label: 'Draft (Hidden from Sales Staff)' },
                  ]}
                  value={formData.publishStatus}
                  onChange={(val) => setFormData({ ...formData, publishStatus: val })}
                  searchable={false}
                />
              </div>

              <div className="pt-1">
                <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Product Is Active
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded border-slate-300 text-[var(--color-primary,#4a37b3)] focus:ring-[var(--color-primary,#4a37b3)] w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-2.5 bg-[var(--color-primary,#4a37b3)] hover:opacity-90 text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isEditMode ? 'Update Product Entry' : 'Create & Save Product'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/product-management/products')}
                className="w-full py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>

          {/* PRODUCT CLASSIFICATION SUMMARY CARD (REPLACED BRANCH ALLOCATION) */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Factory className="w-3.5 h-3.5 text-[var(--color-primary,#4a37b3)]" /> Product Type
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {formData.productType === 'manufactured' ? 'BOM / Assembly' : 'Trading / Vendor'}
              </span>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-7 h-7 rounded-md flex items-center justify-center ${
                  formData.productType === 'manufactured'
                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                }`}>
                  {formData.productType === 'manufactured' ? <Factory className="w-4 h-4" /> : <Boxes className="w-4 h-4" />}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {formData.productType === 'manufactured' ? 'Manufactured' : 'Unmanufactured'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {formData.productType === 'manufactured' ? 'In-house production' : 'Direct trading & resale'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormData((prev) => ({
                    ...prev,
                    productType: prev.productType === 'manufactured' ? 'unmanufactured' : 'manufactured',
                  }));
                }}
                className="text-[11px] font-bold text-[var(--color-primary,#4a37b3)] hover:underline cursor-pointer"
              >
                Toggle
              </button>
            </div>

            {/* PRODUCT SERIAL TRACKING MODE SUMMARY */}
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-7 h-7 rounded-md flex items-center justify-center ${
                  formData.isSerialProduct
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                }`}>
                  {formData.isSerialProduct ? <Hash className="w-4 h-4" /> : <Boxes className="w-4 h-4" />}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {formData.isSerialProduct ? 'Serialized Item' : 'Standard Item'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {formData.isSerialProduct ? 'Individual serial / IMEI tracked' : 'Quantity / batch tracked'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormData((prev) => ({
                    ...prev,
                    isSerialProduct: !prev.isSerialProduct,
                  }));
                }}
                className="text-[11px] font-bold text-[var(--color-primary,#4a37b3)] hover:underline cursor-pointer"
              >
                Toggle
              </button>
            </div>
            <p className="text-[10px] text-slate-400">
              Manufactured products integrate with Bill of Materials (BOM) &amp; production orders.
            </p>
          </div>

          {/* CATEGORY SELECTION */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Category Taxonomy <span className="text-rose-500">*</span>
              </span>
              <Link to="/product-management/categories" target="_blank" className="text-[10px] text-[var(--color-primary,#4a37b3)] hover:underline font-semibold">
                + New Category
              </Link>
            </div>
            <SearchableSelect
              options={categories.map((c: any) => ({
                value: c.id,
                label: c.name,
                sublabel: c.parentName ? `Parent: ${c.parentName}` : undefined,
              }))}
              value={formData.categoryId}
              onChange={(val) => {
                setFormData({ ...formData, categoryId: val });
                if (fieldErrors.categoryId) {
                  setFieldErrors((prev) => {
                    const copy = { ...prev };
                    delete copy.categoryId;
                    return copy;
                  });
                }
              }}
              placeholder="Search or select category..."
              searchPlaceholder="Filter category name..."
              error={fieldErrors.categoryId}
            />
          </div>

          {/* BRAND SELECTION */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Manufacturer / Brand
              </span>
              <Link to="/product-management/brands" target="_blank" className="text-[10px] text-[var(--color-primary,#4a37b3)] hover:underline font-semibold">
                + New Brand
              </Link>
            </div>
            <SearchableSelect
              options={brands.map((b: any) => ({
                value: b.id,
                label: b.name,
                sublabel: b.code || undefined,
              }))}
              value={formData.brandId}
              onChange={(val) => setFormData({ ...formData, brandId: val })}
              placeholder="Search or select brand..."
              searchPlaceholder="Filter brand name..."
              isClearable
            />
          </div>

          {/* UNIT OF MEASURE (UOM) */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Unit of Measure (UOM) <span className="text-rose-500">*</span>
              </span>
              <Link to="/product-management/units" target="_blank" className="text-[10px] text-[var(--color-primary,#4a37b3)] hover:underline font-semibold">
                + New Unit
              </Link>
            </div>
            <SearchableSelect
              options={units.map((u: any) => ({
                value: u.id,
                label: `${u.name} (${u.symbol || u.code || ''})`,
              }))}
              value={formData.unitId}
              onChange={(val) => {
                setFormData({ ...formData, unitId: val });
                if (fieldErrors.unitId) {
                  setFieldErrors((prev) => {
                    const copy = { ...prev };
                    delete copy.unitId;
                    return copy;
                  });
                }
              }}
              placeholder="Search or select UOM..."
              searchPlaceholder="Filter unit or symbol..."
              error={fieldErrors.unitId}
            />
          </div>
        </div>
      </form>
    </div>
  );
}
