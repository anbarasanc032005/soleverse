import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Check,
  Clock,
  Flame,
  MoveUpRight,
  Quote,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import Hero from '@/components/Hero';
import Newsletter from '@/components/Newsletter';
import ProductCard from '@/components/ProductCard';
import Sneaker3D, { DEFAULT_CONFIG } from '@/components/Sneaker3D';
import { Badge, Button, Reveal, SectionHeading, Spinner, cx } from '@/components/ui';
import { apiGet } from '@/lib/api';
import type { Ad, Category, Collection, Product, Review } from '@/lib/types';
import { formatINR } from '@/lib/format';

const PORTAL_LINKS: Record<string, string> = {
  'men-footwear': '/men',
  'women-footwear': '/women',
  'kids-footwear': '/kids',
  'sports-sneakers': '/men?category=men-sports-shoes',
  'casual-sneakers': '/men?category=men-casual-shoes',
  'premium-collection': '/collections/premium-sneakers',
};

const CATEGORY_TINTS = [
  'from-[#CDE8DA] via-[#EEF8F2] to-[#FFFDF8]',
  'from-[#F8D8C9] via-[#FBEEE7] to-[#FFFDF8]',
  'from-[#D9E5FF] via-[#EDF3FF] to-[#FFFDF8]',
  'from-[#F7E4AC] via-[#FCF4D9] to-[#FFFDF8]',
  'from-[#E8DAF8] via-[#F5EDFD] to-[#FFFDF8]',
  'from-[#FAD7DE] via-[#FDEEF1] to-[#FFFDF8]',
];

/* ------------------------------------------------------------------ countdown */
function useCountdown(endAt?: string | null) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  if (!endAt) return null;
  const diff = new Date(endAt).getTime() - now;
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / 864e5),
    hours: Math.floor((diff % 864e5) / 36e5),
    minutes: Math.floor((diff % 36e5) / 6e4),
    seconds: Math.floor((diff % 6e4) / 1000),
  };
}

