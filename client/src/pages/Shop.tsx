import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import { Badge, Button, EmptyState, Select, cx } from '@/components/ui';
import { apiGet } from '@/lib/api';
import type { Category, Product } from '@/lib/types';
import { formatINR } from '@/lib/format';

interface Facets {
  brands: { value: string; count: number }[];
  materials: { value: string; count: number }[];
  colors: { value: string; count: number; hex: string }[];
  sizes: { value: string; count: number }[];
  categories: { slug: string; name: string; count: number }[];
  priceRange: { min: number; max: number };
  total: number;
}

const DEPARTMENTS: Record<string, { title: string; kicker: string; copy: string; image: string; accent: string; categories?: string[] }> = {
  men: {
    title: "Men's Collection",
    kicker: 'Street / Sport / Everyday',
    copy: 'Sharp silhouettes, engineered comfort and grip built for the pace of Indian streets.',
    image: '/images/shoe-3.jpg',
    accent: 'from-[#DCEEF2] via-bg to-bg',
  },
  women: {
    title: "Women's Collection",
    kicker: 'Soft Luxe / Movement',
    copy: 'Elegant forms with cloud-soft cushioning — made to move beautifully from day to night.',
    image: '/images/girl-1.jpg',
    accent: 'from-[#F7E8EC] via-bg to-bg',
  },
  kids: {
    title: "Kids' Collection",
    kicker: 'Play Ready / Tough & Fun',
    copy: 'Bright, comfy, play-proof pairs with easy fits and room to grow.',
    image: '/images/kid-3.jpg',
    accent: 'from-[#FFF0D6] via-bg to-bg',
  },
};

const SORT_OPTIONS = [
  { value: 'featured', label: 'Recommended' },
  { value: 'popular', label: 'Most popular' },
  { value: 'newest', label: 'Newest first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Customer rating' },
  { value: 'discount', label: 'Biggest discount' },
];

const DISCOUNTS = [10, 20, 30, 40];

const csv = (value: string | null) => (value ? value.split(',').filter(Boolean) : []);

