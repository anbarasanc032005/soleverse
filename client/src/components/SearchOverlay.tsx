import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { apiGet } from '@/lib/api';
import type { Product } from '@/lib/types';
import { formatINR } from '@/lib/format';
import { Spinner } from './ui';

const SUGGESTIONS = ['Running shoes', 'High tops', 'Platform', 'Leather loafers', 'Kids', 'Under ₹2,999'];

export default function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setQuery('');
      setResults([]);
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const data = await apiGet<{ items: Product[] }>('/products', { q: term, perPage: 6 });
        setResults(data.items);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 260);
    return () => window.clearTimeout(timer);
  }, [query, searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSearchOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [setSearchOpen]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <AnimatePresence>
      {searchOpen && (
        <div className="fixed inset-0 z-[85]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-ink/35 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto mt-20 w-[min(92vw,680px)] overflow-hidden rounded-4xl border border-line bg-card shadow-lift"
          >
            <form onSubmit={submit} className="flex items-center gap-3 border-b border-line px-5 py-4">
              <Search className="h-4.5 w-4.5 shrink-0 text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sneakers, brands, colours…"
                aria-label="Search products"
                className="w-full bg-transparent font-outfit text-[15px] text-ink outline-none placeholder:text-muted/60"
              />
              {loading && <Spinner className="h-4 w-4 text-muted" />}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="rounded-full p-1.5 text-muted hover:bg-bg-alt hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            <div className="max-h-[62vh] overflow-y-auto p-4">
              {query.trim().length < 2 ? (
                <div>
                  <p className="label mb-3 px-1">Popular searches</p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => setQuery(s)}
                        className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[12.5px] text-muted transition-colors hover:border-ink/20 hover:text-ink"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : results.length === 0 && !loading ? (
                <p className="py-10 text-center text-[13.5px] text-muted">
                  No pairs matched “{query}”. Try a different word or browse the collections.
                </p>
              ) : (
                <div className="space-y-1">
                  {results.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-bg-alt"
                    >
                      <div className="h-14 w-14 overflow-hidden rounded-xl bg-bg-alt">
                        {p.image && (
                          <img src={p.image} alt={p.name} className="h-full w-full object-cover" loading="lazy" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-outfit text-[13.5px] font-medium">{p.name}</p>
                        <p className="font-grotesk text-[10px] uppercase tracking-[0.14em] text-muted">
                          {p.brand} · {p.category?.name || p.department}
                        </p>
                      </div>
                      <p className="font-outfit text-[13px] font-semibold">{formatINR(p.price)}</p>
                    </Link>
                  ))}
                  <button
                    onClick={submit}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-bg-alt py-3 text-[12.5px] font-medium text-ink transition-colors hover:bg-lavender"
                  >
                    View all results for “{query}” <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
