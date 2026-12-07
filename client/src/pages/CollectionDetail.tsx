import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Layers } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import { Badge, Button, EmptyState } from '@/components/ui';
import { apiGet } from '@/lib/api';
import type { Collection, Product } from '@/lib/types';

export default function CollectionDetail() {
  const { slug } = useParams();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [others, setOthers] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    apiGet<{ collection: Collection; products: Product[] }>(`/collections/${slug}`)
      .then((data) => {
        if (cancelled) return;
        setCollection(data.collection);
        setProducts(data.products);
      })
      .catch(() => !cancelled && setNotFound(true))
      .finally(() => !cancelled && setLoading(false));

    apiGet<{ collections: Collection[] }>('/collections')
      .then((data) => !cancelled && setOthers(data.collections.filter((c) => c.slug !== slug).slice(0, 3)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="container-x py-16">
        <div className="skeleton h-56 w-full rounded-[2rem]" />
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton aspect-[3/4] rounded-3xl" />
          ))}
        </div>
      </div>
    );
  }

  if (notFound || !collection) {
    return (
      <div className="container-x py-20">
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="Collection not found"
          message="This capsule may have been retired."
          action={<Button to="/collections">All collections</Button>}
        />
      </div>
    );
  }

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line">
        {collection.image && (
          <img src={collection.image}
            alt={collection.title}
            className="absolute inset-0 h-full w-full object-cover"
          onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg'; }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-bg via-bg/90 to-bg/40" />
        <div className="container-x relative py-12 sm:py-16">
          <nav className="mb-5 flex items-center gap-1.5 font-grotesk text-[10px] uppercase tracking-[0.14em] text-muted">
            <Link to="/" className="hover:text-ink">Home</Link>
            <ChevronRight className="h-3 w-3" />
            <Link to="/collections" className="hover:text-ink">Collections</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-ink">{collection.title}</span>
          </nav>
          <div className="max-w-xl">
            {collection.tag && <Badge tone="ink">{collection.tag}</Badge>}
            <h1 className="mt-3 display text-[clamp(2rem,4.2vw,3.2rem)]">{collection.title}</h1>
            {collection.subtitle && (
              <p className="mt-2 font-outfit text-[14px] text-ink/70">{collection.subtitle}</p>
            )}
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{collection.description}</p>
            <p className="mt-4 font-grotesk text-[10px] uppercase tracking-[0.16em] text-muted">
              {products.length} pairs in this capsule
            </p>
          </div>
        </div>
      </section>

      <section className="container-x py-10">
        <div className="mb-5 flex items-center justify-between">
          <Link to="/collections" className="flex items-center gap-1.5 font-grotesk text-[10.5px] uppercase tracking-[0.14em] text-muted hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> All collections
          </Link>
        </div>

        {products.length === 0 ? (
          <EmptyState
            icon={<Layers className="h-5 w-5" />}
            title="This capsule is between drops"
            message="Pairs for this collection are being restocked. Explore the full range in the meantime."
            action={<Button to="/men">Shop all footwear</Button>}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {products.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </section>

      {others.length > 0 && (
        <section className="container-x pb-12">
          <h2 className="font-sora text-xl font-semibold">More capsules</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {others.map((c) => (
              <Link
                key={c.id}
                to={`/collections/${c.slug}`}
                className="group relative flex h-36 items-end overflow-hidden rounded-2xl border border-line bg-bg-alt p-4"
              >
                {c.image && (
                  <img src={c.image} alt={c.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform group-hover:scale-105" onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg'; }} />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
                <div className="relative">
                  <p className="font-sora text-[14px] font-semibold text-white">{c.title}</p>
                  <p className="font-grotesk text-[9px] uppercase tracking-[0.14em] text-white/60">
                    {c.productCount ?? 0} pairs
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