export default function Shop({ department }: { department?: 'men' | 'women' | 'kids' }) {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const page = Number(params.get('page') || 1);
  const sort = params.get('sort') || 'featured';
  const q = params.get('q') || '';
  const categorySlug = params.get('category') || '';
  const selectedBrands = csv(params.get('brand'));
  const selectedSizes = csv(params.get('size'));
  const selectedColors = csv(params.get('color'));
  const selectedMaterials = csv(params.get('material'));
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const discount = params.get('discount') || '';
  const inStock = params.get('inStock') === 'true';

  const meta = department ? DEPARTMENTS[department] : null;

  const query = useMemo(
    () => ({
      department: department || undefined,
      category: categorySlug || undefined,
      q: q || undefined,
      brand: params.get('brand') || undefined,
      size: params.get('size') || undefined,
      color: params.get('color') || undefined,
      material: params.get('material') || undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
      discount: discount || undefined,
      inStock: inStock ? 'true' : undefined,
      sort,
      page,
      perPage: 12,
    }),
    [department, categorySlug, q, params, minPrice, maxPrice, discount, inStock, sort, page],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiGet<{ items: Product[]; total: number; totalPages: number }>('/products', query)
      .then((data) => {
        if (cancelled) return;
        setProducts(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      })
      .catch(() => {
        if (!cancelled) {
          setProducts([]);
          setTotal(0);
        }
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    apiGet<{ categories: Category[] }>('/categories', department ? { department } : {})
      .then((data) => !cancelled && setCategories(data.categories))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [department]);

  useEffect(() => {
    let cancelled = false;
    apiGet<Facets>('/products/facets', {
      department: department || undefined,
      collection: params.get('collection') || undefined,
    })
      .then((data) => !cancelled && setFacets(data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [department, params.get('collection')]);

  const update = (key: string, value: string | null, multi = false) => {
    const next = new URLSearchParams(params);
    if (!multi) {
      if (value) next.set(key, value);
      else next.delete(key);
    } else {
      const current = csv(next.get(key));
      const exists = current.includes(value || '');
      const updated = exists ? current.filter((v) => v !== value) : [...current, value || ''];
      if (updated.length) next.set(key, updated.join(','));
      else next.delete(key);
    }
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };

  const setPriceRange = (min: string, max: string) => {
    const next = new URLSearchParams(params);
    if (min) next.set('minPrice', min);
    else next.delete('minPrice');
    if (max) next.set('maxPrice', max);
    else next.delete('maxPrice');
    next.delete('page');
    setParams(next, { replace: true });
  };

  const clearAll = () => {
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    setParams(next, { replace: true });
  };

  const activeFilters = [
    categorySlug && { key: 'category', label: categories.find((c) => c.slug === categorySlug)?.name || categorySlug },
    ...selectedBrands.map((b) => ({ key: 'brand', label: b })),
    ...selectedSizes.map((s) => ({ key: 'size', label: s })),
    ...selectedColors.map((c) => ({ key: 'color', label: c })),
    ...selectedMaterials.map((m) => ({ key: 'material', label: m })),
    minPrice && { key: 'minPrice', label: `Min ${formatINR(Number(minPrice))}` },
    maxPrice && { key: 'maxPrice', label: `Max ${formatINR(Number(maxPrice))}` },
    discount && { key: 'discount', label: `${discount}%+ off` },
    inStock && { key: 'inStock', label: 'In stock' },
  ].filter(Boolean) as { key: string; label: string }[];

  const FilterPanel = (
    <div className="space-y-6">
      <div>
        <p className="label mb-3">Category</p>
        <div className="space-y-1">
          <button
            onClick={() => update('category', null)}
            className={cx(
              'flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[12.5px] transition-colors',
              !categorySlug ? 'bg-lavender/50 text-accent' : 'text-muted hover:bg-bg-alt hover:text-ink',
            )}
          >
            All {department ? 'footwear' : 'products'}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => update('category', cat.slug)}
              className={cx(
                'flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[12.5px] transition-colors',
                categorySlug === cat.slug ? 'bg-lavender/50 text-accent' : 'text-muted hover:bg-bg-alt hover:text-ink',
              )}
            >
              {cat.name}
              <span className="font-grotesk text-[10px] opacity-60">{cat.productCount ?? ''}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-line pt-5">
        <p className="label mb-3">Price (₹)</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder={String(facets?.priceRange.min ?? 0)}
            defaultValue={minPrice}
            onBlur={(e) => setPriceRange(e.target.value, maxPrice)}
            className="field py-2 text-[12.5px]"
            aria-label="Minimum price"
          />
          <span className="text-muted">â€“</span>
          <input
            type="number"
            placeholder={String(facets?.priceRange.max ?? 15000)}
            defaultValue={maxPrice}
            onBlur={(e) => setPriceRange(minPrice, e.target.value)}
            className="field py-2 text-[12.5px]"
            aria-label="Maximum price"
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            ['0', '1499'],
            ['1500', '2999'],
            ['3000', '4999'],
            ['5000', ''],
          ].map(([min, max]) => (
            <button
              key={`${min}-${max}`}
              onClick={() => setPriceRange(min, max)}
              className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-ink/30 hover:text-ink"
            >
              {max ? `${formatINR(Number(min))} â€“ ${formatINR(Number(max))}` : `${formatINR(Number(min))}+`}
            </button>
          ))}
        </div>
      </div>

      {facets && facets.sizes.length > 0 && (
        <div className="border-t border-line pt-5">
          <p className="label mb-3">Size (UK)</p>
          <div className="flex flex-wrap gap-1.5">
            {facets.sizes.map((s) => (
              <button
                key={s.value}
                onClick={() => update('size', s.value, true)}
                className={cx(
                  'min-w-[46px] rounded-lg border px-2 py-1.5 font-grotesk text-[11px] transition-colors',
                  selectedSizes.includes(s.value)
                    ? 'border-ink bg-ink text-white'
                    : 'border-line text-muted hover:border-ink/30 hover:text-ink',
                )}
              >
                {s.value.replace('UK ', '')}
              </button>
            ))}
          </div>
        </div>
      )}

      {facets && facets.brands.length > 0 && (
        <div className="border-t border-line pt-5">
          <p className="label mb-3">Brand</p>
          <div className="space-y-1.5">
            {facets.brands.map((b) => (
              <label key={b.value} className="flex cursor-pointer items-center gap-2.5 text-[12.5px] text-muted hover:text-ink">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(b.value)}
                  onChange={() => update('brand', b.value, true)}
                  className="h-3.5 w-3.5 rounded border-line text-accent accent-[#6C63FF]"
                />
                <span className="flex-1">{b.value}</span>
                <span className="font-grotesk text-[10px] opacity-60">{b.count}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {facets && facets.colors.length > 0 && (
        <div className="border-t border-line pt-5">
          <p className="label mb-3">Colour</p>
          <div className="flex flex-wrap gap-2">
            {facets.colors.map((c) => (
              <button
                key={c.value}
                onClick={() => update('color', c.value, true)}
                title={c.value}
                aria-label={c.value}
                className={cx(
                  'h-7 w-7 rounded-full border-2 transition-all',
                  selectedColors.includes(c.value) ? 'border-ink p-0.5' : 'border-line hover:border-muted',
                )}
              >
                <span className="block h-full w-full rounded-full" style={{ backgroundColor: c.hex }} />
              </button>
            ))}
          </div>
        </div>
      )}

      {facets && facets.materials.length > 0 && (
        <div className="border-t border-line pt-5">
          <p className="label mb-3">Material</p>
          <div className="flex flex-wrap gap-1.5">
            {facets.materials.map((m) => (
              <button
                key={m.value}
                onClick={() => update('material', m.value, true)}
                className={cx(
                  'rounded-full border px-2.5 py-1 text-[11px] transition-colors',
                  selectedMaterials.includes(m.value)
                    ? 'border-ink bg-ink text-white'
                    : 'border-line text-muted hover:border-ink/30 hover:text-ink',
                )}
              >
                {m.value}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-line pt-5">
        <p className="label mb-3">Discount</p>
        <div className="flex flex-wrap gap-1.5">
          {DISCOUNTS.map((d) => (
            <button
              key={d}
              onClick={() => update('discount', discount === String(d) ? null : String(d))}
              className={cx(
                'rounded-full border px-2.5 py-1 text-[11px] transition-colors',
                discount === String(d)
                  ? 'border-ink bg-ink text-white'
                  : 'border-line text-muted hover:border-ink/30 hover:text-ink',
              )}
            >
              {d}% and above
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-line pt-5">
        <label className="flex cursor-pointer items-center gap-2.5 text-[12.5px] text-muted">
          <input
            type="checkbox"
            checked={inStock}
            onChange={() => update('inStock', inStock ? null : 'true')}
            className="h-3.5 w-3.5 accent-[#6C63FF]"
          />
          In stock only
        </label>
      </div>
    </div>
  );

  return (
    <div>
      {/* Banner */}
      <section
        className={cx(
          'relative overflow-hidden border-b border-line bg-gradient-to-br',
          meta?.accent || 'from-lavender/40 via-bg to-peach/40',
        )}
      >
        <div className="container-x relative grid gap-6 py-10 sm:py-14 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <nav className="mb-4 flex items-center gap-2 font-grotesk text-[10px] uppercase tracking-[0.16em] text-muted">
              <Link to="/" className="hover:text-ink">Home</Link>
              <span>/</span>
              <span className="text-ink">{meta?.title || (q ? 'Search' : 'All footwear')}</span>
            </nav>
            {meta?.kicker && <p className="label mb-3 text-accent">{meta.kicker}</p>}
            <h1 className="display max-w-2xl text-[clamp(2.2rem,4.8vw,3.8rem)]">
              {q ? `Results for “${q}”` : meta?.title || 'All footwear'}
            </h1>
            <p className="mt-3 max-w-lg text-[13.5px] leading-relaxed text-muted">
              {meta?.copy || 'Every pair in the SOLEVERSE catalogue, filterable by size, colour, material and price.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Badge tone="ink">{total} styles</Badge>
              <Badge tone="mint">Free delivery over ₹1,499</Badge>
              <Badge tone="coral">7-day exchange</Badge>
            </div>
          </div>
          {meta && (
            <div className="relative hidden justify-end lg:flex">
              <img src={meta.image}
                alt={meta.title}
                className="h-48 w-72 rounded-3xl object-cover shadow-lift"
                loading="lazy"
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg'; }} />
              <div className="absolute -bottom-3 left-8 rounded-2xl border border-line bg-white px-4 py-2.5 shadow-soft">
                <p className="font-grotesk text-[9px] uppercase tracking-[0.16em] text-muted">New season</p>
                <p className="font-outfit text-[12.5px] font-medium">Latest drop live</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Toolbar */}
      <div className="sticky top-[68px] z-30 border-b border-line bg-bg/90 backdrop-blur-xl">
        <div className="container-x flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFiltersOpen(true)}
              className="flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 font-outfit text-[12.5px] lg:hidden"
            >
              <Filter className="h-3.5 w-3.5" /> Filters
              {activeFilters.length > 0 && (
                <span className="rounded-full bg-accent px-1.5 text-[10px] text-white">{activeFilters.length}</span>
              )}
            </button>
            <p className="hidden font-grotesk text-[10.5px] uppercase tracking-[0.16em] text-muted sm:block">
              Showing {products.length} of {total}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 sm:flex">
              <SlidersHorizontal className="h-3.5 w-3.5 text-muted" />
              <span className="font-grotesk text-[10px] uppercase tracking-[0.14em] text-muted">Sort</span>
            </div>
            <Select
              value={sort}
              onChange={(e) => update('sort', e.target.value)}
              className="w-auto py-2 pr-8 text-[12.5px]"
              aria-label="Sort products"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {activeFilters.length > 0 && (
          <div className="container-x flex flex-wrap items-center gap-2 pb-3">
            {activeFilters.map((f) => (
              <button
                key={`${f.key}-${f.label}`}
                onClick={() =>
                  ['brand', 'size', 'color', 'material'].includes(f.key)
                    ? update(f.key, f.label, true)
                    : update(f.key, null)
                }
                className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] text-ink/70 transition-colors hover:text-ink"
              >
                {f.label} <X className="h-3 w-3" />
              </button>
            ))}
            <button onClick={clearAll} className="ml-1 font-grotesk text-[10px] uppercase tracking-[0.14em] text-coral hover:underline">
              Clear all
            </button>
          </div>
        )}
      </div>

      <div className="container-x grid gap-8 py-8 lg:grid-cols-[248px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-[132px] max-h-[calc(100vh-150px)] overflow-y-auto pr-2">
            {FilterPanel}
          </div>
        </aside>

        <div>
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="skeleton aspect-[3/4] rounded-3xl" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No pairs match those filters"
              message="Try widening the price range, clearing a colour, or browsing a different category."
              action={<Button onClick={clearAll} variant="ghost">Clear filters</Button>}
            />
          ) : (
            <>
              <motion.div layout className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                {products.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </motion.div>

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    onClick={() => update('page', String(Math.max(1, page - 1)))}
                    disabled={page <= 1}
                    className="btn-ghost px-4 py-2 text-[12.5px] disabled:opacity-40"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }).slice(0, 7).map((_, i) => {
                    const n = i + 1;
                    return (
                      <button
                        key={n}
                        onClick={() => update('page', String(n))}
                        className={cx(
                          'h-9 w-9 rounded-full font-grotesk text-[12px] transition-colors',
                          page === n ? 'bg-ink text-white' : 'text-muted hover:bg-white',
                        )}
                      >
                        {n}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => update('page', String(Math.min(totalPages, page + 1)))}
                    disabled={page >= totalPages}
                    className="btn-ghost px-4 py-2 text-[12.5px] disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile filters */}
      <AnimatePresence>
        {filtersOpen && (
          <div className="fixed inset-0 z-[75] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFiltersOpen(false)}
              className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 280 }}
              className="absolute bottom-0 left-0 right-0 max-h-[86vh] overflow-y-auto rounded-t-4xl bg-bg p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-sora text-base font-semibold">Filters</h3>
                <button onClick={() => setFiltersOpen(false)} aria-label="Close filters" className="rounded-full p-2 hover:bg-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {FilterPanel}
              <div className="sticky bottom-0 mt-6 flex gap-2 bg-bg pt-3">
                <Button variant="ghost" onClick={clearAll} className="flex-1 py-3">
                  Clear
                </Button>
                <Button onClick={() => setFiltersOpen(false)} className="flex-1 py-3">
                  Show {total} results
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}




