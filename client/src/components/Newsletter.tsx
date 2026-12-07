import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { useApp } from '@/store/AppContext';

export default function Newsletter() {
  const { toast } = useApp();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      toast('Enter a valid email address to subscribe.', 'error');
      return;
    }
    setDone(true);
    toast('You are on the list — watch your inbox for the next drop.');
  };

  return (
    <section className="container-x">
      <div className="relative overflow-hidden rounded-[2.5rem] border border-line bg-gradient-to-br from-lavender/70 via-bg to-peach/70 px-6 py-12 sm:px-12">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/50 blur-3xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="label mb-3">SOLEVERSE letter</p>
            <h2 className="display max-w-md text-[clamp(1.7rem,3vw,2.4rem)]">
              Early access, size restocks, nothing else.
            </h2>
            <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-muted">
              One email a fortnight with new drops and the pairs we are restocking. No noise, no
              daily sale blasts.
            </p>
          </div>

          <div>
            {done ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 rounded-2xl border border-mint/60 bg-white/80 px-5 py-4"
              >
                <CheckCircle2 className="h-5 w-5 text-[#2f6b56]" />
                <div>
                  <p className="font-outfit text-[13.5px] font-medium">You are subscribed</p>
                  <p className="text-[11.5px] text-muted">We will send the next drop to {email}.</p>
                </div>
              </motion.div>
            ) : (
              <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    aria-label="Email address"
                    className="w-full rounded-full border border-line bg-white py-3.5 pl-11 pr-4 text-[13.5px] outline-none transition-colors focus:border-accent focus:ring-4 focus:ring-lavender/60"
                  />
                </div>
                <button type="submit" className="btn-primary shrink-0 px-6 py-3.5">
                  Subscribe <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
            <p className="mt-3 text-[11px] text-muted">
              By subscribing you agree to our privacy policy. Unsubscribe in one click.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
