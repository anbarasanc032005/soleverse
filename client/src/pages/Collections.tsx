import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Layers } from 'lucide-react';
import { Badge, EmptyState, Reveal, SectionHeading, Tabs } from '@/components/ui';
import { apiGet } from '@/lib/api';
import type { Collection } from '@/lib/types';

const FILTERS = [
  { id: 'all', label: 'All collections' },
  { id: 'NEW', label: 'Latest' },
  { id: 'TRENDING', label: 'Trending' },
  { id: 'LIMITED', label: 'Limited edition' },
  { id: 'BESTSELLER', label: 'Best sellers' },
  { id: 'PREMIUM', label: 'Premium' },
];

const NOTES: Record<string, string> = {
  NEW: 'Fresh drops',
  TRENDING: 'Most wanted',
  LIMITED: 'Rare pairs',
  BESTSELLER: 'Crowd favourites',
  PREMIUM: 'Signature craft',
};

const CARD_WASH = [
  'from-[#2F6B56]/45 via-[#2F6B56]/10 to-[#F2C36B]/20',
  'from-[#D9775A]/45 via-[#D9775A]/10 to-[#F9D6DC]/20',
  'from-[#7C6BD6]/45 via-[#7C6BD6]/10 to-[#DCE7FF]/20',
  'from-[#E3A21A]/40 via-[#E3A21A]/10 to-[#FFF1CC]/25',
];

export default function Collections() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet<{ collections: Collection[] }>('/collections')
      .then((data) => setCollections(data.collections))
      .catch(() => setCollections([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? collections : collections.filter((c) => c.tag === filter);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line bg-bg-alt">
        <div className="absolute inset-y-0 right-0 hidden w-[38%] lg:block">
          <img src="/images/premium-1.jpg" alt="" className="h-full w-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-r from-bg-alt via-bg-alt/80 to-transparent" />
        </div>
        <div className="container-x relative py-12 sm:py-16">
          <p className="label mb-3">The Collection Gallery</p>
          <h1 className="display max-w-3xl text-[clamp(2.2rem,5vw,4.2rem)]">
            Curated edits.
            <span className="block text-accent">Distinct moods.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-muted">
            Explore SOLEVERSE by story — seasonal drops, premium staples, everyday best sellers and
            limited pairs made to stand out.
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Badge tone="accent">{collections.length} collections</Badge>
            <Badge>Gallery edit</Badge>
            <Badge>Designed in Bengaluru</Badge>
          </div>
        </div>
      </section>

      <section className="container-x py-10 sm:py-14">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading eyebrow="Browse" title="All collections" />
          <Tabs tabs={FILTERS} value={filter} onChange={setFilter} className="max-w-full" />
        </div>

        {loading ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton aspect-[4/3] rounded-3xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10">
            <EmptyState icon={<Layers className="h-5 w-5" />} title="No collections in this filter" message="Try another filter to see more edits." />
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {filtered.map((collection, index) => (
              <Reveal key={collection.id} delay={index * 0.04} className={index === 0 ? 'md:col-span-2' : ''}>
                <Link
                  to={`/collections/${collection.slug}`}
                  className={`group relative block overflow-hidden rounded-[2rem] border border-line bg-ink ${index === 0 ? 'aspect-[16/8]' : 'aspect-[4/3]'}`}
                >
                  <motion.img
                    whileHover={{ scale: 1.03 }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    src={collection.image || '/images/shoe-1.jpg'}
                    alt={collection.title}
                    className="h-full w-full object-cover opacity-75 transition-opacity duration-500 group-hover:opacity-60"
                    loading="lazy"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg'; }}
                  />
                  <div className={`absolute inset-0 bg-gradient-to-br ${CARD_WASH[index % CARD_WASH.length]} opacity-80 mix-blend-soft-light`} />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-2">
                      {collection.tag && (
                        <span className="rounded-full bg-white/15 px-3 py-1 font-grotesk text-[9px] uppercase tracking-[0.18em] text-white backdrop-blur">
                          {collection.tag}
                        </span>
                      )}
                      <span className="rounded-full border border-white/20 px-3 py-1 font-grotesk text-[9px] uppercase tracking-[0.18em] text-white/85">
                        {collection.productCount} pairs
                      </span>
                      {collection.tag && NOTES[collection.tag] && (
                        <span className="font-grotesk text-[9px] uppercase tracking-[0.16em] text-white/65">{NOTES[collection.tag]}</span>
                      )}
                    </div>
                    <h2 className="mt-3 font-sora text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                      {collection.title}
                    </h2>
                    <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-white/75">
                      {collection.subtitle || collection.description}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-2 font-grotesk text-[10.5px] uppercase tracking-[0.16em] text-white">
                      Explore the edit <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

