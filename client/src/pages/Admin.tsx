import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  ImagePlus,
  Layers,
  LayoutDashboard,
  Megaphone,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  uploadImage,
} from '@/lib/api';
import { formatDate, formatINR } from '@/lib/format';
import type { Order, Product } from '@/lib/types';
import {
  Badge,
  Button,
  Field,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
  cx,
} from '@/components/ui';

/* ------------------------------------------------------------------ types */
type Tab = 'dashboard' | 'products' | 'catalog' | 'orders' | 'coupons' | 'ads';

type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  department: string;
  description?: string | null;
  image?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  _count?: { products: number };
};

type AdminCollection = {
  id: string;
  title: string;
  slug: string;
  subtitle?: string | null;
  description?: string | null;
  image?: string | null;
  tag?: string | null;
  isFeatured?: boolean;
  isActive?: boolean;
  sortOrder?: number;
  _count?: { products: number };
};

type SizeRow = { size: string; stock: string };
type ColorRow = { name: string; hex: string };

type ProductFormState = {
  name: string;
  brand: string;
  sku: string;
  description: string;
  highlights: string;
  material: string;
  department: 'men' | 'women' | 'kids';
  price: string;
  mrp: string;
  categoryId: string;
  collectionId: string;
  images: string[];
  sizes: SizeRow[];
  colors: ColorRow[];
  specifications: { label: string; value: string }[];
  isNew: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  isActive: boolean;
};

type CategoryFormState = {
  name: string;
  department: string;
  description: string;
  image: string;
  sortOrder: string;
  isActive: boolean;
};

type CollectionFormState = {
  title: string;
  subtitle: string;
  description: string;
  image: string;
  tag: string;
  sortOrder: string;
  isFeatured: boolean;
  isActive: boolean;
};

type CouponFormState = {
  code: string;
  description: string;
  type: 'PERCENT' | 'FLAT';
  value: string;
  minOrder: string;
  usageLimit: string;
  isActive: boolean;
};

/* --------------------------------------------------------------- constants */
const DEPARTMENTS = [
  { value: 'men', label: 'Men' },
  { value: 'women', label: 'Women' },
  { value: 'kids', label: 'Kids' },
];

const CATALOG_DEPARTMENTS = [
  ...DEPARTMENTS,
  { value: 'portal', label: 'Portal / Collections' },
];

const COLLECTION_TAGS = ['NEW', 'TRENDING', 'LIMITED', 'BESTSELLER', 'PREMIUM'];

const MEN_SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'];
const WOMEN_SIZES = ['UK 3', 'UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8'];
const KIDS_SIZES = ['UK 10C', 'UK 11C', 'UK 12C', 'UK 13C', 'UK 1', 'UK 2'];

const TABS: { id: Tab; label: string; icon: typeof Package; hint: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, hint: 'Overview & quick actions' },
  { id: 'products', label: 'Products', icon: Package, hint: 'Add, edit, price & stock' },
  { id: 'catalog', label: 'Catalog', icon: Layers, hint: 'Categories & collections' },
  { id: 'orders', label: 'Orders', icon: ShoppingCart, hint: 'Fulfil & update status' },
  { id: 'coupons', label: 'Coupons', icon: Tag, hint: 'Discount codes' },
  { id: 'ads', label: 'Offers', icon: Megaphone, hint: 'Homepage banners' },
];

const sizesForDepartment = (department: string) =>
  department === 'women' ? WOMEN_SIZES : department === 'kids' ? KIDS_SIZES : MEN_SIZES;

