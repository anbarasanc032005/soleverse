import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, Minus, Plus, Star, X } from 'lucide-react';
import { useApp } from '@/store/AppContext';

export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(' ');

/* ------------------------------------------------------------------ button */
type ButtonProps = {
  variant?: 'primary' | 'accent' | 'ghost' | 'coral' | 'plain';
  size?: 'sm' | 'md' | 'lg';
  to?: string;
  href?: string;
  loading?: boolean;
  full?: boolean;
  children: React.ReactNode;
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({
  variant = 'primary',
  size = 'md',
  to,
  href,
  loading,
  full,
  children,
  className,
  disabled,
  ...rest
}: ButtonProps) {
  const base =
    variant === 'primary'
      ? 'btn-primary'
      : variant === 'accent'
        ? 'btn-accent'
        : variant === 'coral'
          ? 'btn-coral'
          : variant === 'ghost'
            ? 'btn-ghost'
            : 'btn text-ink hover:text-accent px-2 py-1';
  const sizes = {
    sm: 'px-4 py-2 text-[12.5px]',
    md: '',
    lg: 'px-7 py-3.5 text-sm',
  }[size];
  const classes = cx(base, sizes, full && 'w-full', className);

  const content = (
    <>
      {loading && <Spinner className="h-3.5 w-3.5" />}
      {children}
    </>
  );

  if (to)
    return (
      <Link to={to} className={classes}>
        {content}
      </Link>
    );
  if (href)
    return (
      <a href={href} className={classes} target="_blank" rel="noreferrer">
        {content}
      </a>
    );
  return (
    <button className={classes} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}

/* ----------------------------------------------------------------- spinner */
export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={cx('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ field */
export function Field({
  label,
  error,
  hint,
  required,
  children,
  className,
}: {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cx('block', className)}>
      {label && (
        <span className="mb-1.5 block font-grotesk text-[11px] uppercase tracking-[0.14em] text-muted">
          {label}
          {required && <span className="ml-1 text-coral">*</span>}
        </span>
      )}
      {children}
      {error ? (
        <span className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-coral">
          <AlertCircle className="h-3 w-3" /> {error}
        </span>
      ) : hint ? (
        <span className="mt-1 block text-[11.5px] text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  ({ className, invalid, ...rest }, ref) => (
    <input ref={ref} className={cx('field', invalid && 'field-error', className)} {...rest} />
  ),
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(({ className, invalid, ...rest }, ref) => (
  <textarea ref={ref} className={cx('field min-h-[104px] resize-y', invalid && 'field-error', className)} {...rest} />
));
Textarea.displayName = 'Textarea';

export function Select({
  className,
  invalid,
  children,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select className={cx('field appearance-none pr-9', invalid && 'field-error', className)} {...rest}>
      {children}
    </select>
  );
}

/* ------------------------------------------------------------------- badge */
export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'accent' | 'coral' | 'mint' | 'ink' | 'lavender';
  className?: string;
}) {
  const tones = {
    neutral: 'bg-bg-alt text-muted',
    accent: 'bg-lavender text-accent',
    coral: 'bg-peach text-coral',
    mint: 'bg-mint/30 text-[#2f6b56]',
    ink: 'bg-ink text-white',
    lavender: 'bg-lavender/70 text-accent',
  }[tone];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-grotesk text-[10px] font-medium uppercase tracking-[0.12em]',
        tones,
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ rating */
export function Rating({
  value,
  count,
  size = 13,
  showValue = true,
  className,
}: {
  value: number;
  count?: number;
  size?: number;
  showValue?: boolean;
  className?: string;
}) {
  return (
    <div className={cx('flex items-center gap-1.5', className)}>
      <div className="flex items-center gap-0.5" aria-label={`Rated ${value} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            width={size}
            height={size}
            className={
              star <= Math.round(value) ? 'fill-[#F5B942] text-[#F5B942]' : 'fill-line text-line'
            }
            strokeWidth={1.5}
          />
        ))}
      </div>
      {showValue && <span className="font-grotesk text-[11.5px] text-ink">{value.toFixed(1)}</span>}
      {typeof count === 'number' && (
        <span className="text-[11.5px] text-muted">({count.toLocaleString('en-IN')})</span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ reveal */
export function Reveal({
  children,
  delay = 0,
  y = 18,
  className,
  once = true,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  once?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once, margin: '-60px 0px -60px 0px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------- modal */
export function Modal({
  open,
  onClose,
  title,
  children,
  width = 'max-w-lg',
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  width?: string;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={cx(
              'relative max-h-[92vh] w-full overflow-y-auto rounded-t-4xl bg-card shadow-lift sm:rounded-4xl',
              width,
            )}
          >
            {title && (
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-card/95 px-6 py-4 backdrop-blur">
                <h3 className="font-sora text-[17px] font-semibold">{title}</h3>
                <button
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="rounded-full p-1.5 text-muted transition-colors hover:bg-bg-alt hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="px-6 py-5">{children}</div>
            {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ----------------------------------------------------------------- stepper */
export function QuantityStepper({
  value,
  onChange,
  max = 10,
  min = 1,
  size = 'md',
}: {
  value: number;
  onChange: (next: number) => void;
  max?: number;
  min?: number;
  size?: 'sm' | 'md';
}) {
  const btn =
    'flex items-center justify-center rounded-full text-ink transition-colors hover:bg-bg-alt disabled:opacity-30';
  const dims = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-line bg-white p-1">
      <button
        type="button"
        aria-label="Decrease quantity"
        className={cx(btn, dims)}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="min-w-[1.75rem] text-center font-grotesk text-[13px]">{value}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        className={cx(btn, dims)}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/* -------------------------------------------------------------- empty state */
export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  message?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-4xl border border-dashed border-line bg-white/60 px-6 py-16 text-center">
      {icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-bg-alt text-muted">
          {icon}
        </div>
      )}
      <h3 className="font-sora text-lg font-semibold">{title}</h3>
      {message && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- skeleton */
export function ProductSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton aspect-[4/5] w-full rounded-none" />
      <div className="space-y-2 p-4">
        <div className="skeleton h-3 w-20" />
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-4 w-1/3" />
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- section head */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = 'left',
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  action?: React.ReactNode;
  align?: 'left' | 'center';
  className?: string;
}) {
  return (
    <div
      className={cx(
        'flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between',
        align === 'center' && 'sm:flex-col sm:items-center sm:text-center',
        className,
      )}
    >
      <div className={cx('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
        {eyebrow && <p className="label mb-3">{eyebrow}</p>}
        <h2 className="display text-[clamp(1.75rem,3.2vw,2.6rem)]">{title}</h2>
        {description && (
          <p className="mt-3 text-[14.5px] leading-relaxed text-muted text-pretty">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ toasts */
export function Toaster() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[120] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            className={cx(
              'pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 text-[13px] shadow-lift backdrop-blur',
              t.type === 'error'
                ? 'border-coral/30 bg-peach text-[#a33d29]'
                : t.type === 'info'
                  ? 'border-line bg-white text-ink'
                  : 'border-mint/60 bg-[#F2FBF6] text-[#256352]',
            )}
          >
            {t.type === 'error' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : t.type === 'info' ? (
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <p className="flex-1 leading-snug">{t.message}</p>
            <button onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="opacity-50 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------- tabs */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div className={cx('scrollbar-none flex gap-1 overflow-x-auto rounded-full border border-line bg-white p-1', className)}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={cx(
            'relative whitespace-nowrap rounded-full px-4 py-2 font-outfit text-[12.5px] font-medium transition-colors',
            value === tab.id ? 'bg-ink text-white' : 'text-muted hover:text-ink',
          )}
        >
          {tab.label}
          {typeof tab.count === 'number' && (
            <span className={cx('ml-1.5 text-[10.5px]', value === tab.id ? 'text-white/60' : 'text-muted/70')}>
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------- copy button */
export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          /* clipboard blocked */
        }
      }}
      className="font-grotesk text-[11px] uppercase tracking-[0.14em] text-accent hover:underline"
    >
      {copied ? 'Copied' : label}
    </button>
  );
}

export function useDismissible(open: boolean, onClose: () => void) {
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose, id]);
}
