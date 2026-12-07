import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, MoveRight, Sparkles, Star } from 'lucide-react';
import type { Ad } from '@/lib/types';
import { cx } from './ui';

const ACCENTS: Record<string, { bg: string; glow: string; glow2: string; ring: string }> = {
  lavender: { bg: 'from-[#E6F2EA] via-[#FAF8F3] to-[#FBECE4]', glow: 'bg-[#CFE5D8]', glow2: 'bg-[#F7DCCF]', ring: 'border-[#2F6B56]/15' },
  peach: { bg: 'from-[#FBECE4] via-[#FFF9F5] to-[#F3E9D8]', glow: 'bg-[#F7D7C8]', glow2: 'bg-[#F2E3BF]', ring: 'border-[#D9775A]/20' },
  mint: { bg: 'from-[#E5F4EE] via-[#F7FBF9] to-[#EAF1FF]', glow: 'bg-[#CFEBDD]', glow2: 'bg-[#DCE7FF]', ring: 'border-[#2F6B56]/15' },
  ivory: { bg: 'from-[#F5F0E4] via-[#FAF8F3] to-[#ECE8DD]', glow: 'bg-[#EAE0C8]', glow2: 'bg-[#E2EADf]', ring: 'border-[#8A6A4A]/15' },
};

export default function Hero({ ads }: { ads: Ad[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slides = ads.length ? ads : [];

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 5500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [slides.length, index]);

  if (!slides.length) {
    return <div className="h-[60vh] animate-pulse bg-bg-alt" />;
  }

  const slide = slides[index];
  const accent = ACCENTS[slide.accent] || ACCENTS.lavender;

  return (
    <section
      className={cx('relative overflow-hidden bg-gradient-to-br', accent.bg)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured campaigns"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className={cx('absolute -left-24 top-10 h-80 w-80 rounded-full opacity-60 blur-3xl', accent.glow)} />
        <div className={cx('absolute right-0 top-1/3 h-72 w-72 rounded-full opacity-50 blur-3xl', accent.glow2)} />
        <div className="absolute -bottom-16 left-1/3 h-72 w-72 rounded-full bg-white/60 blur-3xl" />
        <div className="absolute inset-0 grain opacity-30" />
      </div>

      <div className="container-x relative">
        <div className="grid min-h-[560px] items-center gap-8 py-10 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:py-14">
          <div className="relative z-10 max-w-xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={`copy-${slide.id}`}
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mb-5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/75 px-3 py-1.5 font-grotesk text-[10px] uppercase tracking-[0.2em] text-ink/75 backdrop-blur">
                    <Sparkles className="h-3 w-3 text-accent" /> {slide.subtitle || 'SOLEVERSE 2026'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 font-grotesk text-[10px] uppercase tracking-[0.2em] text-white">
                    New drop
                  </span>
                </div>

                <p className="label mb-3 text-accent">Step into your world</p>
                <h1 className="display text-[clamp(2.6rem,5.6vw,4.8rem)] text-ink text-balance">
                  {slide.title}
                </h1>

                <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted text-pretty">
                  {slide.description || 'Premium sneakers and lifestyle footwear crafted for comfort, movement and everyday style.'}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link to={slide.ctaHref || '/men'} className="btn-primary px-7 py-3.5 group">
                    {slide.ctaLabel || 'Shop Now'}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  <Link to={slide.secondaryHref || '/collections'} className="btn-ghost px-6 py-3.5">
                    {slide.secondaryLabel || 'Explore Collection'}
                  </Link>
                </div>

                <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-ink/10 pt-5 sm:gap-8">
                  {[
                    { value: '42+', label: 'New pairs' },
                    { value: '4.7?', label: 'Avg. rating' },
                    { value: '7-day', label: 'Easy exchange' },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <p className="font-sora text-lg font-semibold leading-none">{stat.value}</p>
                      <p className="mt-1 font-grotesk text-[9.5px] uppercase tracking-[0.16em] text-muted">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="relative flex min-h-[320px] items-center justify-center lg:min-h-[520px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={`img-${slide.id}`}
                initial={{ opacity: 0, scale: 0.94, x: 30 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.97, x: -20 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="relative w-full max-w-[540px]"
              >
                <div className={cx('absolute -inset-4 rounded-[3rem] border bg-white/30 backdrop-blur-sm', accent.ring)} />
                <div className="absolute inset-8 rounded-full bg-white/55 blur-2xl" />
                <motion.img
                  src={slide.image || '/images/shoe-1.jpg'}
                  alt={slide.title}
                  className="relative z-10 aspect-[4/5] w-full rounded-[2.5rem] object-cover shadow-[0_40px_90px_-40px_rgba(32,36,42,0.45)]"
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                  onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/shoe-1.jpg'; }}
                />

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 }}
                  className="absolute -bottom-3 left-2 z-20 flex items-center gap-3 rounded-2xl border border-line bg-white/95 px-4 py-3 shadow-lift backdrop-blur sm:left-6"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-bg-alt text-accent">
                    <MoveRight className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-grotesk text-[9px] uppercase tracking-[0.18em] text-muted">Starts from</p>
                    <p className="font-sora text-[15px] font-semibold leading-tight">₹1,799</p>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45 }}
                  className="absolute -right-2 top-6 z-20 rounded-2xl border border-line bg-white/95 px-4 py-3 shadow-soft backdrop-blur sm:right-0"
                >
                  <div className="flex items-center gap-1 text-accent">
                    {[1,2,3,4,5].map((i) => <Star key={i} className="h-3 w-3 fill-current" />)}
                  </div>
                  <p className="mt-1 font-grotesk text-[9px] uppercase tracking-[0.16em] text-muted">Loved by 12k+ customers</p>
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-ink/10 py-4">
          <div className="flex items-center gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index}
                className={cx('h-1.5 rounded-full transition-all duration-300', i === index ? 'w-8 bg-ink' : 'w-1.5 bg-ink/25 hover:bg-ink/50')}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="mr-2 hidden font-grotesk text-[10px] uppercase tracking-[0.2em] text-muted sm:block">
              {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
            </span>
            <button onClick={() => setIndex((i) => (i - 1 + slides.length) % slides.length)} aria-label="Previous slide" className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 bg-white/70 text-ink transition-colors hover:bg-white">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={() => setIndex((i) => (i + 1) % slides.length)} aria-label="Next slide" className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 bg-white/70 text-ink transition-colors hover:bg-white">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
