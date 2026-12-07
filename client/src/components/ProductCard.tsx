import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Box, Heart, Plus, ShoppingBag } from 'lucide-react';
import type { Product } from '@/lib/types';
import { useApp } from '@/store/AppContext';
import { formatINR } from '@/lib/format';
import { Badge, Button, Modal, QuantityStepper, Rating, cx } from './ui';

const TINTS = [
  'from-[#D9EFE6]/70 to-bg',
  'from-[#F9E1E8]/80 to-bg',
  'from-[#E4EBFF]/80 to-bg',
  'from-[#FBEDC5]/80 to-bg',
  'from-[#EFE2FB]/80 to-bg',
  'from-[#FBE0D8]/80 to-bg',
  'from-[#E3F2D8]/80 to-bg',
  'from-[#F3F0E6]/80 to-bg',
];

export default function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { addToCart, toggleWishlist, wishlistIds } = useApp();
  const [quickOpen, setQuickOpen] = useState(false);
  const [size, setSize] = useState<string>('');
  const [color, setColor] = useState<string>(product.colors[0]?.name || '');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const wishlisted = wishlistIds.includes(product.id);
  const tint = TINTS[index % TINTS.length];

  // Subtle 3D tilt on pointer movement.
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [5, -5]), { stiffness: 180, damping: 18 });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-6, 6]), { stiffness: 180, damping: 18 });

  const availableSizes = useMemo(() => product.sizes.filter((s) => s.stock > 0), [product.sizes]);

  const handleMove = (e: React.MouseEvent) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const resetTilt = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const openQuickAdd = () => {
    setSize(availableSizes[0]?.size || product.sizes[0]?.size || '');
    setQuickOpen(true);
  };

  const confirmAdd = async () => {
    if (!size) return;
    setAdding(true);
    const ok = await addToCart({ product, size, color: color || null, quantity });
    setAdding(false);
    if (ok) {
      setQuickOpen(false);
      setQuantity(1);
    }
  };

  const priceOff = product.mrp - product.price;

  return (
    <>
      <motion.div
        ref={cardRef}
        onMouseMove={handleMove}
        onMouseLeave={resetTilt}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-card transition-shadow duration-300 hover:shadow-lift"
      >
        <div className={cx('relative aspect-[4/5] overflow-hidden bg-gradient-to-br', tint)}>
          <Link to={`/product/${product.slug}`} aria-label={product.name} className="block h-full w-full">
            <img
              src={product.image || '/images/shoe-1.jpg'}
              alt={product.name}
              loading="lazy"
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg'; }}
              className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06]"
            />
          </Link>

          <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {product.discountPercent > 0 && (
              <Badge tone="coral" className="pointer-events-auto">
                {product.discountPercent}% off
              </Badge>
            )}
            {product.isNew && <Badge tone="ink">New arrival</Badge>}
            {product.isBestseller && <Badge tone="mint">Bestseller</Badge>}
          </div>

          <button
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(product.id);
            }}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            aria-pressed={wishlisted}
            className={cx(
              'absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur transition-all',
              wishlisted
                ? 'border-coral/30 bg-peach text-coral'
                : 'border-white/70 bg-white/80 text-ink/60 hover:bg-white hover:text-coral',
            )}
          >
            <Heart className={cx('h-4 w-4', wishlisted && 'fill-coral')} />
          </button>

          {!product.inStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/55 backdrop-blur-[1px]">
              <span className="rounded-full bg-ink px-4 py-1.5 font-grotesk text-[10px] uppercase tracking-[0.18em] text-white">
                Sold out
              </span>
            </div>
          )}

          {/* Hover actions */}
          <div className="absolute inset-x-3 bottom-3 flex translate-y-3 gap-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <button
              onClick={openQuickAdd}
              disabled={!product.inStock}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink/95 py-2.5 font-outfit text-[12px] font-medium text-white backdrop-blur transition-colors hover:bg-accent disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> Quick add
            </button>
            <Link
              to={`/product/${product.slug}#3d`}
              className="flex items-center justify-center gap-1.5 rounded-full border border-white/70 bg-white/90 px-3.5 py-2.5 font-outfit text-[12px] font-medium text-ink backdrop-blur transition-colors hover:bg-white"
            >
              <Box className="h-3.5 w-3.5" /> 3D
            </Link>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-grotesk text-[9.5px] uppercase tracking-[0.18em] text-muted">{product.brand}</p>
            <Rating value={product.rating} count={product.reviewCount} size={11} showValue={false} />
          </div>

          <Link to={`/product/${product.slug}`} className="mt-1 block">
            <h3 className="line-clamp-2 font-outfit text-[14px] font-medium leading-snug text-ink transition-colors group-hover:text-accent">
              {product.name}
            </h3>
          </Link>

          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-outfit text-[15px] font-semibold">{formatINR(product.price)}</span>
            {priceOff > 0 && (
              <>
                <span className="font-grotesk text-[11.5px] text-muted line-through">{formatINR(product.mrp)}</span>
                <span className="font-grotesk text-[11px] font-medium text-coral">
                  Save {formatINR(priceOff)}
                </span>
              </>
            )}
          </div>

          <div className="mt-auto flex flex-wrap gap-1 pt-3">
            {product.sizes.slice(0, 6).map((s) => (
              <span
                key={s.size}
                className={cx(
                  'rounded-md border px-1.5 py-0.5 font-grotesk text-[9.5px]',
                  s.stock > 0
                    ? 'border-line text-muted'
                    : 'border-dashed border-line/70 text-muted/40 line-through',
                )}
              >
                {s.size.replace('UK ', '')}
              </span>
            ))}
            {product.sizes.length > 6 && (
              <span className="px-1 font-grotesk text-[9.5px] text-muted">+{product.sizes.length - 6}</span>
            )}
          </div>
        </div>
      </motion.div>

      <Modal
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        title={product.name}
        width="max-w-md"
        footer={
          <Button full loading={adding} onClick={confirmAdd} disabled={!size} className="py-3">
            <ShoppingBag className="h-4 w-4" /> Add to bag · {formatINR(product.price * quantity)}
          </Button>
        }
      >
        <div className="flex gap-4">
          <div className="h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-bg-alt">
            <img src={product.image || '/images/shoe-1.jpg'} alt={product.name} className="h-full w-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg'; }} />
          </div>
          <div className="min-w-0">
            <p className="font-grotesk text-[10px] uppercase tracking-[0.16em] text-muted">{product.brand}</p>
            <p className="mt-1 font-outfit text-[15px] font-medium">{product.name}</p>
            <p className="mt-1 text-[13px]">
              <span className="font-semibold">{formatINR(product.price)}</span>{' '}
              <span className="text-muted line-through">{formatINR(product.mrp)}</span>
            </p>
          </div>
        </div>

        <div className="mt-5">
          <p className="label mb-2">Select size (UK)</p>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <button
                key={s.size}
                onClick={() => setSize(s.size)}
                disabled={s.stock === 0}
                className={cx(
                  'min-w-[62px] rounded-xl border px-3 py-2 font-outfit text-[12.5px] transition-all',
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
          {size && (
            <p className="mt-2 text-[11px] text-muted">
              {product.sizes.find((s) => s.size === size)?.stock || 0} in stock · free 7-day exchange
            </p>
          )}
        </div>

        {product.colors.length > 0 && (
          <div className="mt-5">
            <p className="label mb-2">Colour</p>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((c) => (
                <button
                  key={c.id || c.name}
                  onClick={() => setColor(c.name)}
                  aria-label={c.name}
                  title={c.name}
                  className={cx(
                    'h-8 w-8 rounded-full border-2 transition-all',
                    color === c.name ? 'border-ink p-0.5' : 'border-line hover:border-muted',
                  )}
                >
                  <span className="block h-full w-full rounded-full" style={{ backgroundColor: c.hex }} />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between">
          <p className="label">Quantity</p>
          <QuantityStepper value={quantity} onChange={setQuantity} max={10} />
        </div>
      </Modal>
    </>
  );
}