const newSku = (department: string) =>
  `SV-${department.slice(0, 2).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

const emptyProduct = (department: 'men' | 'women' | 'kids' = 'men'): ProductFormState => ({
  name: '',
  brand: 'SOLEVERSE',
  sku: newSku(department),
  description: '',
  highlights: '',
  material: 'Mesh',
  department,
  price: '',
  mrp: '',
  categoryId: '',
  collectionId: '',
  images: [],
  sizes: sizesForDepartment(department).map((size) => ({ size, stock: '5' })),
  colors: [],
  specifications: [],
  isNew: true,
  isBestseller: false,
  isFeatured: true,
  isActive: true,
});

const productToForm = (product: Product): ProductFormState => ({
  name: product.name,
  brand: product.brand,
  sku: product.sku,
  description: product.description,
  highlights: (product.highlights || []).join('\n'),
  material: product.material,
  department: (product.department as ProductFormState['department']) || 'men',
  price: String(product.price),
  mrp: String(product.mrp),
  categoryId: product.category?.id || '',
  collectionId: product.collection?.id || '',
  images: product.images?.length
    ? product.images.map((image) => image.url)
    : product.image
      ? [product.image]
      : [],
  sizes: product.sizes?.length
    ? product.sizes.map((size) => ({ size: size.size, stock: String(size.stock) }))
    : sizesForDepartment(product.department).map((size) => ({ size, stock: '0' })),
  colors: (product.colors || []).map((color) => ({ name: color.name, hex: color.hex })),
  specifications: product.specifications || [],
  isNew: product.isNew,
  isBestseller: product.isBestseller,
  isFeatured: product.isFeatured,
  isActive: product.isActive,
});

const emptyCategory = (department = 'men'): CategoryFormState => ({
  name: '',
  department,
  description: '',
  image: '',
  sortOrder: '0',
  isActive: true,
});

const emptyCollection = (): CollectionFormState => ({
  title: '',
  subtitle: '',
  description: '',
  image: '',
  tag: 'NEW',
  sortOrder: '0',
  isFeatured: true,
  isActive: true,
});

const emptyCoupon = (): CouponFormState => ({
  code: '',
  description: '',
  type: 'PERCENT',
  value: '',
  minOrder: '0',
  usageLimit: '',
  isActive: true,
});

/* ------------------------------------------------------------- small parts */
function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={cx(
        'flex items-center gap-2 rounded-xl border px-3 py-2 font-outfit text-[12.5px] transition-colors',
        checked
          ? 'border-accent/40 bg-accent/5 text-ink'
          : 'border-line bg-bg-alt/60 text-muted hover:text-ink',
      )}
    >
      <span
        className={cx(
          'relative h-4 w-7 shrink-0 rounded-full transition-colors',
          checked ? 'bg-accent' : 'bg-ink/15',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-all',
            checked ? 'left-3.5' : 'left-0.5',
          )}
        />
      </span>
      {label}
    </button>
  );
}

function ImageField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
}) {
  const { toast } = useApp();
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      onChange(url);
      toast('Image uploaded.');
    } catch (err: any) {
      toast(err?.message || 'Could not upload the image.', 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div>
      <span className="mb-1.5 block font-grotesk text-[11px] uppercase tracking-[0.14em] text-muted">
        {label}
      </span>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="/images/shoe-1.jpg or https://…"
        />
        <Button
          type="button"
          variant="ghost"
          className="shrink-0 gap-2"
          loading={uploading}
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="h-4 w-4" /> Upload
        </Button>
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
      {hint && <p className="mt-1 text-[11.5px] text-muted">{hint}</p>}
      {value && (
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-line bg-bg-alt p-2">
          <img
            src={value}
            alt="Preview"
            className="h-14 w-14 rounded-lg object-cover"
            onError={(event) => {
              (event.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg';
            }}
          />
          <p className="min-w-0 flex-1 truncate text-[11.5px] text-muted">{value}</p>
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Remove image"
            className="rounded-full p-1.5 text-muted transition-colors hover:bg-white hover:text-coral"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  note,
  icon: Icon,
}: {
  label: string;
  value: string;
  note?: string;
  icon: typeof Package;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-white p-4 shadow-sm">
      <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-accent/5" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-grotesk text-[9.5px] uppercase tracking-[0.16em] text-muted">{label}</p>
          <p className="mt-1.5 font-sora text-[22px] font-semibold leading-tight">{value}</p>
          {note && <p className="mt-1 text-[11px] text-muted">{note}</p>}
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-bg-alt text-accent">
          <Icon className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- page */
export default function Admin() {
  const { user, authLoading, isAdmin, toast } = useApp();

  const [tab, setTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [ads, setAds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Product filters + editor
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [productModal, setProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(() => emptyProduct());
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImages, setUploadingImages] = useState(0);
  const productFileRef = useRef<HTMLInputElement>(null);

  // Category editor
  const [categoryModal, setCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(() => emptyCategory());

  // Collection editor
  const [collectionModal, setCollectionModal] = useState(false);
  const [editingCollection, setEditingCollection] = useState<AdminCollection | null>(null);
  const [collectionForm, setCollectionForm] = useState<CollectionFormState>(() => emptyCollection());

  // Coupon editor
  const [couponModal, setCouponModal] = useState(false);
  const [couponForm, setCouponForm] = useState<CouponFormState>(() => emptyCoupon());

  const loadProducts = async () => {
    const data = await apiGet<{ products: Product[] }>('/admin/products');
    setProducts(data.products || []);
  };

  const loadTaxonomy = async () => {
    const [categoryData, collectionData] = await Promise.all([
      apiGet<{ categories: AdminCategory[] }>('/admin/categories'),
      apiGet<{ collections: AdminCollection[] }>('/admin/collections'),
    ]);
    setCategories(categoryData.categories || []);
    setCollections(collectionData.collections || []);
  };

  const loadOrders = async () => {
    const data = await apiGet<{ orders: Order[] }>('/admin/orders');
    setOrders(data.orders || []);
  };

  const loadCoupons = async () => {
    const data = await apiGet<{ coupons: any[] }>('/admin/coupons');
    setCoupons(data.coupons || []);
  };

  const loadAds = async () => {
    const data = await apiGet<{ ads: any[] }>('/admin/ads');
    setAds(data.ads || []);
  };

  const loadStats = async () => {
    const data = await apiGet<any>('/admin/stats');
    setStats(data);
  };

  const loadTab = async (nextTab: Tab) => {
    setLoading(true);
    try {
      if (nextTab === 'dashboard') await loadStats();
      else if (nextTab === 'products') await loadProducts();
      else if (nextTab === 'catalog') await loadTaxonomy();
      else if (nextTab === 'orders') await loadOrders();
      else if (nextTab === 'coupons') await loadCoupons();
      else if (nextTab === 'ads') await loadAds();
    } catch (err: any) {
      toast(err?.message || 'Could not load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    loadTaxonomy().catch(() => {});
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    loadTab(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, tab]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      if (departmentFilter && product.department !== departmentFilter) return false;
      if (statusFilter === 'active' && !product.isActive) return false;
      if (statusFilter === 'inactive' && product.isActive) return false;
      if (!query) return true;
      return [product.name, product.brand, product.sku, product.category?.name, product.collection?.title]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [products, search, departmentFilter, statusFilter]);

  const visibleCategories = useMemo(
    () => [...categories].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
    [categories],
  );

  const visibleCollections = useMemo(
    () => [...collections].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
    [collections],
  );

  const productCategories = useMemo(
    () => categories.filter((category) => category.department === form.department),
    [categories, form.department],
  );

  if (authLoading) {
    return (
      <div className="container-x flex items-center gap-2 py-16 text-muted">
        <Spinner className="h-4 w-4" /> Loading admin console…
      </div>
    );
  }

  if (!user || !isAdmin) return <Navigate to="/login?next=/admin" replace />;

  /* ------------------------------------------------------- product actions */
  const openCreateProduct = () => {
    setEditingProduct(null);
    setForm(emptyProduct());
    setImageUrl('');
    setProductModal(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setForm(productToForm(product));
    setImageUrl('');
    setProductModal(true);
  };

  const setDepartment = (department: ProductFormState['department']) => {
    setForm((current) => ({
      ...current,
      department,
      categoryId: '',
      sizes: sizesForDepartment(department).map((size) => ({ size, stock: '5' })),
    }));
  };

  const addImageUrl = () => {
    const url = imageUrl.trim();
    if (!url) return;
    setForm((current) => ({ ...current, images: [...current.images, url] }));
    setImageUrl('');
  };

  const uploadProductImages = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploadingImages(files.length);
    try {
      const urls: string[] = [];
      for (const file of files) urls.push(await uploadImage(file));
      setForm((current) => ({ ...current, images: [...current.images, ...urls] }));
      toast(`${urls.length} image${urls.length > 1 ? 's' : ''} uploaded.`);
    } catch (err: any) {
      toast(err?.message || 'Could not upload images.', 'error');
    } finally {
      setUploadingImages(0);
      if (productFileRef.current) productFileRef.current.value = '';
    }
  };

  const makeMainImage = (index: number) => {
    setForm((current) => {
      const images = [...current.images];
      const [picked] = images.splice(index, 1);
      return { ...current, images: [picked, ...images] };
    });
  };

  const removeImage = (index: number) => {
    setForm((current) => ({
      ...current,
      images: current.images.filter((_, imageIndex) => imageIndex !== index),
    }));
  };

  const saveProduct = async () => {
    if (form.name.trim().length < 2) return toast('Enter a product name.', 'error');
    if (!form.brand.trim()) return toast('Enter a brand.', 'error');
    if (form.sku.trim().length < 2) return toast('Enter a SKU.', 'error');
    if (form.description.trim().length < 10) {
      return toast('Add a description of at least 10 characters.', 'error');
    }
    if (!form.material.trim()) return toast('Enter a material.', 'error');
    const price = Number(form.price);
    const mrp = Number(form.mrp);
    if (!price || price < 1) return toast('Enter a selling price.', 'error');
    if (!mrp || mrp < 1) return toast('Enter an MRP.', 'error');
    if (mrp < price) return toast('MRP must be greater than or equal to the selling price.', 'error');
    if (!form.images.length) return toast('Add at least one product image.', 'error');

    const sizes = form.sizes
      .filter((row) => row.size.trim())
      .map((row) => ({ size: row.size.trim(), stock: Math.max(0, Number(row.stock) || 0) }));
    if (!sizes.length) return toast('Add at least one size.', 'error');

    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      sku: form.sku.trim(),
      description: form.description.trim(),
      highlights: form.highlights,
      specifications: form.specifications,
      material: form.material.trim(),
      department: form.department,
      price,
      mrp,
      categoryId: form.categoryId || null,
      collectionId: form.collectionId || null,
      images: form.images,
      sizes,
      colors: form.colors
        .filter((color) => color.name.trim() && color.hex.trim())
        .map((color) => ({ name: color.name.trim(), hex: color.hex.trim() })),
      isNew: form.isNew,
      isBestseller: form.isBestseller,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      if (editingProduct) await apiPut(`/admin/products/${editingProduct.id}`, payload);
      else await apiPost('/admin/products', payload);
      toast(editingProduct ? 'Product updated.' : 'Product added to the catalog.');
      setProductModal(false);
      await loadProducts();
    } catch (err: any) {
      toast(err?.message || 'Could not save the product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleProductActive = async (product: Product) => {
    try {
      await apiPatch(`/admin/products/${product.id}/flags`, { isActive: !product.isActive });
      setProducts((current) =>
        current.map((row) => (row.id === product.id ? { ...row, isActive: !row.isActive } : row)),
      );
      toast(product.isActive ? 'Product hidden from the store.' : 'Product is live now.');
    } catch (err: any) {
      toast(err?.message || 'Could not update the product.', 'error');
    }
  };

  const deleteProduct = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    try {
      await apiDelete(`/admin/products/${product.id}`);
      toast('Product deleted.');
      await loadProducts();
    } catch (err: any) {
      toast(err?.message || 'Could not delete the product.', 'error');
    }
  };

  /* ------------------------------------------------------ category actions */
  const openCreateCategory = () => {
    setEditingCategory(null);
    setCategoryForm(emptyCategory());
    setCategoryModal(true);
  };

  const openEditCategory = (category: AdminCategory) => {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      department: category.department,
      description: category.description || '',
      image: category.image || '',
      sortOrder: String(category.sortOrder || 0),
      isActive: category.isActive ?? true,
    });
    setCategoryModal(true);
  };

  const saveCategory = async () => {
    if (categoryForm.name.trim().length < 2) return toast('Enter a category name.', 'error');
    setSaving(true);
    try {
      const payload = {
        name: categoryForm.name.trim(),
        department: categoryForm.department,
        description: categoryForm.description.trim() || null,
        image: categoryForm.image.trim() || null,
        sortOrder: Number(categoryForm.sortOrder) || 0,
        isActive: categoryForm.isActive,
      };
      if (editingCategory) await apiPut(`/admin/categories/${editingCategory.id}`, payload);
      else await apiPost('/admin/categories', payload);
      toast(editingCategory ? 'Category updated.' : 'Category created.');
      setCategoryModal(false);
      await loadTaxonomy();
    } catch (err: any) {
      toast(err?.message || 'Could not save the category.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category: AdminCategory) => {
    if (!window.confirm(`Delete the "${category.name}" category?`)) return;
    try {
      await apiDelete(`/admin/categories/${category.id}`);
      toast('Category deleted.');
      await loadTaxonomy();
    } catch (err: any) {
      toast(err?.message || 'Could not delete the category.', 'error');
    }
  };

  /* ---------------------------------------------------- collection actions */
  const openCreateCollection = () => {
    setEditingCollection(null);
    setCollectionForm(emptyCollection());
    setCollectionModal(true);
  };

  const openEditCollection = (collection: AdminCollection) => {
    setEditingCollection(collection);
    setCollectionForm({
      title: collection.title,
      subtitle: collection.subtitle || '',
      description: collection.description || '',
      image: collection.image || '',
      tag: collection.tag || 'NEW',
      sortOrder: String(collection.sortOrder || 0),
      isFeatured: collection.isFeatured ?? true,
      isActive: collection.isActive ?? true,
    });
    setCollectionModal(true);
  };

  const saveCollection = async () => {
    if (collectionForm.title.trim().length < 2) return toast('Enter a collection title.', 'error');
    setSaving(true);
    try {
      const payload = {
        title: collectionForm.title.trim(),
        subtitle: collectionForm.subtitle.trim() || null,
        description: collectionForm.description.trim() || null,
        image: collectionForm.image.trim() || null,
        tag: collectionForm.tag || null,
        sortOrder: Number(collectionForm.sortOrder) || 0,
        isFeatured: collectionForm.isFeatured,
        isActive: collectionForm.isActive,
      };
      if (editingCollection) await apiPut(`/admin/collections/${editingCollection.id}`, payload);
      else await apiPost('/admin/collections', payload);
      toast(editingCollection ? 'Collection updated.' : 'Collection created.');
      setCollectionModal(false);
      await loadTaxonomy();
    } catch (err: any) {
      toast(err?.message || 'Could not save the collection.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteCollection = async (collection: AdminCollection) => {
    if (!window.confirm(`Delete the "${collection.title}" collection?`)) return;
    try {
      await apiDelete(`/admin/collections/${collection.id}`);
      toast('Collection deleted.');
      await loadTaxonomy();
    } catch (err: any) {
      toast(err?.message || 'Could not delete the collection.', 'error');
    }
  };

  /* -------------------------------------------------------- order actions */
  const updateOrder = async (order: Order, patch: Record<string, unknown>) => {
    try {
      await apiPatch(`/admin/orders/${order.id}`, patch);
      toast('Order updated.');
      await loadOrders();
    } catch (err: any) {
      toast(err?.message || 'Could not update the order.', 'error');
    }
  };

  /* ------------------------------------------------------- coupon actions */
  const openCreateCoupon = () => {
    setCouponForm(emptyCoupon());
    setCouponModal(true);
  };

  const saveCoupon = async () => {
    if (couponForm.code.trim().length < 3) return toast('Enter a coupon code.', 'error');
    if (!Number(couponForm.value)) return toast('Enter a discount value.', 'error');
    setSaving(true);
    try {
      await apiPost('/admin/coupons', {
        code: couponForm.code.trim(),
        description: couponForm.description.trim() || null,
        type: couponForm.type,
        value: Number(couponForm.value),
        minOrder: Number(couponForm.minOrder) || 0,
        usageLimit: couponForm.usageLimit ? Number(couponForm.usageLimit) : null,
        isActive: couponForm.isActive,
      });
      toast('Coupon created.');
      setCouponModal(false);
      await loadCoupons();
    } catch (err: any) {
      toast(err?.message || 'Could not create the coupon.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteCoupon = async (coupon: any) => {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;
    try {
      await apiDelete(`/admin/coupons/${coupon.id}`);
      toast('Coupon deleted.');
      await loadCoupons();
    } catch (err: any) {
      toast(err?.message || 'Could not delete the coupon.', 'error');
    }
  };

  const toggleAd = async (ad: any) => {
    try {
      await apiPatch(`/admin/ads/${ad.id}/toggle`, {});
      toast(ad.isActive ? 'Offer hidden.' : 'Offer enabled.');
      await loadAds();
    } catch (err: any) {
      toast(err?.message || 'Could not update the offer.', 'error');
    }
  };

  const counts: Record<Tab, number | undefined> = {
    dashboard: undefined,
    products: products.length,
    catalog: categories.length + collections.length,
    orders: orders.length,
    coupons: coupons.length,
    ads: ads.length,
  };

  return (
    <div className="container-x py-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="ink">Admin only</Badge>
            <span className="font-grotesk text-[10px] uppercase tracking-[0.16em] text-muted">
              Private product console
            </span>
          </div>
          <h1 className="mt-3 font-sora text-[26px] font-semibold tracking-tight sm:text-[30px]">
            Product &amp; catalog control
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] text-muted">
            Add products, upload pictures, set rates, build the size run and organise the catalog.
            Signed in as <span className="font-medium text-ink">{user.email}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button to="/" variant="ghost" className="gap-2">
            <ArrowUpRight className="h-4 w-4" /> View store
          </Button>
          <Button onClick={openCreateProduct} className="gap-2">
            <Plus className="h-4 w-4" /> Add product
          </Button>
        </div>
      </div>

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[236px,minmax(0,1fr)]">
        {/* Sidebar */}
        <aside className="lg:sticky lg:top-24">
          <nav className="flex gap-1.5 overflow-x-auto rounded-2xl border border-line bg-white p-1.5 [scrollbar-width:none] lg:flex-col">
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              const count = counts[item.id];
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={cx(
                    'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors',
                    active
                      ? 'bg-ink text-white shadow-sm'
                      : 'text-ink/70 hover:bg-bg-alt hover:text-ink',
                  )}
                >
                  <Icon className={cx('h-4 w-4 shrink-0', active ? 'text-white' : 'text-accent')} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-outfit text-[13px] font-medium">{item.label}</span>
                    <span
                      className={cx(
                        'hidden text-[10.5px] lg:block',
                        active ? 'text-white/55' : 'text-muted',
                      )}
                    >
                      {item.hint}
                    </span>
                  </span>
                  {typeof count === 'number' && count > 0 && (
                    <span
                      className={cx(
                        'rounded-full px-1.5 py-0.5 font-grotesk text-[9.5px]',
                        active ? 'bg-white/15 text-white' : 'bg-bg-alt text-muted',
                      )}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-4 hidden rounded-2xl border border-line bg-gradient-to-br from-lavender/70 via-white to-peach/60 p-4 lg:block">
            <Sparkles className="h-4 w-4 text-accent" />
            <p className="mt-2 font-sora text-[13.5px] font-semibold">Catalog checklist</p>
            <ul className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-muted">
              <li>• Product name, brand &amp; SKU</li>
              <li>• At least one clear photo</li>
              <li>• Selling price + MRP</li>
              <li>• Size run with stock</li>
              <li>• Category &amp; collection</li>
            </ul>
          </div>
        </aside>

        {/* Content */}
        <main className="min-w-0">
          {loading ? (
            <div className="flex items-center gap-2 rounded-2xl border border-line bg-white px-5 py-10 text-muted">
              <Spinner className="h-4 w-4" /> Loading {tab}…
            </div>
          ) : (
            <>
              {/* -------------------------------------------------- dashboard */}
              {tab === 'dashboard' && (
                <div className="space-y-6">
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                      label="Revenue"
                      value={formatINR(stats?.stats?.revenue || 0)}
                      note="Paid or delivered"
                      icon={Tag}
                    />
                    <StatCard
                      label="Orders"
                      value={String(stats?.stats?.totalOrders || 0)}
                      note={`${stats?.stats?.pendingOrders || 0} pending`}
                      icon={ShoppingCart}
                    />
                    <StatCard
                      label="Products"
                      value={String(stats?.stats?.totalProducts || 0)}
                      note={`${stats?.stats?.lowStockProducts || 0} low stock`}
                      icon={Package}
                    />
                    <StatCard
                      label="Customers"
                      value={String(stats?.stats?.totalCustomers || 0)}
                      note={`${stats?.stats?.deliveredOrders || 0} delivered`}
                      icon={Layers}
                    />
                  </div>

                  <div className="grid gap-4 xl:grid-cols-[1.2fr,1fr]">
                    <div className="rounded-2xl border border-line bg-white p-5">
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="font-sora text-base font-semibold">Quick actions</h2>
                        <Badge tone="accent">Admin</Badge>
                      </div>
                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        <button
                          onClick={openCreateProduct}
                          className="group flex items-center gap-3 rounded-xl border border-line bg-bg-alt/50 p-3 text-left transition-colors hover:border-accent/40 hover:bg-white"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink text-white">
                            <Plus className="h-4 w-4" />
                          </span>
                          <span>
                            <span className="block font-outfit text-[13px] font-medium">Add a product</span>
                            <span className="block text-[11px] text-muted">Pictures, price, sizes</span>
                          </span>
                        </button>
                        <button
                          onClick={() => setTab('catalog')}
                          className="group flex items-center gap-3 rounded-xl border border-line bg-bg-alt/50 p-3 text-left transition-colors hover:border-accent/40 hover:bg-white"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white">
                            <Layers className="h-4 w-4" />
                          </span>
                          <span>
                            <span className="block font-outfit text-[13px] font-medium">Manage catalog</span>
                            <span className="block text-[11px] text-muted">Categories &amp; collections</span>
                          </span>
                        </button>
                        <button
                          onClick={() => setTab('orders')}
                          className="group flex items-center gap-3 rounded-xl border border-line bg-bg-alt/50 p-3 text-left transition-colors hover:border-accent/40 hover:bg-white"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-coral text-white">
                            <ShoppingCart className="h-4 w-4" />
                          </span>
                          <span>
                            <span className="block font-outfit text-[13px] font-medium">Fulfil orders</span>
                            <span className="block text-[11px] text-muted">Pack, ship &amp; deliver</span>
                          </span>
                        </button>
                        <button
                          onClick={openCreateCoupon}
                          className="group flex items-center gap-3 rounded-xl border border-line bg-bg-alt/50 p-3 text-left transition-colors hover:border-accent/40 hover:bg-white"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2F6B56] text-white">
                            <Tag className="h-4 w-4" />
                          </span>
                          <span>
                            <span className="block font-outfit text-[13px] font-medium">New coupon</span>
                            <span className="block text-[11px] text-muted">Run a discount</span>
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-line bg-white p-5">
                      <h2 className="font-sora text-base font-semibold">Catalog health</h2>
                      <div className="mt-4 space-y-3 text-[12.5px]">
                        <div className="flex items-center justify-between border-b border-line pb-2">
                          <span className="text-muted">Active products</span>
                          <span className="font-medium">
                            {products.filter((product) => product.isActive).length}
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-b border-line pb-2">
                          <span className="text-muted">Low stock</span>
                          <span className="font-medium text-coral">
                            {stats?.stats?.lowStockProducts || 0}
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-b border-line pb-2">
                          <span className="text-muted">Out of stock</span>
                          <span className="font-medium">{stats?.stats?.outOfStockProducts || 0}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted">Categories / collections</span>
                          <span className="font-medium">
                            {categories.length} / {collections.length}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => setTab('products')}
                        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-bg-alt py-2.5 font-outfit text-[12.5px] font-medium text-ink transition-colors hover:bg-accent hover:text-white"
                      >
                        Open product manager <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-line bg-white p-5">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-sora text-base font-semibold">Recent orders</h2>
                      <button
                        onClick={() => setTab('orders')}
                        className="font-outfit text-[12px] text-accent hover:underline"
                      >
                        View all
                      </button>
                    </div>
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-[12.5px]">
                        <thead className="text-muted">
                          <tr className="border-b border-line">
                            <th className="py-2 pr-3">Order</th>
                            <th className="py-2 pr-3">Customer</th>
                            <th className="py-2 pr-3">Date</th>
                            <th className="py-2 pr-3">Status</th>
                            <th className="py-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(stats?.recentOrders || []).map((order: any) => (
                            <tr key={order.id} className="border-b border-line last:border-0">
                              <td className="py-2.5 pr-3 font-medium">{order.orderNumber}</td>
                              <td className="py-2.5 pr-3 text-muted">
                                {order.address?.fullName || order.user?.name || order.email}
                              </td>
                              <td className="py-2.5 pr-3 text-muted">{formatDate(order.createdAt)}</td>
                              <td className="py-2.5 pr-3">
                                <Badge
                                  tone={
                                    order.status === 'DELIVERED'
                                      ? 'mint'
                                      : order.status === 'CANCELLED'
                                        ? 'coral'
                                        : 'accent'
                                  }
                                >
                                  {order.status}
                                </Badge>
                              </td>
                              <td className="py-2.5 text-right font-medium">{formatINR(order.total)}</td>
                            </tr>
                          ))}
                          {!stats?.recentOrders?.length && (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-muted">
                                No orders yet.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* --------------------------------------------------- products */}
              {tab === 'products' && (
                <div className="rounded-2xl border border-line bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
                    <div>
                      <h2 className="font-sora text-lg font-semibold">Products ({products.length})</h2>
                      <p className="mt-0.5 text-[12px] text-muted">
                        Upload photos, set rates and control every size.
                      </p>
                    </div>
                    <Button onClick={openCreateProduct} className="gap-2">
                      <Plus className="h-4 w-4" /> Add product
                    </Button>
                  </div>

                  <div className="flex flex-col gap-2 border-b border-line bg-bg-alt/40 p-4 sm:flex-row">
                    <div className="relative min-w-0 flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                      <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search name, brand, SKU…"
                        className="pl-9"
                      />
                    </div>
                    <Select
                      value={departmentFilter}
                      onChange={(event) => setDepartmentFilter(event.target.value)}
                      className="sm:w-40"
                    >
                      <option value="">All departments</option>
                      {DEPARTMENTS.map((department) => (
                        <option key={department.value} value={department.value}>
                          {department.label}
                        </option>
                      ))}
                    </Select>
                    <Select
                      value={statusFilter}
                      onChange={(event) => setStatusFilter(event.target.value)}
                      className="sm:w-36"
                    >
                      <option value="">All status</option>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </Select>
                  </div>

                  {filteredProducts.length === 0 ? (
                    <div className="p-10 text-center">
                      <ImagePlus className="mx-auto h-8 w-8 text-muted/60" />
                      <p className="mt-3 font-outfit text-sm font-medium">No products found</p>
                      <p className="mt-1 text-[12px] text-muted">
                        Try a different search, or add your first product.
                      </p>
                      <Button onClick={openCreateProduct} className="mt-4 gap-2">
                        <Plus className="h-4 w-4" /> Add product
                      </Button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[900px] text-left text-[12.5px]">
                        <thead className="bg-bg-alt/50 text-muted">
                          <tr className="border-b border-line">
                            <th className="px-4 py-2.5">Product</th>
                            <th className="px-3 py-2.5">Department</th>
                            <th className="px-3 py-2.5">Rate</th>
                            <th className="px-3 py-2.5">Stock</th>
                            <th className="px-3 py-2.5">Status</th>
                            <th className="px-4 py-2.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredProducts.map((product) => (
                            <tr key={product.id} className="border-b border-line last:border-0">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-bg-alt">
                                    <img
                                      src={product.image || '/images/shoe-1.jpg'}
                                      alt=""
                                      className="h-full w-full object-cover"
                                      onError={(event) => {
                                        (event.currentTarget as HTMLImageElement).src =
                                          '/images/shoe-1.jpg';
                                      }}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate font-medium">{product.name}</p>
                                    <p className="truncate text-[11px] text-muted">
                                      {product.brand} · {product.sku}
                                    </p>
                                    <p className="truncate text-[10.5px] text-muted/80">
                                      {product.category?.name || 'No category'} ·{' '}
                                      {product.collection?.title || 'No collection'}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3 capitalize text-muted">{product.department}</td>
                              <td className="px-3 py-3">
                                <p className="font-medium">{formatINR(product.price)}</p>
                                {product.mrp > product.price && (
                                  <p className="text-[11px] text-muted line-through">
                                    {formatINR(product.mrp)}
                                  </p>
                                )}
                              </td>
                              <td className="px-3 py-3">
                                <span
                                  className={cx(
                                    'font-medium',
                                    product.totalStock === 0 ? 'text-coral' : 'text-ink',
                                  )}
                                >
                                  {product.totalStock}
                                </span>
                                <span className="text-[11px] text-muted"> pcs</span>
                              </td>
                              <td className="px-3 py-3">
                                <div className="flex flex-col gap-1">
                                  <Badge tone={product.isActive ? 'mint' : 'coral'}>
                                    {product.isActive ? 'Live' : 'Hidden'}
                                  </Badge>
                                  <div className="flex flex-wrap gap-1">
                                    {product.isNew && <Badge tone="accent">New</Badge>}
                                    {product.isBestseller && <Badge tone="lavender">Best</Badge>}
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    onClick={() => openEditProduct(product)}
                                    className="rounded-lg p-2 text-muted transition-colors hover:bg-bg-alt hover:text-accent"
                                    aria-label={`Edit ${product.name}`}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => toggleProductActive(product)}
                                    className="rounded-lg p-2 text-muted transition-colors hover:bg-bg-alt hover:text-ink"
                                    aria-label={product.isActive ? 'Hide product' : 'Publish product'}
                                  >
                                    {product.isActive ? (
                                      <X className="h-4 w-4" />
                                    ) : (
                                      <ArrowUpRight className="h-4 w-4" />
                                    )}
                                  </button>
                                  <button
                                    onClick={() => deleteProduct(product)}
                                    className="rounded-lg p-2 text-muted transition-colors hover:bg-peach/60 hover:text-coral"
                                    aria-label={`Delete ${product.name}`}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ---------------------------------------------------- catalog */}
              {tab === 'catalog' && (
                <div className="grid gap-5 xl:grid-cols-2">
                  {/* Categories */}
                  <div className="rounded-2xl border border-line bg-white">
                    <div className="flex items-center justify-between gap-3 border-b border-line p-5">
                      <div>
                        <h2 className="font-sora text-base font-semibold">
                          Categories ({categories.length})
                        </h2>
                        <p className="mt-0.5 text-[11.5px] text-muted">
                          Departments appear in the navigation and catalog grid.
                        </p>
                      </div>
                      <Button onClick={openCreateCategory} variant="ghost" className="gap-1.5 px-3 py-2 text-[12px]">
                        <Plus className="h-3.5 w-3.5" /> New
                      </Button>
                    </div>
                    <div className="max-h-[640px] divide-y divide-line overflow-y-auto">
                      {visibleCategories.map((category) => (
                        <div key={category.id} className="flex items-center gap-3 p-3.5">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-line bg-bg-alt">
                            <img
                              src={category.image || '/images/shoe-3.jpg'}
                              alt=""
                              className="h-full w-full object-cover"
                              onError={(event) => {
                                (event.currentTarget as HTMLImageElement).src = '/images/shoe-3.jpg';
                              }}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-outfit text-[13px] font-medium">
                              {category.name}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              <Badge tone="neutral">{category.department}</Badge>
                              <span className="text-[10.5px] text-muted">
                                {category._count?.products ?? 0} products
                              </span>
                              {category.isActive === false && <Badge tone="coral">Hidden</Badge>}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-0.5">
                            <button
                              onClick={() => openEditCategory(category)}
                              className="rounded-lg p-2 text-muted hover:bg-bg-alt hover:text-accent"
                              aria-label={`Edit ${category.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => deleteCategory(category)}
                              className="rounded-lg p-2 text-muted hover:bg-peach/60 hover:text-coral"
                              aria-label={`Delete ${category.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                      {!visibleCategories.length && (
                        <p className="p-8 text-center text-[12.5px] text-muted">No categories yet.</p>
                      )}
                    </div>
                  </div>

                  {/* Collections */}
                  <div className="rounded-2xl border border-line bg-white">
                    <div className="flex items-center justify-between gap-3 border-b border-line p-5">
                      <div>
                        <h2 className="font-sora text-base font-semibold">
                          Collections ({collections.length})
                        </h2>
                        <p className="mt-0.5 text-[11.5px] text-muted">
                          Curated edits shown on the home page and collections page.
                        </p>
                      </div>
                      <Button onClick={openCreateCollection} variant="ghost" className="gap-1.5 px-3 py-2 text-[12px]">
                        <Plus className="h-3.5 w-3.5" /> New
                      </Button>
                    </div>
                    <div className="max-h-[640px] divide-y divide-line overflow-y-auto">
                      {visibleCollections.map((collection) => (
                        <div key={collection.id} className="flex items-center gap-3 p-3.5">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-line bg-bg-alt">
                            <img
                              src={collection.image || '/images/shoe-1.jpg'}
                              alt=""
                              className="h-full w-full object-cover"
                              onError={(event) => {
                                (event.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg';
                              }}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-outfit text-[13px] font-medium">
                              {collection.title}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              {collection.tag && <Badge tone="accent">{collection.tag}</Badge>}
                              <span className="text-[10.5px] text-muted">
                                {collection._count?.products ?? 0} products
                              </span>
                              {collection.isActive === false && <Badge tone="coral">Hidden</Badge>}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-0.5">
                            <button
                              onClick={() => openEditCollection(collection)}
                              className="rounded-lg p-2 text-muted hover:bg-bg-alt hover:text-accent"
                              aria-label={`Edit ${collection.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => deleteCollection(collection)}
                              className="rounded-lg p-2 text-muted hover:bg-peach/60 hover:text-coral"
                              aria-label={`Delete ${collection.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                      {!visibleCollections.length && (
                        <p className="p-8 text-center text-[12.5px] text-muted">No collections yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ----------------------------------------------------- orders */}
              {tab === 'orders' && (
                <div className="rounded-2xl border border-line bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
                    <div>
                      <h2 className="font-sora text-lg font-semibold">Orders ({orders.length})</h2>
                      <p className="mt-0.5 text-[12px] text-muted">
                        Update fulfilment and payment status for every order.
                      </p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[920px] text-left text-[12.5px]">
                      <thead className="bg-bg-alt/50 text-muted">
                        <tr className="border-b border-line">
                          <th className="px-4 py-2.5">Order</th>
                          <th className="px-3 py-2.5">Customer</th>
                          <th className="px-3 py-2.5">Items</th>
                          <th className="px-3 py-2.5">Total</th>
                          <th className="px-3 py-2.5">Payment</th>
                          <th className="px-3 py-2.5">Fulfilment</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((order) => (
                          <tr key={order.id} className="border-b border-line last:border-0">
                            <td className="px-4 py-3">
                              <p className="font-medium">{order.orderNumber}</p>
                              <p className="text-[11px] text-muted">{formatDate(order.createdAt)}</p>
                            </td>
                            <td className="px-3 py-3">
                              <p className="font-medium">{order.address?.fullName}</p>
                              <p className="text-[11px] text-muted">{order.address?.email}</p>
                            </td>
                            <td className="px-3 py-3 text-muted">
                              {order.items?.reduce((sum, item) => sum + item.quantity, 0) || 0}
                            </td>
                            <td className="px-3 py-3 font-medium">{formatINR(order.total)}</td>
                            <td className="px-3 py-3">
                              <Select
                                value={order.paymentStatus}
                                onChange={(event) =>
                                  updateOrder(order, { paymentStatus: event.target.value })
                                }
                                className="min-w-[120px] py-1.5 text-[12px]"
                              >
                                {['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'CANCELLED'].map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </Select>
                              <p className="mt-1 text-[10.5px] text-muted">{order.paymentMethod}</p>
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2">
                                <Select
                                  value={order.status}
                                  onChange={(event) => updateOrder(order, { status: event.target.value })}
                                  className="min-w-[130px] py-1.5 text-[12px]"
                                >
                                  {['CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map(
                                    (status) => (
                                      <option key={status} value={status}>
                                        {status}
                                      </option>
                                    ),
                                  )}
                                </Select>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {!orders.length && (
                          <tr>
                            <td colSpan={6} className="py-10 text-center text-muted">
                              No orders yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ---------------------------------------------------- coupons */}
              {tab === 'coupons' && (
                <div className="rounded-2xl border border-line bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
                    <div>
                      <h2 className="font-sora text-lg font-semibold">Coupons ({coupons.length})</h2>
                      <p className="mt-0.5 text-[12px] text-muted">Create discount codes for the store.</p>
                    </div>
                    <Button onClick={openCreateCoupon} className="gap-2">
                      <Plus className="h-4 w-4" /> New coupon
                    </Button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-[12.5px]">
                      <thead className="bg-bg-alt/50 text-muted">
                        <tr className="border-b border-line">
                          <th className="px-4 py-2.5">Code</th>
                          <th className="px-3 py-2.5">Type</th>
                          <th className="px-3 py-2.5">Value</th>
                          <th className="px-3 py-2.5">Min order</th>
                          <th className="px-3 py-2.5">Used</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="px-4 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {coupons.map((coupon) => (
                          <tr key={coupon.id} className="border-b border-line last:border-0">
                            <td className="px-4 py-3">
                              <p className="font-grotesk text-[12px] font-medium">{coupon.code}</p>
                              <p className="text-[11px] text-muted">
                                {coupon.description || 'No description'}
                              </p>
                            </td>
                            <td className="px-3 py-3 text-muted">{coupon.type}</td>
                            <td className="px-3 py-3 font-medium">
                              {coupon.type === 'PERCENT'
                                ? `${coupon.value}%`
                                : formatINR(coupon.value)}
                            </td>
                            <td className="px-3 py-3 text-muted">{formatINR(coupon.minOrder || 0)}</td>
                            <td className="px-3 py-3 text-muted">{coupon.usedCount || 0}</td>
                            <td className="px-3 py-3">
                              <Badge tone={coupon.isActive ? 'mint' : 'neutral'}>
                                {coupon.isActive ? 'Active' : 'Off'}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                onClick={() => deleteCoupon(coupon)}
                                className="rounded-lg p-2 text-muted transition-colors hover:bg-peach/60 hover:text-coral"
                                aria-label={`Delete coupon ${coupon.code}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {!coupons.length && (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-muted">
                              No coupons yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* -------------------------------------------------------- ads */}
              {tab === 'ads' && (
                <div className="rounded-2xl border border-line bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-sora text-lg font-semibold">Offers &amp; banners ({ads.length})</h2>
                      <p className="mt-0.5 text-[12px] text-muted">
                        Toggle the announcement, hero and promo creative shown on the home page.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-3">
                    {ads.map((ad) => (
                      <div
                        key={ad.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-4"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-outfit text-[13.5px] font-medium">{ad.title}</p>
                            <Badge tone={ad.isActive ? 'mint' : 'neutral'}>
                              {ad.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                            <Badge tone="accent">{ad.placement}</Badge>
                          </div>
                          <p className="mt-1 text-[11.5px] text-muted">
                            {ad.subtitle || ad.description || 'No description'}
                          </p>
                        </div>
                        <Button
                          onClick={() => toggleAd(ad)}
                          variant="ghost"
                          className="shrink-0 px-3 py-2 text-[12px]"
                        >
                          {ad.isActive ? 'Disable' : 'Enable'}
                        </Button>
                      </div>
                    ))}
                    {!ads.length && (
                      <p className="py-8 text-center text-[12.5px] text-muted">No offers configured.</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* ------------------------------------------------- product editor */}
      <Modal
        open={productModal}
        onClose={() => setProductModal(false)}
        title={editingProduct ? `Edit ${editingProduct.name}` : 'Add a product'}
        width="max-w-4xl"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11.5px] text-muted">
              Changes go live in the store immediately when the product is active.
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setProductModal(false)}>
                Cancel
              </Button>
              <Button onClick={saveProduct} loading={saving} className="gap-2">
                <Plus className="h-4 w-4" />
                {editingProduct ? 'Save changes' : 'Add product'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Basics */}
          <section>
            <h3 className="font-grotesk text-[10px] uppercase tracking-[0.18em] text-accent">
              Product details
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Product name" required>
                <Input
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="Apex Court High"
                />
              </Field>
              <Field label="Brand" required>
                <Input
                  value={form.brand}
                  onChange={(event) => setForm({ ...form, brand: event.target.value })}
                  placeholder="SOLEVERSE"
                />
              </Field>
              <Field label="SKU" required hint="Unique stock keeping unit">
                <Input
                  value={form.sku}
                  onChange={(event) => setForm({ ...form, sku: event.target.value })}
                  placeholder="SV-MN-0042"
                />
              </Field>
              <Field label="Material" required>
                <Input
                  value={form.material}
                  onChange={(event) => setForm({ ...form, material: event.target.value })}
                  placeholder="Mesh / Leather / Suede"
                />
              </Field>
              <Field label="Department" required>
                <Select
                  value={form.department}
                  onChange={(event) =>
                    setDepartment(event.target.value as ProductFormState['department'])
                  }
                >
                  {DEPARTMENTS.map((department) => (
                    <option key={department.value} value={department.value}>
                      {department.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Category">
                <Select
                  value={form.categoryId}
                  onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
                >
                  <option value="">No category</option>
                  {productCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Collection">
                <Select
                  value={form.collectionId}
                  onChange={(event) => setForm({ ...form, collectionId: event.target.value })}
                >
                  <option value="">No collection</option>
                  {visibleCollections.map((collection) => (
                    <option key={collection.id} value={collection.id}>
                      {collection.title}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Highlights" hint="One highlight per line">
                <Input
                  value={form.highlights}
                  onChange={(event) => setForm({ ...form, highlights: event.target.value })}
                  placeholder="Cushioned midsole"
                />
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Description" required>
                <Textarea
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Describe the silhouette, comfort and finish…"
                />
              </Field>
            </div>
          </section>

          {/* Pricing */}
          <section className="rounded-2xl border border-line bg-bg-alt/40 p-4">
            <h3 className="font-grotesk text-[10px] uppercase tracking-[0.18em] text-accent">
              Rate &amp; pricing
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <Field label="Selling price (₹)" required>
                <Input
                  type="number"
                  min={1}
                  value={form.price}
                  onChange={(event) => setForm({ ...form, price: event.target.value })}
                  placeholder="3499"
                />
              </Field>
              <Field label="MRP (₹)" required>
                <Input
                  type="number"
                  min={1}
                  value={form.mrp}
                  onChange={(event) => setForm({ ...form, mrp: event.target.value })}
                  placeholder="5999"
                />
              </Field>
              <div className="flex flex-col justify-center rounded-xl border border-line bg-white px-4 py-2">
                <span className="font-grotesk text-[9.5px] uppercase tracking-[0.14em] text-muted">
                  Customer saves
                </span>
                <span className="mt-0.5 font-sora text-lg font-semibold text-coral">
                  {Number(form.mrp) > Number(form.price) && Number(form.mrp) > 0
                    ? formatINR(Number(form.mrp) - Number(form.price))
                    : '—'}
                </span>
              </div>
            </div>
          </section>

          {/* Images */}
          <section>
            <h3 className="font-grotesk text-[10px] uppercase tracking-[0.18em] text-accent">
              Product pictures
            </h3>
            <p className="mt-1 text-[11.5px] text-muted">
              Upload from your computer or paste an image path. The first picture is the main image.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Input
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                placeholder="/images/shoe-1.jpg or https://…"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    addImageUrl();
                  }
                }}
              />
              <Button
                type="button"
                variant="ghost"
                className="shrink-0 gap-1.5"
                onClick={addImageUrl}
                disabled={!imageUrl.trim()}
              >
                <Plus className="h-4 w-4" /> Add URL
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="shrink-0 gap-1.5"
                loading={uploadingImages > 0}
                onClick={() => productFileRef.current?.click()}
              >
                <Upload className="h-4 w-4" /> Upload
              </Button>
              <input
                ref={productFileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={uploadProductImages}
              />
            </div>

            {form.images.length ? (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {form.images.map((url, index) => (
                  <div
                    key={`${url}-${index}`}
                    className="group relative overflow-hidden rounded-xl border border-line bg-bg-alt"
                  >
                    <img
                      src={url}
                      alt={`Product ${index + 1}`}
                      className="h-24 w-full object-cover"
                      onError={(event) => {
                        (event.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg';
                      }}
                    />
                    {index === 0 && (
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-ink px-2 py-0.5 font-grotesk text-[8.5px] uppercase tracking-[0.08em] text-white">
                        Main
                      </span>
                    )}
                    <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      {index !== 0 ? (
                        <button
                          type="button"
                          onClick={() => makeMainImage(index)}
                          className="rounded-md bg-white/90 px-1.5 py-1 font-grotesk text-[8px] uppercase tracking-[0.06em] text-ink shadow-sm"
                        >
                          Main
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        aria-label="Remove image"
                        className="rounded-md bg-white/90 p-1 text-coral shadow-sm"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-dashed border-line bg-bg-alt/40 p-6 text-center">
                <ImagePlus className="mx-auto h-6 w-6 text-muted/70" />
                <p className="mt-2 text-[12px] text-muted">
                  No pictures yet. Upload at least one clear product photo.
                </p>
              </div>
            )}
          </section>

          {/* Sizes */}
          <section>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-grotesk text-[10px] uppercase tracking-[0.18em] text-accent">
                Size run &amp; stock
              </h3>
              <Button
                type="button"
                variant="ghost"
                className="gap-1.5 px-3 py-1.5 text-[11.5px]"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    sizes: [...current.sizes, { size: '', stock: '0' }],
                  }))
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add size
              </Button>
            </div>
            <div className="mt-3 space-y-2">
              {form.sizes.map((row, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    value={row.size}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        sizes: current.sizes.map((sizeRow, sizeIndex) =>
                          sizeIndex === index ? { ...sizeRow, size: event.target.value } : sizeRow,
                        ),
                      }))
                    }
                    placeholder="UK 8"
                    className="flex-1"
                  />
                  <Input
                    type="number"
                    min={0}
                    value={row.stock}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        sizes: current.sizes.map((sizeRow, sizeIndex) =>
                          sizeIndex === index
                            ? { ...sizeRow, stock: event.target.value }
                            : sizeRow,
                        ),
                      }))
                    }
                    placeholder="Stock"
                    className="w-28"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        sizes: current.sizes.filter((_, sizeIndex) => sizeIndex !== index),
                      }))
                    }
                    className="rounded-lg p-2 text-muted hover:bg-peach/60 hover:text-coral"
                    aria-label="Remove size"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {!form.sizes.length && (
                <p className="text-[12px] text-muted">Add at least one size for this product.</p>
              )}
            </div>
          </section>

          {/* Colours */}
          <section>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-grotesk text-[10px] uppercase tracking-[0.18em] text-accent">
                Colourways
              </h3>
              <Button
                type="button"
                variant="ghost"
                className="gap-1.5 px-3 py-1.5 text-[11.5px]"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    colors: [...current.colors, { name: '', hex: '#20242A' }],
                  }))
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add colour
              </Button>
            </div>
            <div className="mt-3 space-y-2">
              {form.colors.map((color, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="color"
                    value={color.hex}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        colors: current.colors.map((colorRow, colorIndex) =>
                          colorIndex === index ? { ...colorRow, hex: event.target.value } : colorRow,
                        ),
                      }))
                    }
                    className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-line bg-white p-1"
                    aria-label="Colour swatch"
                  />
                  <Input
                    value={color.name}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        colors: current.colors.map((colorRow, colorIndex) =>
                          colorIndex === index
                            ? { ...colorRow, name: event.target.value }
                            : colorRow,
                        ),
                      }))
                    }
                    placeholder="Black / Ivory"
                    className="flex-1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        colors: current.colors.filter((_, colorIndex) => colorIndex !== index),
                      }))
                    }
                    className="rounded-lg p-2 text-muted hover:bg-peach/60 hover:text-coral"
                    aria-label="Remove colour"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {!form.colors.length && (
                <p className="text-[12px] text-muted">Optional — add the colourways you stock.</p>
              )}
            </div>
          </section>

          {/* Flags */}
          <section className="rounded-2xl border border-line bg-bg-alt/40 p-4">
            <h3 className="font-grotesk text-[10px] uppercase tracking-[0.18em] text-accent">
              Visibility &amp; badges
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              <Toggle
                checked={form.isActive}
                onChange={(value) => setForm({ ...form, isActive: value })}
                label="Live in store"
              />
              <Toggle
                checked={form.isNew}
                onChange={(value) => setForm({ ...form, isNew: value })}
                label="New arrival"
              />
              <Toggle
                checked={form.isBestseller}
                onChange={(value) => setForm({ ...form, isBestseller: value })}
                label="Bestseller"
              />
              <Toggle
                checked={form.isFeatured}
                onChange={(value) => setForm({ ...form, isFeatured: value })}
                label="Featured"
              />
            </div>
          </section>
        </div>
      </Modal>

      {/* ------------------------------------------------ category editor */}
      <Modal
        open={categoryModal}
        onClose={() => setCategoryModal(false)}
        title={editingCategory ? `Edit ${editingCategory.name}` : 'New category'}
        width="max-w-xl"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCategoryModal(false)}>
              Cancel
            </Button>
            <Button onClick={saveCategory} loading={saving}>
              {editingCategory ? 'Save category' : 'Create category'}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Field label="Name" required>
            <Input
              value={categoryForm.name}
              onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })}
              placeholder="Running shoes"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Department">
              <Select
                value={categoryForm.department}
                onChange={(event) =>
                  setCategoryForm({ ...categoryForm, department: event.target.value })
                }
              >
                {CATALOG_DEPARTMENTS.map((department) => (
                  <option key={department.value} value={department.value}>
                    {department.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Sort order">
              <Input
                type="number"
                value={categoryForm.sortOrder}
                onChange={(event) =>
                  setCategoryForm({ ...categoryForm, sortOrder: event.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Description">
            <Textarea
              value={categoryForm.description}
              onChange={(event) =>
                setCategoryForm({ ...categoryForm, description: event.target.value })
              }
              placeholder="Short category description…"
            />
          </Field>
          <ImageField
            label="Category image"
            value={categoryForm.image}
            onChange={(image) => setCategoryForm({ ...categoryForm, image })}
          />
          <Toggle
            checked={categoryForm.isActive}
            onChange={(value) => setCategoryForm({ ...categoryForm, isActive: value })}
            label="Show this category"
          />
        </div>
      </Modal>

      {/* ---------------------------------------------- collection editor */}
      <Modal
        open={collectionModal}
        onClose={() => setCollectionModal(false)}
        title={editingCollection ? `Edit ${editingCollection.title}` : 'New collection'}
        width="max-w-xl"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCollectionModal(false)}>
              Cancel
            </Button>
            <Button onClick={saveCollection} loading={saving}>
              {editingCollection ? 'Save collection' : 'Create collection'}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Field label="Title" required>
            <Input
              value={collectionForm.title}
              onChange={(event) =>
                setCollectionForm({ ...collectionForm, title: event.target.value })
              }
              placeholder="Premium Sneakers"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Subtitle">
              <Input
                value={collectionForm.subtitle}
                onChange={(event) =>
                  setCollectionForm({ ...collectionForm, subtitle: event.target.value })
                }
                placeholder="Hand-finished leather"
              />
            </Field>
            <Field label="Tag">
              <Select
                value={collectionForm.tag}
                onChange={(event) =>
                  setCollectionForm({ ...collectionForm, tag: event.target.value })
                }
              >
                {COLLECTION_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Description">
            <Textarea
              value={collectionForm.description}
              onChange={(event) =>
                setCollectionForm({ ...collectionForm, description: event.target.value })
              }
              placeholder="Story behind the collection…"
            />
          </Field>
          <ImageField
            label="Collection image"
            value={collectionForm.image}
            onChange={(image) => setCollectionForm({ ...collectionForm, image })}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Sort order">
              <Input
                type="number"
                value={collectionForm.sortOrder}
                onChange={(event) =>
                  setCollectionForm({ ...collectionForm, sortOrder: event.target.value })
                }
              />
            </Field>
            <div className="flex items-end gap-2">
              <Toggle
                checked={collectionForm.isFeatured}
                onChange={(value) =>
                  setCollectionForm({ ...collectionForm, isFeatured: value })
                }
                label="Featured"
              />
              <Toggle
                checked={collectionForm.isActive}
                onChange={(value) =>
                  setCollectionForm({ ...collectionForm, isActive: value })
                }
                label="Visible"
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* --------------------------------------------------- coupon editor */}
      <Modal
        open={couponModal}
        onClose={() => setCouponModal(false)}
        title="New coupon"
        width="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCouponModal(false)}>
              Cancel
            </Button>
            <Button onClick={saveCoupon} loading={saving}>
              Create coupon
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Code" required>
              <Input
                value={couponForm.code}
                onChange={(event) =>
                  setCouponForm({ ...couponForm, code: event.target.value.toUpperCase() })
                }
                placeholder="SOLE10"
              />
            </Field>
            <Field label="Type">
              <Select
                value={couponForm.type}
                onChange={(event) =>
                  setCouponForm({
                    ...couponForm,
                    type: event.target.value as CouponFormState['type'],
                  })
                }
              >
                <option value="PERCENT">Percent</option>
                <option value="FLAT">Flat ₹</option>
              </Select>
            </Field>
            <Field label={couponForm.type === 'PERCENT' ? 'Value (%)' : 'Value (₹)'} required>
              <Input
                type="number"
                min={1}
                value={couponForm.value}
                onChange={(event) =>
                  setCouponForm({ ...couponForm, value: event.target.value })
                }
                placeholder={couponForm.type === 'PERCENT' ? '10' : '500'}
              />
            </Field>
            <Field label="Min order (₹)">
              <Input
                type="number"
                min={0}
                value={couponForm.minOrder}
                onChange={(event) =>
                  setCouponForm({ ...couponForm, minOrder: event.target.value })
                }
              />
            </Field>
            <Field label="Usage limit" hint="Leave blank for unlimited">
              <Input
                type="number"
                min={0}
                value={couponForm.usageLimit}
                onChange={(event) =>
                  setCouponForm({ ...couponForm, usageLimit: event.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Description">
            <Input
              value={couponForm.description}
              onChange={(event) =>
                setCouponForm({ ...couponForm, description: event.target.value })
              }
              placeholder="10% off the new season edit"
            />
          </Field>
          <Toggle
            checked={couponForm.isActive}
            onChange={(value) => setCouponForm({ ...couponForm, isActive: value })}
            label="Active"
          />
        </div>
      </Modal>

      {/* --------------------------------------------------- helper notice */}
      <div className="mt-6 flex items-start gap-2 rounded-2xl border border-line bg-bg-alt/50 px-4 py-3 text-[11.5px] text-muted">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-coral" />
        <p>
          This page is restricted to the administrator account. Products, pictures, rates, sizes and
          catalog structure you save here are written straight to the store database.
        </p>
      </div>

      {/* Kept as a link for admins who want to preview the public store. */}
      <p className="mt-3 text-center text-[11px] text-muted">
        <Link to="/" className="text-accent hover:underline">
          Return to storefront
        </Link>
      </p>
    </div>
  );
}
