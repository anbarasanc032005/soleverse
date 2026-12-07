export interface ProductImage {
  id?: string;
  url: string;
  alt?: string | null;
}

export interface ProductSize {
  id?: string;
  size: string;
  stock: number;
}

export interface ProductColor {
  id?: string;
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string;
  sku: string;
  description: string;
  highlights: string[];
  specifications: { label: string; value: string }[];
  material: string;
  department: string;
  gender: string;
  price: number;
  mrp: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  isNew: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  isActive: boolean;
  soldCount: number;
  inStock: boolean;
  totalStock: number;
  image: string | null;
  images: ProductImage[];
  sizes: ProductSize[];
  colors: ProductColor[];
  category: { id: string; name: string; slug: string } | null;
  collection: { id: string; title: string; slug: string } | null;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  department: string;
  description?: string | null;
  image?: string | null;
  productCount?: number;
}

export interface Collection {
  id: string;
  title: string;
  slug: string;
  subtitle?: string | null;
  description?: string | null;
  image?: string | null;
  tag?: string | null;
  isFeatured?: boolean;
  productCount?: number;
}

export interface Ad {
  id: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  secondaryLabel?: string | null;
  secondaryHref?: string | null;
  image?: string | null;
  accent: 'lavender' | 'peach' | 'mint' | 'ivory';
  placement: 'ANNOUNCEMENT' | 'HERO' | 'PROMO';
  startAt?: string | null;
  endAt?: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: 'CUSTOMER' | 'ADMIN';
  createdAt?: string;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface CartItem {
  id: string;
  productId: string;
  slug?: string;
  name: string;
  brand: string;
  image: string | null;
  size: string;
  color?: string | null;
  quantity: number;
  price: number;
  mrp: number;
  stock?: number;
  isCustom?: boolean;
  design?: { id: string; name: string; config: any } | null;
}

export interface CartTotals {
  subtotal: number;
  discount: number;
  shippingFee: number;
  tax: number;
  total: number;
}

export interface Cart extends CartTotals {
  id?: string;
  items: CartItem[];
}

export interface Review {
  id: string;
  name: string;
  rating: number;
  title?: string | null;
  body: string;
  isVerified: boolean;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  productId?: string | null;
  name: string;
  brand: string;
  image?: string | null;
  size: string;
  color?: string | null;
  price: number;
  quantity: number;
  customDesign?: any;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  tax: number;
  total: number;
  couponCode?: string | null;
  trackingId?: string | null;
  createdAt: string;
  address: {
    fullName: string;
    phone: string;
    email: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    pincode: string;
  };
  items: OrderItem[];
  user?: { id: string; name: string; email: string } | null;
  payment?: any;
}

export interface DesignConfig {
  bodyColor: string;
  laceColor: string;
  soleColor: string;
  logoColor: string;
  accentColor: string;
  material: 'leather' | 'suede' | 'mesh' | 'knit' | 'canvas';
}
