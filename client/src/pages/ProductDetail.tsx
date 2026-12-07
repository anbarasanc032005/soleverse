import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Box,
  Check,
  ChevronRight,
  Heart,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import Sneaker3D, { DEFAULT_CONFIG, type ViewPreset } from '@/components/Sneaker3D';
import ProductCard from '@/components/ProductCard';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  Rating,
  Textarea,
  cx,
} from '@/components/ui';
import { useApp } from '@/store/AppContext';
import { apiGet, apiPost } from '@/lib/api';
import type { Product, Review } from '@/lib/types';
import { formatDate, formatINR } from '@/lib/format';

const VIEW_TABS: { id: ViewPreset; label: string }[] = [
  { id: 'three-quarter', label: '3/4' },
  { id: 'side', label: 'Side' },
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'top', label: 'Top' },
  { id: 'sole', label: 'Sole' },
];

const SIZE_GUIDE = [
  ['UK 6', 'EU 40', 'US 7', '24.5 cm'],
  ['UK 7', 'EU 41', 'US 8', '25.4 cm'],
  ['UK 8', 'EU 42', 'US 9', '26.2 cm'],
  ['UK 9', 'EU 43', 'US 10', '27.1 cm'],
  ['UK 10', 'EU 44', 'US 11', '27.9 cm'],
  ['UK 11', 'EU 45', 'US 12', '28.8 cm'],
];

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlistIds, user, toast } = useApp();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [breakdown, setBreakdown] = useState<{ star: number; count: number }[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [activeImage, setActiveImage] = useState(0);
  const [show3D, setShow3D] = useState(false);
  const [view, setView] = useState<ViewPreset>('three-quarter');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState<'description' | 'specs' | 'reviews'>('description');
  const [sizeGuide, setSizeGuide] = useState(false);
  const [zoom, setZoom] = useState({ active: false, x: 50, y: 50 });
  const [pincode, setPincode] = useState('');
  const [delivery, setDelivery] = useState<any>(null);
  const [checkingPin, setCheckingPin] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', body: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const imgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setShow3D(false);
    setActiveImage(0);
    setSize('');
    setQuantity(1);
    apiGet<{
      product: Product;
      reviews: Review[];
      ratingBreakdown: { star: number; count: number }[];
      related: Product[];
    }>(`/products/${slug}`)
      .then((data) => {
        if (cancelled) return;
        setProduct(data.product);
        setReviews(data.reviews);
        setBreakdown(data.ratingBreakdown);
        setRelated(data.related);
        setColor(data.product.colors[0]?.name || '');
        const firstInStock = data.product.sizes.find((s) => s.stock > 0);
        setSize(firstInStock?.size || '');
        if (window.location.hash === '#3d') setShow3D(true);
      })
      .catch(() => !cancelled && setNotFound(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const selectedSize = useMemo(
    () => product?.sizes.find((s) => s.size === size),
    [product, size],
  );
  const wishlisted = product ? wishlistIds.includes(product.id) : false;

  if (loading) {
    return (
      <div className="container-x grid gap-10 py-12 lg:grid-cols-2">
        <div className="skeleton aspect-square rounded-3xl" />
        <div className="space-y-4">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton h-9 w-3/4" />
          <div className="skeleton h-6 w-32" />
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-12 w-full" />
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="container-x py-20">
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title="This pair is not available"
          message="It may have sold out or been moved. Explore the current range instead."
          action={<Button to="/collections">Browse collections</Button>}
        />
      </div>
    );
  }

  const images = product.images.length ? product.images : [{ url: product.image || '', alt: product.name }];

  const handleAdd = async (goToCheckout = false) => {
    if (!size) {
      toast('Select a size first.', 'error');
      return;
    }
    if (selectedSize && selectedSize.stock <= 0) {
      toast('That size just went out of stock. Pick another.', 'error');
      return;
    }
    setAdding(true);
    const ok = await addToCart({ product, size, color, quantity });
    setAdding(false);
    if (ok && goToCheckout) navigate('/checkout');
  };

  const checkPincode = async () => {
    if (!/^[1-9][0-9]{5}$/.test(pincode)) {
      toast('Enter a valid 6-digit PIN code.', 'error');
      return;
    }
    setCheckingPin(true);
    try {
      const data = await apiPost('/pincode/check', { pincode });
      setDelivery(data);
    } catch {
      toast('Could not check that PIN code right now.', 'error');
    } finally {
      setCheckingPin(false);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate(`/login?next=/product/${product.slug}`);
      return;
    }
    setSubmittingReview(true);
    try {
      await apiPost('/reviews', { productId: product.id, ...reviewForm });
      toast('Thanks — your review is live.');
      const data = await apiGet<any>(`/products/${product.slug}`);
      setReviews(data.reviews);
      setBreakdown(data.ratingBreakdown);
      setProduct(data.product);
      setReviewForm({ rating: 5, title: '', body: '' });
    } catch (err: any) {
      toast(err?.message || 'Could not submit your review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="pb-10">
      {/* Breadcrumb */}
      <div className="border-b border-line bg-white">
        <div className="container-x flex items-center gap-1.5 overflow-x-auto py-3 font-grotesk text-[10px] uppercase tracking-[0.14em] text-muted">
          <Link to="/" className="hover:text-ink">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <Link to={`/${product.department}`} className="capitalize hover:text-ink">
            {product.department}
          </Link>
          <ChevronRight className="h-3 w-3" />
          {product.category && (
            <>
              <Link to={`/${product.department}?category=${product.category.slug}`} className="hover:text-ink">
                {product.category.name}
              </Link>
              <ChevronRight className="h-3 w-3" />
            </>
          )}
          <span className="truncate text-ink">{product.name}</span>
        </div>
      </div>

      <div className="container-x grid gap-10 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        {/* Gallery */}
        <div>
          <div className="flex gap-3">
            <div className="hidden w-[72px] shrink-0 flex-col gap-2 sm:flex">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setActiveImage(i);
                    setShow3D(false);
                  }}
                  className={cx(
                    'aspect-square overflow-hidden rounded-xl border transition-all',
                    activeImage === i && !show3D ? 'border-ink' : 'border-line hover:border-muted',
                  )}
                  aria-label={`View image ${i + 1}`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" loading="lazy" onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg'; }} />
                </button>
              ))}
              <button
                onClick={() => setShow3D(true)}
                className={cx(
                  'flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border text-[9px] font-medium uppercase tracking-wider transition-all',
                  show3D ? 'border-ink bg-ink text-white' : 'border-line bg-bg-alt text-muted hover:border-muted',
                )}
              >
                <Box className="h-4 w-4" /> 3D
              </button>
            </div>

            <div className="min-w-0 flex-1">
              <div
                ref={imgRef}
                className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-line bg-bg-alt"
                onMouseMove={(e) => {
                  const rect = imgRef.current?.getBoundingClientRect();
                  if (!rect) return;
                  setZoom({
                    active: true,
                    x: ((e.clientX - rect.left) / rect.width) * 100,
                    y: ((e.clientY - rect.top) / rect.height) * 100,
                  });
                }}
                onMouseLeave={() => setZoom((z) => ({ ...z, active: false }))}
              >
                {show3D ? (
                  <>
                    <Sneaker3D
                      config={{
                        ...DEFAULT_CONFIG,
                        bodyColor: product.colors[0]?.hex || '#F6F5F1',
                        soleColor: '#F6F5F1',
                        logoColor: '#6C63FF',
                        laceColor: product.colors[1]?.hex || '#20242A',
                        material: (['leather', 'suede', 'knit', 'mesh', 'canvas'].includes(
                          product.material.toLowerCase(),
                        )
                          ? product.material.toLowerCase()
                          : 'leather') as any,
                      }}
                      view={view}
                      className="h-full w-full"
                    />
                    <div className="absolute inset-x-3 bottom-3 flex flex-wrap gap-1.5">
                      {VIEW_TABS.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => setView(v.id)}
                          className={cx(
                            'rounded-full border px-2.5 py-1 font-grotesk text-[9.5px] uppercase tracking-[0.12em] backdrop-blur transition-colors',
                            view === v.id
                              ? 'border-ink bg-ink text-white'
                              : 'border-line bg-white/85 text-muted hover:text-ink',
                          )}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <img src={images[activeImage]?.url}
                    alt={product.name}
                    className="h-full w-full object-cover transition-transform duration-200"
                    style={
                      zoom.active
                        ? { transform: 'scale(1.9)', transformOrigin: `${zoom.x}% ${zoom.y}%` }
                        : undefined
                    }
                  onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg'; }} />
                )}

                <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
                  {product.discountPercent > 0 && <Badge tone="coral">{product.discountPercent}% off</Badge>}
                  {product.isNew && <Badge tone="ink">New</Badge>}
                </div>
              </div>

              <div className="mt-3 flex gap-2 overflow-x-auto sm:hidden">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setShow3D(false);
                      setActiveImage(i);
                    }}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line"
                  >
                    <img src={img.url} alt="" className="h-full w-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg'; }} />
                  </button>
                ))}
                <button
                  onClick={() => setShow3D(true)}
                  className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-line bg-bg-alt text-[9px] uppercase text-muted"
                >
                  <Box className="h-4 w-4" /> 3D
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Info */}
        <div>
          <div className="flex items-center justify-between">
            <p className="font-grotesk text-[10.5px] uppercase tracking-[0.2em] text-muted">{product.brand}</p>
            <p className="font-grotesk text-[9.5px] uppercase tracking-[0.14em] text-muted">SKU {product.sku}</p>
          </div>

          <h1 className="mt-2 font-sora text-[clamp(1.6rem,3vw,2.3rem)] font-semibold leading-tight">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Rating value={product.rating} count={product.reviewCount} />
            <span className="h-3 w-px bg-line" />
            <button onClick={() => setTab('reviews')} className="font-grotesk text-[10.5px] uppercase tracking-[0.14em] text-accent hover:underline">
              {product.reviewCount} reviews
            </button>
            {product.isBestseller && <Badge tone="mint">Bestseller</Badge>}
          </div>

          <div className="mt-5 flex flex-wrap items-end gap-3">
            <span className="font-sora text-[26px] font-semibold leading-none">{formatINR(product.price)}</span>
            {product.mrp > product.price && (
              <>
                <span className="font-grotesk text-[14px] text-muted line-through">{formatINR(product.mrp)}</span>
                <span className="font-outfit text-[13px] font-medium text-coral">
                  {product.discountPercent}% off
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-[11.5px] text-muted">Inclusive of all taxes · free delivery above ₹1,499</p>

          {/* Colours */}
          {product.colors.length > 0 && (
            <div className="mt-6">
              <p className="label mb-2">Colour · {color}</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c.id || c.name}
                    onClick={() => setColor(c.name)}
                    aria-label={c.name}
                    className={cx(
                      'flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all',
                      color === c.name ? 'border-ink' : 'border-line hover:border-muted',
                    )}
                  >
                    <span className="block h-6 w-6 rounded-full" style={{ backgroundColor: c.hex }} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sizes */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <p className="label">Select size (UK)</p>
              <button
                onClick={() => setSizeGuide(true)}
                className="flex items-center gap-1 font-grotesk text-[10px] uppercase tracking-[0.12em] text-accent hover:underline"
              >
                <Ruler className="h-3 w-3" /> Size guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s.size}
                  onClick={() => setSize(s.size)}
                  disabled={s.stock === 0}
                  className={cx(
                    'min-w-[64px] rounded-xl border px-3 py-2.5 font-outfit text-[13px] transition-all',
                    size === s.size
                      ? 'border-ink bg-ink text-white'
                      : s.stock === 0
                        ? 'cursor-not-allowed border-dashed border-line text-muted/40'
                        : 'border-line bg-white text-ink hover:border-ink/40',
                  )}
                >
                  {s.size.replace('UK ', '')}
                </button>
              ))}
            </div>
            {selectedSize && (
              <p className={cx('mt-2 text-[11.5px]', selectedSize.stock > 0 ? 'text-[#2f6b56]' : 'text-coral')}>
                {selectedSize.stock > 0
                  ? `In stock · ${selectedSize.stock} left in this size`
                  : 'Out of stock in this size'}
              </p>
            )}
          </div>

          {/* Quantity + actions */}
          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center rounded-full border border-line bg-white p-1">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-bg-alt"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[2rem] text-center font-grotesk text-[13px]">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-bg-alt"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              onClick={() => toggleWishlist(product.id)}
              aria-label="Add to wishlist"
              className={cx(
                'flex h-11 w-11 items-center justify-center rounded-full border transition-colors',
                wishlisted ? 'border-coral/40 bg-peach text-coral' : 'border-line bg-white text-ink/60 hover:text-coral',
              )}
            >
              <Heart className={cx('h-4 w-4', wishlisted && 'fill-coral')} />
            </button>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button onClick={() => handleAdd(false)} loading={adding} className="py-3.5">
              <ShoppingBag className="h-4 w-4" /> Add to bag
            </Button>
            <Button onClick={() => handleAdd(true)} variant="accent" disabled={adding} className="py-3.5">
              Buy now
            </Button>
          </div>

          {/* Delivery checker */}
          <div className="mt-6 rounded-2xl border border-line bg-white p-4">
            <p className="label mb-2">Check delivery</p>
            <div className="flex gap-2">
              <Input
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit PIN code"
                inputMode="numeric"
                className="py-2.5 text-[13px]"
                aria-label="PIN code"
              />
              <Button variant="ghost" onClick={checkPincode} loading={checkingPin} className="shrink-0 py-2.5">
                Check
              </Button>
            </div>
            {delivery && (
              <div className="mt-3 space-y-1.5 text-[12px]">
                <p className={delivery.serviceable ? 'text-[#2f6b56]' : 'text-coral'}>
                  {delivery.message}
                </p>
                {delivery.serviceable && (
                  <>
                    <p className="text-muted">Region: {delivery.region}</p>
                    <p className="text-muted">Cash on delivery available</p>
                  </>
                )}
              </div>
            )}
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3">
              {[
                { icon: Truck, label: 'Free ship ₹1,499+' },
                { icon: RefreshCw, label: '7-day exchange' },
                { icon: ShieldCheck, label: 'Genuine product' },
              ].map((b) => (
                <div key={b.label} className="flex flex-col items-center gap-1 text-center">
                  <b.icon className="h-4 w-4 text-accent" strokeWidth={1.6} />
                  <span className="text-[10px] leading-tight text-muted">{b.label}</span>
                </div>
              ))}
            </div>
          </div>

          <ul className="mt-5 space-y-1.5">
            {product.highlights.slice(0, 4).map((h) => (
              <li key={h} className="flex items-start gap-2 text-[12.5px] text-ink/75">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2f6b56]" /> {h}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Tabs */}
      <div className="container-x mt-6">
        <div className="rounded-3xl border border-line bg-white">
          <div className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-3">
            {[
              { id: 'description', label: 'Description' },
              { id: 'specs', label: 'Specifications' },
              { id: 'reviews', label: `Reviews (${product.reviewCount})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={cx(
                  'whitespace-nowrap rounded-t-xl px-4 py-2.5 font-outfit text-[13px] transition-colors',
                  tab === t.id ? 'border-b-2 border-ink text-ink' : 'text-muted hover:text-ink',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {tab === 'description' && (
              <div className="max-w-3xl">
                <p className="text-[13.5px] leading-relaxed text-ink/80">{product.description}</p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {[
                    { label: 'Material', value: product.material },
                    { label: 'Department', value: product.department },
                    { label: 'Closure', value: product.department === 'kids' ? 'Hook-and-loop' : 'Lace-up' },
                    { label: 'Care', value: 'Wipe clean, air dry away from direct sun' },
                  ].map((row) => (
                    <div key={row.label} className="rounded-xl bg-bg px-4 py-3">
                      <p className="font-grotesk text-[9.5px] uppercase tracking-[0.16em] text-muted">{row.label}</p>
                      <p className="mt-0.5 font-outfit text-[13px] capitalize">{row.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'specs' && (
              <table className="w-full max-w-2xl text-[13px]">
                <tbody>
                  {product.specifications.map((spec) => (
                    <tr key={spec.label} className="border-b border-line last:border-0">
                      <td className="py-2.5 pr-4 text-muted">{spec.label}</td>
                      <td className="py-2.5 font-medium">{spec.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === 'reviews' && (
              <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
                <div>
                  <div className="rounded-2xl bg-bg p-5 text-center">
                    <p className="font-sora text-4xl font-semibold">{product.rating.toFixed(1)}</p>
                    <Rating value={product.rating} showValue={false} className="mt-1 justify-center" />
                    <p className="mt-1 font-grotesk text-[10px] uppercase tracking-[0.14em] text-muted">
                      {product.reviewCount} ratings
                    </p>
                  </div>
                  <div className="mt-4 space-y-1.5">
                    {breakdown.map((row) => {
                      const total = breakdown.reduce((s, r) => s + r.count, 0) || 1;
                      return (
                        <div key={row.star} className="flex items-center gap-2 text-[11.5px]">
                          <span className="w-8 text-muted">{row.star}★</span>
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-bg-alt">
                            <div
                              className="h-full rounded-full bg-[#F5B942]"
                              style={{ width: `${(row.count / total) * 100}%` }}
                            />
                          </div>
                          <span className="w-6 text-right text-muted">{row.count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="space-y-4">
                    {reviews.length === 0 ? (
                      <p className="text-[13px] text-muted">No reviews yet. Be the first to write one.</p>
                    ) : (
                      reviews.map((r) => (
                        <div key={r.id} className="rounded-2xl border border-line p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lavender font-outfit text-[11px] font-medium text-accent">
                                {r.name.charAt(0).toUpperCase()}
                              </span>
                              <div>
                                <p className="font-outfit text-[12.5px] font-medium">{r.name}</p>
                                <p className="font-grotesk text-[9px] uppercase tracking-[0.12em] text-muted">
                                  {formatDate(r.createdAt)} {r.isVerified && '· Verified buyer'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={cx(
                                    'h-3 w-3',
                                    i < r.rating ? 'fill-[#F5B942] text-[#F5B942]' : 'fill-line text-line',
                                  )}
                                />
                              ))}
                            </div>
                          </div>
                          {r.title && <p className="mt-2.5 font-outfit text-[13px] font-medium">{r.title}</p>}
                          <p className="mt-1 text-[12.5px] leading-relaxed text-ink/75">{r.body}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={submitReview} className="mt-6 rounded-2xl border border-line bg-bg p-4">
                    <p className="font-outfit text-[13px] font-medium">Write a review</p>
                    <div className="mt-3 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star
                            className={cx(
                              'h-5 w-5 transition-colors',
                              star <= reviewForm.rating ? 'fill-[#F5B942] text-[#F5B942]' : 'fill-line text-line',
                            )}
                          />
                        </button>
                      ))}
                    </div>
                    <Field label="Headline" className="mt-3">
                      <Input
                        value={reviewForm.title}
                        onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                        placeholder="Sums up your experience"
                        maxLength={90}
                      />
                    </Field>
                    <Field label="Your review" className="mt-3">
                      <Textarea
                        value={reviewForm.body}
                        onChange={(e) => setReviewForm((f) => ({ ...f, body: e.target.value }))}
                        placeholder="How is the fit, comfort and build?"
                        required
                        minLength={10}
                      />
                    </Field>
                    <Button type="submit" loading={submittingReview} className="mt-3 py-2.5">
                      {user ? 'Submit review' : 'Sign in to review'}
                    </Button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3D section */}
      <div className="container-x mt-10" id="3d">
        <div className="grid overflow-hidden rounded-3xl border border-line bg-white lg:grid-cols-[1fr_1fr]">
          <div className="h-[340px] border-b border-line lg:h-[420px] lg:border-b-0 lg:border-r">
            <Sneaker3D
              config={{
                ...DEFAULT_CONFIG,
                bodyColor: product.colors[0]?.hex || '#F6F5F1',
                soleColor: '#F6F5F1',
                logoColor: product.colors[1]?.hex || '#6C63FF',
                material: 'leather',
              }}
              view={view}
            />
          </div>
          <div className="flex flex-col justify-center p-6 sm:p-9">
            <Badge tone="accent">
              <Box className="h-3 w-3" /> 360° product viewer
            </Badge>
            <h2 className="mt-3 font-sora text-xl font-semibold">Inspect it from every angle</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              A real interactive model — drag to rotate, scroll to zoom, or tap a preset view. Rotate to
              the sole view to see the outsole pattern.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {VIEW_TABS.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setView(v.id)}
                  className={cx(
                    'rounded-full border px-3 py-1.5 font-grotesk text-[10px] uppercase tracking-[0.12em] transition-colors',
                    view === v.id ? 'border-ink bg-ink text-white' : 'border-line text-muted hover:text-ink',
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <Link to="/studio" className="btn-primary mt-5 w-fit">
              Customise this pair in the studio
            </Link>
          </div>
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <div className="container-x mt-12">
          <div className="flex items-end justify-between">
            <h2 className="font-sora text-xl font-semibold sm:text-2xl">You may also like</h2>
            <Link to={`/${product.department}`} className="label link-underline text-ink">
              View all
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {related.slice(0, 4).map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </div>
      )}

      <Modal open={sizeGuide} onClose={() => setSizeGuide(false)} title="Size guide" width="max-w-md">
        <p className="text-[12.5px] text-muted">
          Measure your foot heel-to-toe while standing. If you are between sizes, size up for sneakers.
        </p>
        <table className="mt-4 w-full text-[12.5px]">
          <thead>
            <tr className="border-b border-line text-left font-grotesk text-[9.5px] uppercase tracking-[0.14em] text-muted">
              <th className="py-2">UK</th>
              <th className="py-2">EU</th>
              <th className="py-2">US</th>
              <th className="py-2">Foot length</th>
            </tr>
          </thead>
          <tbody>
            {SIZE_GUIDE.map((row) => (
              <tr key={row[0]} className="border-b border-line last:border-0">
                {row.map((cell) => (
                  <td key={cell} className="py-2">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Modal>
    </div>
  );
}
