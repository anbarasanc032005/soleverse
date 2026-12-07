import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { apiGet } from '@/lib/api';
import type { Ad } from '@/lib/types';
import { Link } from 'react-router-dom';

const FALLBACK = [
  { id: 'f1', title: 'Welcome to SOLEVERSE — Discover Your Perfect Pair.', ctaHref: '/collections' },
  { id: 'f2', title: 'Free delivery on eligible orders above ₹1,499.', ctaHref: '/men' },
  { id: 'f3', title: 'New Season Collection — explore the Spring / Summer edit.', ctaHref: '/collections/seasonal-collection' },
];

export default function AnnouncementBar() {
  const [ads, setAds] = useState<{ id: string; title: string; ctaHref?: string | null }[]>(FALLBACK);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [closed, setClosed] = useState(() => sessionStorage.getItem('sv_announce_closed') === '1');

  useEffect(() => {
    apiGet<{ ads: Ad[] }>('/ads', { placement: 'ANNOUNCEMENT' })
      .then((data) => {
        if (data.ads?.length) setAds(data.ads.map((a) => ({ id: a.id, title: a.title, ctaHref: a.ctaHref })));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (paused || closed || ads.length <= 1) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % ads.length), 4500);
    return () => window.clearInterval(timer);
  }, [paused, closed, ads.length]);

  if (closed) return null;

  const current = ads[index % ads.length];

  return (
    <div
      className="relative overflow-hidden border-b border-line bg-gradient-to-r from-lavender via-bg to-peach"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="container-x flex h-10 items-center justify-center gap-3">
        <div className="relative h-5 w-full max-w-3xl overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={current?.id || index}
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -32 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 flex items-center justify-center"
            >
              <Link
                to={current?.ctaHref || '/collections'}
                className="flex items-center gap-1.5 truncate font-outfit text-[11.5px] tracking-wide text-ink/80 transition-colors hover:text-accent sm:text-[12.5px]"
              >
                <span className="truncate">{current?.title}</span>
                <ArrowRight className="hidden h-3 w-3 shrink-0 sm:block" />
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="absolute right-4 hidden items-center gap-2 sm:flex">
          <div className="flex gap-1">
            {ads.slice(0, 5).map((ad, i) => (
              <button
                key={ad.id}
                aria-label={`Show announcement ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1 rounded-full transition-all ${
                  i === index % ads.length ? 'w-4 bg-ink/60' : 'w-1 bg-ink/20 hover:bg-ink/40'
                }`}
              />
            ))}
          </div>
          <button
            aria-label="Dismiss announcements"
            onClick={() => {
              setClosed(true);
              sessionStorage.setItem('sv_announce_closed', '1');
            }}
            className="rounded-full p-1 text-ink/40 transition-colors hover:bg-white/60 hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
