import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Flame,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { apiGet } from '@/lib/api';
import type { Category } from '@/lib/types';
import { cx } from './ui';

const LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Men', to: '/men', department: 'men' },
  { label: 'Women', to: '/women', department: 'women' },
  { label: 'Kids', to: '/kids', department: 'kids' },
  { label: 'Collections', to: '/collections' },
];

export default function Navbar() {
  const { cart, user, logout, setCartOpen, setSearchOpen, wishlistIds } = useApp();
  const [categories, setCategories] = useState<Category[]>([]);
  const [hovered, setHovered] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [allOpen, setAllOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchDept, setSearchDept] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const accountRef = useRef<HTMLDivElement>(null);

  const cartCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    apiGet<{ categories: Category[] }>('/categories')
      .then((data) => setCategories(data.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
    setAllOpen(false);
    setHovered(null);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const dropdownCategories = (department: string) =>
    categories.filter((c) => c.department === department).slice(0, 9);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = searchTerm.trim();
    if (!term) {
      navigate(searchDept ? `/${searchDept}` : '/search');
      return;
    }
    navigate(
      searchDept
        ? `/${searchDept}?q=${encodeURIComponent(term)}`
        : `/search?q=${encodeURIComponent(term)}`,
    );
    setSearchTerm('');
  };

  const DEPT_LABELS: Record<string, string> = {
    men: 'Men',
    women: 'Women',
    kids: 'Kids',
    portal: 'Collections',
  };

  return (
    <>
      <header className="sticky top-0 z-50">
        {/* Utility bar */}
        <div className="bg-[#1F2A24] text-white">
          <div className="container-x flex h-8 items-center justify-between gap-4 font-grotesk text-[9.5px] uppercase tracking-[0.16em] text-white/75">
            <p className="flex min-w-0 items-center gap-2 truncate">
              <Truck className="h-3.5 w-3.5 shrink-0 text-[#9FD8C4]" />
              <span className="truncate">Free delivery over ₹1,499</span>
              <span className="hidden text-white/25 sm:inline">·</span>
              <span className="hidden sm:inline">7-day easy exchange</span>
            </p>
            <div className="flex shrink-0 items-center gap-4">
              <Link to="/track" className="hidden hover:text-white sm:inline">Track order</Link>
              <Link to="/studio" className="hidden hover:text-white md:inline">3D studio</Link>
              <Link to="/pages/help" className="hover:text-white">Help</Link>
            </div>
          </div>
        </div>

        {/* Main bar */}
        <div className="relative z-30 border-b border-line/80 bg-bg/90 backdrop-blur-xl">
          <div className="container-x flex flex-nowrap items-center gap-2 py-2.5 sm:gap-3 lg:gap-4">
            <Link to="/" className="group flex shrink-0 items-center" aria-label="SOLEVERSE home">
              <img
                src="/logo-mark.svg"
                alt="SOLEVERSE"
                className="h-9 w-9 rounded-xl sm:hidden"
              />
              <img
                src="/logo.svg"
                alt="SOLEVERSE"
                className="hidden h-10 w-auto transition-transform duration-300 group-hover:scale-[1.02] sm:block sm:h-11"
              />
            </Link>

            {/* Search */}
            <form onSubmit={submitSearch} className="order-2 min-w-0 flex-1">
              <div className="flex h-10 items-stretch overflow-hidden rounded-full border-2 border-ink/10 bg-white shadow-sm transition-colors focus-within:border-accent sm:h-11">
                <select
                  value={searchDept}
                  onChange={(e) => setSearchDept(e.target.value)}
                  aria-label="Search in department"
                  className="hidden shrink-0 cursor-pointer appearance-none border-r border-line bg-bg-alt px-3 font-outfit text-[12px] text-ink/70 outline-none md:block"
                >
                  <option value="">All</option>
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="kids">Kids</option>
                </select>
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search shoes, styles…"
                  aria-label="Search products"
                  className="min-w-0 flex-1 bg-transparent px-3 font-outfit text-[13px] text-ink outline-none placeholder:text-muted/70 sm:px-4"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="flex w-10 shrink-0 items-center justify-center bg-[#2F6B56] text-white transition-colors hover:bg-[#245646] sm:w-11"
                >
                  <Search className="h-[18px] w-[18px]" />
                </button>
              </div>
            </form>

            {/* Actions */}
            <div className="order-3 flex shrink-0 items-center gap-1 lg:gap-2">
              <div className="relative hidden sm:block" ref={accountRef}>
                <button
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-label="Account"
                  aria-expanded={accountOpen}
                  className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-white"
                >
                  <UserIcon className="h-[18px] w-[18px] shrink-0 text-ink/65" />
                  <span className="hidden leading-tight md:block">
                    <span className="block font-grotesk text-[9px] uppercase tracking-[0.06em] text-muted">
                      {user ? `Hello, ${user.name.split(' ')[0]}` : 'Hello, sign in'}
                    </span>
                    <span className="flex items-center gap-1 font-outfit text-[12px] font-medium">
                      Account & Lists
                      <ChevronDown className={cx('h-3 w-3 transition-transform', accountOpen && 'rotate-180')} />
                    </span>
                  </span>
                </button>
                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-line bg-white p-2 shadow-lift"
                    >
                      {user ? (
                        <>
                          <div className="border-b border-line px-3 pb-3 pt-2">
                            <p className="font-outfit text-[13.5px] font-medium">{user.name}</p>
                            <p className="truncate text-[11.5px] text-muted">{user.email}</p>
                          </div>
                          {[
                            { label: 'My account', to: '/account', icon: UserIcon },
                            { label: 'Orders & tracking', to: '/account/orders', icon: Package },
                            { label: 'Wishlist', to: '/account/wishlist', icon: Heart },
                            ...(user.role === 'ADMIN'
                              ? [{ label: 'Admin dashboard', to: '/admin', icon: LayoutDashboard }]
                              : []),
                          ].map((item) => (
                            <Link
                              key={item.to}
                              to={item.to}
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-ink/80 hover:bg-bg-alt"
                            >
                              <item.icon className="h-3.5 w-3.5 text-muted" /> {item.label}
                            </Link>
                          ))}
                          <button
                            onClick={async () => {
                              await logout();
                              navigate('/');
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] text-coral hover:bg-peach/60"
                          >
                            <LogOut className="h-3.5 w-3.5" /> Sign out
                          </button>
                        </>
                      ) : (
                        <div className="p-2">
                          <p className="px-1 pb-3 font-outfit text-[13px] text-muted">
                            Sign in to track orders and save your pairs.
                          </p>
                          <Link to="/login" className="btn-primary w-full py-2.5 text-[13px]">
                            Sign in
                          </Link>
                          <Link
                            to="/register"
                            className="mt-1.5 block rounded-full py-2 text-center text-[12.5px] text-muted hover:text-ink"
                          >
                            Create an account
                          </Link>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Link
                to={user ? '/account/orders' : '/login?next=/account/orders'}
                className="hidden items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-white md:flex"
              >
                <Package className="h-[18px] w-[18px] shrink-0 text-ink/65" />
                <span className="leading-tight">
                  <span className="block font-grotesk text-[9px] uppercase tracking-[0.06em] text-muted">Returns</span>
                  <span className="block font-outfit text-[12px] font-medium">& Orders</span>
                </span>
              </Link>

              <Link
                to={user ? '/account/wishlist' : '/login?next=/account/wishlist'}
                aria-label="Wishlist"
                className="relative hidden items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-white lg:flex"
              >
                <span className="relative">
                  <Heart className="h-[18px] w-[18px] text-ink/65" />
                  {wishlistIds.length > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-coral px-1 font-grotesk text-[9px] text-white">
                      {wishlistIds.length}
                    </span>
                  )}
                </span>
                <span className="leading-tight">
                  <span className="block font-grotesk text-[9px] uppercase tracking-[0.06em] text-muted">Saved</span>
                  <span className="block font-outfit text-[12px] font-medium">Wishlist</span>
                </span>
              </Link>

              <button
                onClick={() => setCartOpen(true)}
                aria-label={`Shopping bag, ${cartCount} items`}
                className="relative flex items-center gap-2 rounded-xl px-2 py-1.5 transition-colors hover:bg-white"
              >
                <span className="relative">
                  <ShoppingBag className="h-[19px] w-[19px] text-ink" />
                  {cartCount > 0 && (
                    <motion.span
                      key={cartCount}
                      initial={{ scale: 0.6 }}
                      animate={{ scale: 1 }}
                      className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-grotesk text-[9.5px] font-medium text-white"
                    >
                      {cartCount}
                    </motion.span>
                  )}
                </span>
                <span className="hidden leading-tight xl:block">
                  <span className="block font-grotesk text-[9px] uppercase tracking-[0.06em] text-muted">Your</span>
                  <span className="block font-outfit text-[12px] font-medium">Bag</span>
                </span>
              </button>

              <button
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="rounded-xl p-2 text-ink transition-colors hover:bg-white lg:hidden"
              >
                <Menu className="h-[19px] w-[19px]" />
              </button>
            </div>
          </div>
        </div>

        {/* Department strip */}
        <div className="relative z-20 border-b border-black/10 bg-[#2B3A32] text-white/80">
          <div className="container-x flex h-10 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] md:overflow-visible">
            <button
              onClick={() => setAllOpen((v) => !v)}
              aria-expanded={allOpen}
              className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 font-outfit text-[12.5px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              <Menu className="h-4 w-4" /> All
            </button>

            {LINKS.map((link) => (
              <div
                key={link.to}
                className="relative shrink-0"
                onMouseEnter={() => setHovered(link.department || null)}
                onMouseLeave={() => setHovered(null)}
              >
                <NavLink
                  to={link.to}
                  className={({ isActive }) =>
                    cx(
                      'flex items-center gap-1 rounded-md px-2.5 py-1.5 font-outfit text-[12.5px] transition-colors hover:bg-white/10',
                      isActive ? 'bg-white/10 text-white' : 'text-white/75 hover:text-white',
                    )
                  }
                >
                  {link.label}
                  {link.department && (
                    <ChevronDown
                      className={cx(
                        'h-3 w-3 transition-transform',
                        hovered === link.department && 'rotate-180',
                      )}
                    />
                  )}
                </NavLink>

                <AnimatePresence>
                  {link.department && hovered === link.department && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.18 }}
                      className="absolute left-0 top-full z-50 w-[440px] pt-2"
                    >
                      <div className="overflow-hidden rounded-3xl border border-line bg-white p-3 shadow-lift">
                        <div className="grid grid-cols-2 gap-1">
                          {dropdownCategories(link.department).map((cat) => (
                            <Link
                              key={cat.id}
                              to={`/${link.department}?category=${cat.slug}`}
                              className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] text-ink/80 transition-colors hover:bg-bg-alt hover:text-ink"
                            >
                              <span className="font-outfit">{cat.name}</span>
                              <ChevronDown className="h-3 w-3 -rotate-90 text-muted/50 transition-transform group-hover:translate-x-0.5" />
                            </Link>
                          ))}
                        </div>
                        <Link
                          to={link.to}
                          className="mt-2 flex items-center justify-between rounded-2xl bg-gradient-to-r from-lavender to-peach px-4 py-3 text-[12.5px] font-medium text-ink/80 transition-opacity hover:opacity-90"
                        >
                          Shop all {link.label.toLowerCase()}
                          <Sparkles className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}

            <span className="mx-1 hidden h-4 w-px shrink-0 bg-white/15 sm:block" />
            <Link
              to="/search?discount=30"
              className="flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1.5 font-outfit text-[12.5px] font-semibold text-[#F2C36B] transition-colors hover:bg-white/10"
            >
              <Flame className="h-3.5 w-3.5" /> Deals
            </Link>
            <Link
              to="/search?isNew=true"
              className="hidden shrink-0 rounded-md px-2.5 py-1.5 font-outfit text-[12.5px] transition-colors hover:bg-white/10 hover:text-white sm:block"
            >
              New in
            </Link>
            <Link
              to="/studio"
              className="hidden shrink-0 rounded-md px-2.5 py-1.5 font-outfit text-[12.5px] transition-colors hover:bg-white/10 hover:text-white lg:block"
            >
              3D Studio
            </Link>

            <span className="ml-auto hidden shrink-0 items-center gap-1.5 pl-4 font-grotesk text-[9.5px] uppercase tracking-[0.16em] text-white/45 xl:flex">
              <Sparkles className="h-3 w-3 text-[#F2C36B]" /> New season live
            </span>
          </div>

          <AnimatePresence>
            {allOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="absolute inset-x-0 top-full z-40 border-b border-line bg-white shadow-lift"
              >
                <div className="container-x grid gap-6 py-6 sm:grid-cols-2 lg:grid-cols-5">
                  {['men', 'women', 'kids', 'portal'].map((dept) => (
                    <div key={dept}>
                      <Link
                        to={dept === 'portal' ? '/collections' : `/${dept}`}
                        className="font-grotesk text-[9.5px] uppercase tracking-[0.2em] text-accent hover:underline"
                      >
                        {DEPT_LABELS[dept]}
                      </Link>
                      <ul className="mt-2.5 space-y-1.5">
                        {categories
                          .filter((c) => c.department === dept)
                          .slice(0, 6)
                          .map((cat) => (
                            <li key={cat.id}>
                              <Link
                                to={dept === 'portal' ? '/collections' : `/${dept}?category=${cat.slug}`}
                                className="text-[12.5px] text-ink/70 transition-colors hover:text-ink"
                              >
                                {cat.name}
                              </Link>
                            </li>
                          ))}
                      </ul>
                    </div>
                  ))}
                  <div>
                    <p className="font-grotesk text-[9.5px] uppercase tracking-[0.2em] text-accent">Quick links</p>
                    <ul className="mt-2.5 space-y-1.5 text-[12.5px] text-ink/70">
                      <li><Link to="/search?isNew=true" className="hover:text-ink">New arrivals</Link></li>
                      <li><Link to="/search?sort=popular" className="hover:text-ink">Trending now</Link></li>
                      <li><Link to="/search?discount=30" className="text-coral hover:underline">Today&apos;s deals</Link></li>
                      <li><Link to="/studio" className="hover:text-ink">3D Sneaker Studio</Link></li>
                      <li><Link to="/track" className="hover:text-ink">Track your order</Link></li>
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>


      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[70] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 280 }}
              className="absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col bg-bg"
            >
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <img src="/logo.svg" alt="SOLEVERSE" className="h-9 w-auto" />
                <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="rounded-full p-2 hover:bg-white">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-4">
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setSearchOpen(true);
                  }}
                  className="mb-4 flex w-full items-center gap-2.5 rounded-2xl border border-line bg-white px-4 py-3 text-sm text-muted"
                >
                  <Search className="h-4 w-4" /> Search footwear
                </button>
                <nav className="space-y-0.5">
                  {LINKS.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="flex items-center justify-between rounded-xl px-3 py-3 font-outfit text-[15px] text-ink hover:bg-white"
                    >
                      {link.label}
                      <ChevronDown className="h-3.5 w-3.5 -rotate-90 text-muted/50" />
                    </Link>
                  ))}
                </nav>
                <div className="mt-5 border-t border-line pt-5">
                  <p className="label mb-2">Collections</p>
                  <div className="grid grid-cols-2 gap-2">
                    {categories
                      .filter((c) => c.department === 'portal')
                      .slice(0, 4)
                      .map((c) => (
                        <Link
                          key={c.id}
                          to={c.slug === 'premium-collection' ? '/collections/premium-sneakers' : `/${c.slug.replace('-footwear', '')}`}
                          className="rounded-xl bg-white px-3 py-2.5 text-[12.5px] text-ink/80"
                          onClick={() => setMobileOpen(false)}
                        >
                          {c.name}
                        </Link>
                      ))}
                  </div>
                </div>
                <div className="mt-5 space-y-2 border-t border-line pt-5">
                  {user ? (
                    <>
                      <Link to="/account" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-white">
                        <UserIcon className="h-4 w-4 text-muted" /> My account
                      </Link>
                      <Link to="/account/orders" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-white">
                        <Package className="h-4 w-4 text-muted" /> Orders
                      </Link>
                      {user.role === 'ADMIN' && (
                        <Link to="/admin" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-white">
                          <LayoutDashboard className="h-4 w-4 text-muted" /> Admin dashboard
                        </Link>
                      )}
                      <Link to="/account/wishlist" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-white">
                        <Heart className="h-4 w-4 text-muted" /> Wishlist ({wishlistIds.length})
                      </Link>
                      <button
                        onClick={async () => {
                          await logout();
                          setMobileOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-coral hover:bg-white"
                      >
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </>
                  ) : (
                    <div className="flex gap-2">
                      <Link to="/login" className="btn-primary flex-1 py-2.5 text-[13px]">
                        Sign in
                      </Link>
                      <Link to="/register" className="btn-ghost flex-1 py-2.5 text-[13px]">
                        Register
                      </Link>
                    </div>
                  )}
                </div>
              </div>
              <div className="border-t border-line px-5 py-4">
                <p className="font-grotesk text-[10px] uppercase tracking-[0.2em] text-muted">SOLEVERSE</p>
                <p className="mt-1 text-[12px] text-muted">Premium footwear, designed for every move.</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

