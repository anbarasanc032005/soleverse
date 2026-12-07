import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { api, apiDelete, apiGet, apiPatch, apiPost, getAccessToken, setAccessToken } from '@/lib/api';
import type { Cart, CartItem, Product, User } from '@/lib/types';
import { computeTotals, emptyCart, lineKey } from '@/lib/cart';

const GUEST_CART_KEY = 'sv_guest_cart';
const GUEST_WISHLIST_KEY = 'sv_guest_wishlist';
const COUPON_KEY = 'sv_coupon';

export interface Coupon {
  code: string;
  discount: number;
  description?: string;
}

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextValue {
  user: User | null;
  authLoading: boolean;
  isAdmin: boolean;
  cart: Cart;
  cartLoading: boolean;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (payload: {
    product: Product;
    size: string;
    color?: string | null;
    quantity?: number;
    designId?: string;
    designPrice?: number;
  }) => Promise<boolean>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
  coupon: Coupon | null;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  wishlistLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { name: string; email: string; password: string; phone?: string }) => Promise<User>;
  logout: () => Promise<void>;
  toast: (message: string, type?: Toast['type']) => void;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const readGuestCart = (): CartItem[] => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const readGuestWishlist = (): string[] => {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [guestItems, setGuestItems] = useState<CartItem[]>(() =>
    typeof window === 'undefined' ? [] : readGuestCart(),
  );
  const [serverCart, setServerCart] = useState<Cart | null>(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [coupon, setCoupon] = useState<Coupon | null>(() => {
    try {
      const raw = localStorage.getItem(COUPON_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [guestWishlist, setGuestWishlist] = useState<string[]>(() =>
    typeof window === 'undefined' ? [] : readGuestWishlist(),
  );
  const [serverWishlist, setServerWishlist] = useState<string[]>([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const toastId = useRef(0);

  const toast = useCallback((message: string, type: Toast['type'] = 'success') => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist guest cart + wishlist.
  useEffect(() => {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guestItems));
  }, [guestItems]);

  useEffect(() => {
    localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(guestWishlist));
  }, [guestWishlist]);

  useEffect(() => {
    if (coupon) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
    else localStorage.removeItem(COUPON_KEY);
  }, [coupon]);

  const refreshCart = useCallback(async () => {
    if (!getAccessToken()) return;
    try {
      setCartLoading(true);
      const data = await apiGet<Cart>('/cart');
      setServerCart(data);
    } catch {
      /* keep previous cart on transient failure */
    } finally {
      setCartLoading(false);
    }
  }, []);

  const loadWishlist = useCallback(async () => {
    try {
      setWishlistLoading(true);
      const data = await apiGet<{ productIds: string[] }>('/wishlist');
      setServerWishlist(data.productIds);
    } catch {
      /* ignore */
    } finally {
      setWishlistLoading(false);
    }
  }, []);

  // Restore session on first load.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiGet<{ user: User }>('/auth/me');
        if (cancelled) return;
        setUser(data.user);
        await Promise.all([refreshCart(), loadWishlist()]);
      } catch {
        setAccessToken(null);
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshCart, loadWishlist]);

  const cart: Cart = useMemo(() => {
    if (user && serverCart) return serverCart;
    const items = guestItems;
    const totals = computeTotals(items, coupon?.discount || 0);
    return { items, ...totals };
  }, [user, serverCart, guestItems, coupon]);

  const wishlistIds = user ? serverWishlist : guestWishlist;

  const addToCart = useCallback(
    async ({
      product,
      size,
      color,
      quantity = 1,
      designId,
      designPrice,
    }: {
      product: Product;
      size: string;
      color?: string | null;
      quantity?: number;
      designId?: string;
      designPrice?: number;
    }) => {
      const price = designId ? designPrice ?? product.price : product.price;

      if (user) {
        try {
          const data = await apiPost<Cart>('/cart/items', {
            productId: product.id,
            size,
            color: color || null,
            quantity,
            designId: designId || null,
          });
          setServerCart(data);
          toast(`${product.name} added to your bag`);
          setCartOpen(true);
          return true;
        } catch (err: any) {
          toast(err?.message || 'Could not add this item to your bag.', 'error');
          return false;
        }
      }

      const key = lineKey(product.id, size, color);
      setGuestItems((prev) => {
        const existing = prev.find((item) => item.id === key);
        if (existing) {
          return prev.map((item) =>
            item.id === key ? { ...item, quantity: Math.min(10, item.quantity + quantity) } : item,
          );
        }
        const item: CartItem = {
          id: key,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          brand: product.brand,
          image: designId ? product.image : product.image,
          size,
          color: color || null,
          quantity,
          price,
          mrp: product.mrp,
          stock: product.sizes.find((s) => s.size === size)?.stock ?? 0,
          isCustom: Boolean(designId),
          design: designId ? { id: designId, name: product.name, config: {} } : null,
        };
        return [...prev, item];
      });
      toast(`${product.name} added to your bag`);
      setCartOpen(true);
      return true;
    },
    [user, toast],
  );

  const updateQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (user) {
        try {
          const data = await apiPatch<Cart>(`/cart/items/${itemId}`, { quantity });
          setServerCart(data);
        } catch (err: any) {
          toast(err?.message || 'Could not update the quantity.', 'error');
        }
        return;
      }
      setGuestItems((prev) =>
        quantity <= 0
          ? prev.filter((item) => item.id !== itemId)
          : prev.map((item) => (item.id === itemId ? { ...item, quantity } : item)),
      );
    },
    [user, toast],
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      if (user) {
        try {
          const data = await apiDelete<Cart>(`/cart/items/${itemId}`);
          setServerCart(data);
        } catch (err: any) {
          toast(err?.message || 'Could not remove the item.', 'error');
        }
        return;
      }
      setGuestItems((prev) => prev.filter((item) => item.id !== itemId));
    },
    [user, toast],
  );

  const clearCart = useCallback(async () => {
    if (user) {
      try {
        const data = await apiDelete<Cart>('/cart');
        setServerCart(data);
      } catch {
        /* ignore */
      }
      return;
    }
    setGuestItems([]);
    setCoupon(null);
  }, [user]);

  const applyCoupon = useCallback(
    async (code: string) => {
      try {
        const data = await apiPost<{
          valid: boolean;
          code?: string;
          discount: number;
          message: string;
          description?: string;
        }>('/coupons/validate', { code, subtotal: computeTotals(cart.items).subtotal });
        if (!data.valid) {
          toast(data.message, 'error');
          return false;
        }
        setCoupon({ code: data.code || code.toUpperCase(), discount: data.discount, description: data.description });
        toast(`Coupon ${data.code} applied — you saved ${'₹' + data.discount.toLocaleString('en-IN')}`);
        return true;
      } catch (err: any) {
        toast(err?.message || 'Could not validate that coupon.', 'error');
        return false;
      }
    },
    [cart.items, toast],
  );

  const removeCoupon = useCallback(() => setCoupon(null), []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (user) {
        try {
          const data = await apiPost<{ wishlisted: boolean }>('/wishlist/toggle', { productId });
          setServerWishlist((prev) =>
            data.wishlisted ? [...prev, productId] : prev.filter((id) => id !== productId),
          );
          toast(data.wishlisted ? 'Saved to your wishlist' : 'Removed from your wishlist', 'info');
        } catch (err: any) {
          toast(err?.message || 'Could not update your wishlist.', 'error');
        }
        return;
      }
      setGuestWishlist((prev) => {
        const next = prev.includes(productId)
          ? prev.filter((id) => id !== productId)
          : [...prev, productId];
        toast(next.includes(productId) ? 'Saved to your wishlist' : 'Removed from your wishlist', 'info');
        return next;
      });
    },
    [user, toast],
  );

  const afterAuth = useCallback(
    async (data: { accessToken: string; user: User }) => {
      setAccessToken(data.accessToken);
      setUser(data.user);
      // Merge anything the guest collected before signing in.
      const guest = readGuestCart();
      if (guest.length) {
        try {
          await apiPost<Cart>('/cart/merge', {
            items: guest.map((item) => ({
              productId: item.productId,
              size: item.size,
              color: item.color,
              quantity: item.quantity,
            })),
          });
          setGuestItems([]);
          localStorage.removeItem(GUEST_CART_KEY);
        } catch {
          /* keep guest cart if the merge fails */
        }
      }
      const wishes = readGuestWishlist();
      if (wishes.length) {
        try {
          await apiPost('/wishlist/sync', { productIds: wishes });
          setGuestWishlist([]);
          localStorage.removeItem(GUEST_WISHLIST_KEY);
        } catch {
          /* ignore */
        }
      }
      await Promise.all([refreshCart(), loadWishlist()]);
      return data.user;
    },
    [refreshCart, loadWishlist],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiPost<{ accessToken: string; user: User }>('/auth/login', { email, password });
      const signedIn = await afterAuth(data);
      toast(`Welcome back, ${signedIn.name.split(' ')[0]}`);
      return signedIn;
    },
    [afterAuth, toast],
  );

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; phone?: string }) => {
      const data = await apiPost<{ accessToken: string; user: User }>('/auth/register', payload);
      const created = await afterAuth(data);
      toast(`Welcome to SOLEVERSE, ${created.name.split(' ')[0]}`);
      return created;
    },
    [afterAuth, toast],
  );

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST', auth: false });
    } catch {
      /* ignore */
    }
    setAccessToken(null);
    setUser(null);
    setServerCart(null);
    setServerWishlist([]);
    setCoupon(null);
    toast('You have been signed out.', 'info');
  }, [toast]);

  const value: AppContextValue = {
    user,
    authLoading,
    isAdmin: user?.role === 'ADMIN',
    cart,
    cartLoading,
    cartOpen,
    setCartOpen,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
    refreshCart,
    coupon,
    applyCoupon,
    removeCoupon,
    wishlistIds,
    toggleWishlist,
    wishlistLoading,
    login,
    register,
    logout,
    toast,
    toasts,
    dismissToast,
    searchOpen,
    setSearchOpen,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