function CountdownPill({ endAt }: { endAt?: string | null }) {
  const time = useCountdown(endAt);
  if (!time) return null;
  const parts = [
    { label: 'Days', value: time.days },
    { label: 'Hrs', value: time.hours },
    { label: 'Min', value: time.minutes },
    { label: 'Sec', value: time.seconds },
  ];
  return (
    <div className="flex items-center gap-2">
      <Clock className="h-3.5 w-3.5 text-coral" />
      {parts.map((p) => (
        <div key={p.label} className="rounded-lg bg-white/80 px-2 py-1 text-center">
          <p className="font-grotesk text-[13px] font-medium leading-none tabular-nums">
            {String(p.value).padStart(2, '0')}
          </p>
          <p className="mt-0.5 font-grotesk text-[8px] uppercase tracking-[0.12em] text-muted">{p.label}</p>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const [heroAds, setHeroAds] = useState<Ad[]>([]);
  const [promoAds, setPromoAds] = useState<Ad[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [trending, setTrending] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [sports, setSports] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [hero, promo, cats, cols, trend, fresh, best, sport, revs] = await Promise.all([
          apiGet<{ ads: Ad[] }>('/ads', { placement: 'HERO' }).catch(() => ({ ads: [] })),
          apiGet<{ ads: Ad[] }>('/ads', { placement: 'PROMO' }).catch(() => ({ ads: [] })),
          apiGet<{ categories: Category[] }>('/categories', { department: 'portal' }).catch(() => ({ categories: [] })),
          apiGet<{ collections: Collection[] }>('/collections').catch(() => ({ collections: [] })),
          apiGet<{ items: Product[] }>('/products', { sort: 'popular', perPage: 8 }).catch(() => ({ items: [] })),
          apiGet<{ items: Product[] }>('/products', { isNew: 'true', sort: 'newest', perPage: 4 }).catch(() => ({ items: [] })),
          apiGet<{ items: Product[] }>('/products', { isBestseller: 'true', sort: 'popular', perPage: 4 }).catch(() => ({ items: [] })),
          apiGet<{ items: Product[] }>('/products', { collection: 'sports-collection', perPage: 3 }).catch(() => ({ items: [] })),
          apiGet<{ reviews: Review[] }>('/reviews/featured', { limit: 6 }).catch(() => ({ reviews: [] })),
        ]);
        if (cancelled) return;
        setHeroAds(hero?.ads ?? []);
        setPromoAds(promo?.ads ?? []);
        setCategories(cats?.categories ?? []);
        setCollections(cols?.collections ?? []);
        setTrending(trend?.items ?? []);
        setNewArrivals(fresh?.items ?? []);
        setBestSellers(best?.items ?? []);
        setSports(sport?.items ?? []);
        setReviews(revs?.reviews ?? []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const editorialCollections = useMemo(() => (collections ?? []).slice(0, 4), [collections]);
  const premiumCollection = collections.find((c) => c.slug === 'premium-sneakers');

  const offerZone = useMemo(() => {
    const seen = new Set<string>();
    return [...trending, ...bestSellers, ...newArrivals]
      .filter((p) => {
        if (seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
      })
      .sort((a, b) => b.discountPercent - a.discountPercent)
      .slice(0, 9);
  }, [trending, bestSellers, newArrivals]);

  return (
    <div className="pb-4">
      {/* ------------------------------------------------ offer strip (top) */}
      <section className="border-b border-line bg-[#1F2A24] text-white">
        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#1F2A24] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#1F2A24] to-transparent" />
          <motion.div
            className="flex w-max gap-10 whitespace-nowrap py-3 pr-10 font-grotesk text-[10.5px] uppercase tracking-[0.22em]"
            animate={{ x: [0, -950] }}
            transition={{ duration: 26, repeat: Infinity, ease: 'linear' }}
          >
            {[...Array(2)].flatMap((_, loop) => ([
              <span key={`a-${loop}`} className="flex items-center gap-3"><span className="rounded-full bg-[#F2C36B] px-2 py-0.5 text-[9px] font-semibold text-[#1F2A24]">MEGA DEAL</span> Flat 10% off with code <span className="text-[#F2C36B]">SOLE10</span></span>,
              <span key={`b-${loop}`} className="flex items-center gap-3"><span className="rounded-full bg-[#9FD8C4] px-2 py-0.5 text-[9px] font-semibold text-[#1F2A24]">FREE DELIVERY</span> On orders above ₹1,499</span>,
              <span key={`c-${loop}`} className="flex items-center gap-3"><span className="rounded-full bg-[#F2A68C] px-2 py-0.5 text-[9px] font-semibold text-[#1F2A24]">NEW DROP</span> Fresh season styles are live</span>,
              <span key={`d-${loop}`} className="flex items-center gap-3"><span className="rounded-full bg-[#CFC9FF] px-2 py-0.5 text-[9px] font-semibold text-[#1F2A24]">EASY EXCHANGE</span> 7-day size swap</span>,
              <span key={`e-${loop}`} className="flex items-center gap-3"><span className="rounded-full bg-[#F2C36B] px-2 py-0.5 text-[9px] font-semibold text-[#1F2A24]">HOT PRICE</span> Premium picks from ₹2,499</span>,
            ]))}
          </motion.div>
        </div>
      </section>

      {/* ------------------------------------------------ offer zone (top) */}
      {offerZone.length > 0 && (
        <section className="relative overflow-hidden border-b border-line bg-[radial-gradient(circle_at_15%_0%,#E7F4EC,transparent_40%),radial-gradient(circle_at_90%_100%,#FBE7DC,transparent_45%),linear-gradient(180deg,#FFFDF8,#FAF8F3)]">
          <div className="pointer-events-none absolute inset-0 grain opacity-20" />
          <div className="container-x relative py-6 sm:py-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink text-[#F2C36B] shadow-lift">
                  <Flame className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-grotesk text-[9.5px] uppercase tracking-[0.22em] text-accent">
                    Limited time · live now
                  </p>
                  <h2 className="font-sora text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                    Offer zone{' '}
                    <span className="text-[13px] font-normal text-muted sm:text-[15px]">
                      · {offerZone.length} handpicked deals
                    </span>
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden items-center gap-1.5 font-grotesk text-[10px] uppercase tracking-[0.14em] text-muted sm:flex">
                  <Clock className="h-3.5 w-3.5 text-coral" /> Refreshes every hour
                </span>
                <Link to="/search?sort=popular" className="btn-ghost text-[12px]">
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="offer-viewport mt-5 overflow-hidden">
              <div className="offer-track flex w-max">
                {[0, 1].map((set) => (
                  <div key={set} className="flex shrink-0 gap-3 pr-3" aria-hidden={set === 1}>
                    {offerZone.map((p, i) => (
                      <Link
                        key={`${set}-${p.id}`}
                        to={`/product/${p.slug}`}
                        tabIndex={set === 1 ? -1 : undefined}
                        className="group relative w-[218px] shrink-0 overflow-hidden rounded-2xl border border-line bg-white p-3 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift sm:w-[238px]"
                      >
                        <div className="relative overflow-hidden rounded-xl bg-bg-alt">
                          <img
                            src={p.image || '/images/shoe-1.jpg'}
                            alt={p.name}
                            loading="lazy"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg';
                            }}
                            className="h-32 w-full object-cover transition-transform duration-500 group-hover:scale-105 sm:h-36"
                          />
                          {p.discountPercent > 0 && (
                            <span className="absolute left-2 top-2 rounded-full bg-coral px-2 py-0.5 font-grotesk text-[9px] font-semibold uppercase tracking-[0.08em] text-white">
                              {p.discountPercent}% off
                            </span>
                          )}
                          <span className="absolute bottom-2 left-2 rounded-full bg-ink/85 px-2 py-0.5 font-grotesk text-[8.5px] uppercase tracking-[0.14em] text-white backdrop-blur">
                            Deal {String(i + 1).padStart(2, '0')}
                          </span>
                        </div>
                        <p className="mt-2.5 line-clamp-1 font-outfit text-[12.5px] font-medium text-ink">
                          {p.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                          <span className="font-outfit text-[13.5px] font-semibold text-ink">
                            {formatINR(p.price)}
                          </span>
                          {p.mrp > p.price && (
                            <span className="font-grotesk text-[10.5px] text-muted line-through">
                              {formatINR(p.mrp)}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex items-center justify-between border-t border-line/70 pt-2">
                          <span className="font-grotesk text-[9px] uppercase tracking-[0.14em] text-coral">
                            Save {formatINR(Math.max(0, p.mrp - p.price))}
                          </span>
                          <ArrowRight className="h-3 w-3 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                        </div>
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <Hero ads={heroAds} />

      {/* Trust strip */}
      <section className="border-b border-line bg-white">
        <div className="container-x grid grid-cols-2 gap-px py-0 sm:grid-cols-4">
          {[
            { icon: Truck, title: 'Free delivery', copy: 'On orders above ₹1,499' },
            { icon: RefreshCw, title: '7-day exchange', copy: 'Size swaps, no questions' },
            { icon: ShieldCheck, title: 'Genuine only', copy: 'Sold by SOLEVERSE' },
            { icon: Box, title: '3D preview', copy: 'See it before you buy' },
          ].map((item, i) => (
            <div
              key={item.title}
              className={cx(
                'flex items-center gap-3 py-5',
                i !== 0 && 'sm:border-l sm:border-line',
                i % 2 === 1 && 'border-l border-line sm:border-l',
              )}
            >
              <item.icon className="h-[18px] w-[18px] shrink-0 text-accent" strokeWidth={1.6} />
              <div>
                <p className="font-outfit text-[12.5px] font-medium leading-tight">{item.title}</p>
                <p className="text-[11px] leading-tight text-muted">{item.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------- offer cards */}
      <section className="container-x pt-10 sm:pt-14">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="label mb-2">Today?s highlights</p>
            <h2 className="font-sora text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Deals with personality.</h2>
          </div>
          <Link to="/collections" className="hidden font-grotesk text-[10.5px] uppercase tracking-[0.16em] text-accent hover:underline sm:inline-flex">View all offers</Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { kicker: 'Men / Street', title: 'Street Ready Picks', copy: 'Chunky soles, bold lines, all-day grip.', price: 'Under ₹2,999', image: '/images/shoe-3.jpg', to: '/men', tint: 'from-[#DCEFE8] via-[#F4FAF7] to-[#F7F1E6]', badge: 'UP TO 40% OFF' },
            { kicker: 'Women / Luxe', title: 'Soft Luxe Edit', copy: 'Pastel tones and cloud-soft cushioning.', price: 'Min 30% off', image: '/images/girl-1.jpg', to: '/women', tint: 'from-[#F9E7EC] via-[#FFF8FA] to-[#F8EFE7]', badge: 'NEW SEASON' },
            { kicker: 'Kids / Play', title: 'Fun For Little Feet', copy: 'Colour-pop pairs built for play.', price: 'From ₹1,799', image: '/images/kid-5.jpg', to: '/kids', tint: 'from-[#FFF1CC] via-[#FFFBEA] to-[#E9FAF5]', badge: 'BEST VALUE' },
          ].map((card, i) => (
            <Link key={card.title} to={card.to} className={`group relative overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br ${card.tint} p-6 shadow-soft transition-all duration-300 hover:-translate-y-2 hover:shadow-lift`}>
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/60 blur-2xl" />
              <div className="pointer-events-none absolute bottom-8 right-24 h-20 w-20 rounded-full bg-accent/10 blur-xl" />
              <div className="relative z-10 max-w-[58%]">
                <span className="inline-flex rounded-full bg-ink/90 px-2.5 py-1 font-grotesk text-[9px] uppercase tracking-[0.14em] text-white">{card.badge}</span>
                <p className="mt-4 font-grotesk text-[10px] uppercase tracking-[0.18em] text-muted">{card.kicker}</p>
                <h3 className="mt-2 font-sora text-[1.45rem] font-semibold leading-tight text-ink">{card.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{card.copy}</p>
                <p className="mt-4 inline-flex rounded-full border border-white/80 bg-white/75 px-3 py-1 font-grotesk text-[10px] uppercase tracking-[0.14em] text-ink backdrop-blur">{card.price}</p>
                <span className="mt-5 inline-flex items-center gap-2 font-outfit text-[13px] font-medium text-accent">Shop now <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span>
              </div>
              <div className="absolute -right-2 bottom-0 h-[90%] w-[50%]" style={{ perspective: '900px' }}>
                <img src={card.image} alt={card.title} className="h-full w-full rounded-tl-[2rem] object-cover shadow-[0_25px_50px_-20px_rgba(32,36,42,0.45)] transition-transform duration-500 group-hover:scale-[1.04]" style={{ transform: `rotateY(-${8 + i * 2}deg) rotateX(3deg)`, transformOrigin: 'bottom right' }} loading="lazy" onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg'; }} />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------- categories */}
      <section className="container-x pt-16 sm:pt-20">
        <SectionHeading
          eyebrow="Shop by category"
          title="Find your footing"
          description="Six ways into the SOLEVERSE range — from performance runners to hand-finished leather."
          action={
            <Link to="/collections" className="btn-ghost text-[12.5px]">
              All collections <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        />

        <div className="mt-9 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton aspect-[4/3] rounded-3xl" />
              ))
            : categories.map((cat, i) => (
                <Reveal key={cat.id} delay={i * 0.05}>
                  <Link
                    to={PORTAL_LINKS[cat.slug] || '/collections'}
                    className={cx(
                      'group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-3xl border border-white/70 bg-gradient-to-br p-5 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift',
                      CATEGORY_TINTS[i % CATEGORY_TINTS.length],
                      i === 0 && 'sm:aspect-[16/10] lg:col-span-2 lg:aspect-[2/1]',
                    )}
                  >
                    {cat.image && (
                      <img
                        src={cat.image || '/images/shoe-3.jpg'}
                        alt={cat.name}
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-3.jpg'; }}
                        className="absolute inset-0 h-full w-full object-cover opacity-75 transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-white via-white/60 to-transparent" />
                    <span className="absolute right-4 top-4 rounded-full border border-white/70 bg-white/75 px-2.5 py-1 font-grotesk text-[9px] uppercase tracking-[0.16em] text-ink/70 backdrop-blur">
                      {cat.productCount ?? 0} styles
                    </span>
                    <div className="relative z-10">
                      <p className="font-grotesk text-[9px] uppercase tracking-[0.2em] text-ink/45">
                        SOLEVERSE department
                      </p>
                      <h3 className="mt-1 font-sora text-lg font-semibold text-ink sm:text-xl">{cat.name}</h3>
                      <p className="mt-1 hidden max-w-[36ch] text-[12px] leading-snug text-ink/60 sm:block">
                        {cat.description}
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 font-outfit text-[11px] font-medium text-white transition-transform duration-300 group-hover:translate-x-0.5">
                        Shop now <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              ))}
        </div>
      </section>

      {/* ------------------------------------------------- trending now */}
      <section className="container-x pt-20">
        <SectionHeading
          eyebrow="Trending now"
          title="Moving fastest this week"
          description="Ranked by what SOLEVERSE customers are actually buying right now."
          action={
            <Link to="/search?sort=popular" className="btn-ghost text-[12.5px]">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton aspect-[3/4] rounded-3xl" />)
            : (trending ?? []).slice(0, 8).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      </section>

      {/* --------------------------------------- new arrivals / best sellers */}
      <section className="container-x pt-20">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading
              eyebrow="Just landed"
              title="New arrivals"
              action={
                <Link to="/search?isNew=true" className="label link-underline text-ink">
                  View all
                </Link>
              }
            />
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
              {loading
                ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton aspect-[3/4] rounded-3xl" />)
                : (newArrivals ?? []).slice(0, 4).map((p, i) => <ProductCard key={p.id} product={p} index={i + 1} />)}
            </div>
          </div>
          <div>
            <SectionHeading
              eyebrow="Customer favourites"
              title="Best sellers"
              action={
                <Link to="/collections/best-sellers" className="label link-underline text-ink">
                  View all
                </Link>
              }
            />
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
              {loading
                ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton aspect-[3/4] rounded-3xl" />)
                : (bestSellers ?? []).slice(0, 4).map((p, i) => <ProductCard key={p.id} product={p} index={i + 2} />)}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ exclusive edit */}
      <section className="container-x pt-20">
        <SectionHeading
          eyebrow="Exclusive collections"
          title="Editorial capsules"
          description="Small runs, considered details. Each capsule is designed around a single idea."
          action={
            <Link to="/collections" className="btn-ghost text-[12.5px]">
              Explore all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {editorialCollections.map((col, i) => (
            <Reveal key={col.id} delay={i * 0.06}>
              <Link
                to={`/collections/${col.slug}`}
                className={cx(
                  'group relative flex min-h-[240px] flex-col justify-between overflow-hidden rounded-[2rem] border border-line p-6 transition-shadow hover:shadow-lift',
                  i % 2 === 0 ? 'bg-lavender/40' : 'bg-peach/50',
                )}
              >
                {col.image && (
                  <img
                    src={col.image}
                    alt={col.title}
                    loading="lazy"
                    className="absolute right-0 top-0 h-full w-1/2 object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
                    style={{ maskImage: 'linear-gradient(to right, transparent, black 35%)' }}
                  />
                )}
                <div className="relative z-10 max-w-[58%]">
                  {col.tag && <Badge tone="ink">{col.tag}</Badge>}
                  <h3 className="mt-3 font-sora text-xl font-semibold leading-tight">{col.title}</h3>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink/60">{col.subtitle}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 font-outfit text-[12px] font-medium text-ink">
                    Shop the capsule <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
                <p className="relative z-10 font-grotesk text-[9.5px] uppercase tracking-[0.18em] text-ink/45">
                  {col.productCount ?? 0} pairs · SOLEVERSE studio
                </p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------- sports & performance */}
      <section className="container-x pt-20">
        <div className="overflow-hidden rounded-[2.5rem] border border-line bg-gradient-to-br from-[#EDF3EE] via-bg to-mint/30">
          <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div>
              <p className="label mb-3">Sports & performance</p>
              <h2 className="display text-[clamp(1.8rem,3.2vw,2.5rem)]">
                Built for the work, not the mirror.
              </h2>
              <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-muted">
                Rocker geometry, pressure-mapped outsoles and foams that give back. Running, training
                and court shoes engineered with athletes in Bengaluru.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {['Running', 'Training', 'Court', 'Trail'].map((tag) => (
                  <span key={tag} className="rounded-full border border-ink/10 bg-white/70 px-3 py-1.5 text-[11.5px] text-ink/70">
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/collections/sports-collection" className="btn-primary">
                  Shop performance <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link to="/men?category=men-running-shoes" className="btn-ghost">
                  Running shoes
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {sports.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
              {sports.length === 0 && !loading && (
                <p className="col-span-full text-[13px] text-muted">Performance pairs are restocking shortly.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------- 3D experience */}
      <section className="container-x pt-20">
        <div className="grid items-stretch gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="relative overflow-hidden rounded-[2.5rem] border border-line bg-white">
            <div className="absolute left-6 top-6 z-10">
              <Badge tone="accent">
                <Sparkles className="h-3 w-3" /> Interactive 3D
              </Badge>
            </div>
            <div className="h-[360px] sm:h-[440px]">
              <Sneaker3D config={{ ...DEFAULT_CONFIG, bodyColor: '#F6F5F1', logoColor: '#6C63FF' }} />
            </div>
            <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2 rounded-full border border-line bg-white/90 px-3.5 py-1.5 font-grotesk text-[9.5px] uppercase tracking-[0.18em] text-muted backdrop-blur">
              Drag to rotate · scroll to zoom
            </div>
          </div>

          <div className="flex flex-col justify-center rounded-[2.5rem] border border-line bg-gradient-to-br from-lavender/60 to-peach/40 p-7 sm:p-10">
            <p className="label mb-3">3D Sneaker Studio</p>
            <h2 className="display text-[clamp(1.8rem,3.2vw,2.5rem)]">Design a pair that only you own.</h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
              Choose the upper material, body, laces, sole and logo colour. Rotate it, inspect the
              stitching, watch the price update live, then send it to our atelier.
            </p>
            <ul className="mt-5 space-y-2.5">
              {[
                'Five materials from full-grain leather to knit',
                'Six camera angles including the sole view',
                'Live pricing with no surprises at checkout',
                'Saved designs stay in your account',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2 text-[12.5px] text-ink/75">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2f6b56]" /> {line}
                </li>
              ))}
            </ul>
            <div className="mt-7">
              <Link to="/studio" className="btn-primary">
                Open the studio <MoveUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <p className="mt-3 font-grotesk text-[9.5px] uppercase tracking-[0.16em] text-muted">
              From {formatINR(1999)} · dispatched in 10-14 days
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------ offers */}
      {promoAds.length > 0 && (
        <section className="container-x pt-20">
          <SectionHeading
            eyebrow="Special offers"
            title="Limited-time promotions"
            description="Countdowns end when the stock does. No extensions."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {promoAds.map((ad) => (
              <div
                key={ad.id}
                className={cx(
                  'relative flex flex-col justify-between overflow-hidden rounded-[2rem] border border-line p-6 sm:p-7',
                  ad.accent === 'peach' ? 'bg-peach/70' : ad.accent === 'mint' ? 'bg-mint/25' : 'bg-lavender/40',
                )}
              >
                <div className="relative z-10 max-w-[62%]">
                  <p className="label mb-2">{ad.subtitle}</p>
                  <h3 className="font-sora text-xl font-semibold leading-tight">{ad.title}</h3>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink/60">{ad.description}</p>
                  <div className="mt-4">
                    <CountdownPill endAt={ad.endAt} />
                  </div>
                  <Link
                    to={ad.ctaHref || '/collections'}
                    className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 font-outfit text-[12px] font-medium text-white transition-colors hover:bg-accent"
                  >
                    {ad.ctaLabel || 'Shop the edit'} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                {ad.image && (
                  <img
                    src={ad.image}
                    alt={ad.title}
                    loading="lazy"
                    className="absolute -right-4 bottom-0 h-[85%] w-[45%] rounded-2xl object-cover opacity-95"
                    style={{ maskImage: 'linear-gradient(to right, transparent, black 30%)' }}
                  />
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* --------------------------------------------- premium spotlight */}
      {premiumCollection && (
        <section className="container-x pt-20">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-ink text-white">
            <img
              src={premiumCollection.image || '/images/form-2.jpg'}
              alt={premiumCollection.title}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
            <div className="relative grid gap-6 bg-gradient-to-r from-ink/90 via-ink/70 to-transparent p-8 sm:p-12 lg:grid-cols-2">
              <div className="max-w-md">
                <p className="font-grotesk text-[10px] uppercase tracking-[0.24em] text-white/60">
                  The premium line
                </p>
                <h2 className="mt-3 display text-[clamp(1.8rem,3.2vw,2.6rem)] text-white">
                  {premiumCollection.title}
                </h2>
                <p className="mt-3 text-[13.5px] leading-relaxed text-white/70">
                  {premiumCollection.description}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link to={`/collections/${premiumCollection.slug}`} className="btn bg-white text-ink hover:bg-lavender">
                    Shop premium <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link to="/pages/about" className="btn border border-white/25 px-6 py-3 text-white hover:bg-white/10">
                    Our craft
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------- reviews */}
      <section className="container-x pt-20">
        <SectionHeading
          eyebrow="Verified reviews"
          title="4.6 average across 12,000+ pairs"
          description="Every review below comes from a delivered SOLEVERSE order."
          action={
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-coral" />
              <span className="font-grotesk text-[10.5px] uppercase tracking-[0.16em] text-muted">
                Updated daily
              </span>
            </div>
          }
        />
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {reviews.length === 0 && !loading
            ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-3xl border border-dashed border-line p-6 text-[13px] text-muted">
                  Reviews will appear here after the first delivered orders.
                </div>
              ))
            : (reviews ?? []).slice(0, 6).map((review, i) => (
                <Reveal key={review.id} delay={i * 0.05}>
                  <div className="flex h-full flex-col rounded-3xl border border-line bg-white p-5">
                    <Quote className="h-5 w-5 text-lavender" />
                    <p className="mt-3 flex-1 text-[13px] leading-relaxed text-ink/80">“{review.body}”</p>
                    <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                      <div>
                        <p className="font-outfit text-[12.5px] font-medium">{review.name}</p>
                        <p className="font-grotesk text-[9px] uppercase tracking-[0.14em] text-muted">
                          Verified purchase
                        </p>
                      </div>
                      <div className="flex gap-0.5">
                        {Array.from({ length: 5 }).map((_, s) => (
                          <span
                            key={s}
                            className={cx('h-1.5 w-1.5 rounded-full', s < review.rating ? 'bg-[#F5B942]' : 'bg-line')}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </Reveal>
              ))}
        </div>
      </section>

      <div className="pt-20">
        <Newsletter />
      </div>

      {loading && (
        <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-full border border-line bg-white px-3 py-2 text-[11px] text-muted shadow-soft">
          <Spinner className="h-3 w-3" /> Loading catalogue
        </div>
      )}
    </div>
  );
}
