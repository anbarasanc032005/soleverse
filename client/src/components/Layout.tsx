import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AnnouncementBar from './AnnouncementBar';
import Navbar from './Navbar';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import SearchOverlay from './SearchOverlay';

function themeFor(pathname: string) {
  if (pathname === '/' || pathname === '') return 'theme-home';
  if (pathname.startsWith('/men')) return 'theme-men';
  if (pathname.startsWith('/women')) return 'theme-women';
  if (pathname.startsWith('/kids')) return 'theme-kids';
  if (pathname.startsWith('/collections')) return 'theme-collections';
  if (pathname.startsWith('/admin')) return 'theme-admin';
  if (pathname.startsWith('/studio')) return 'theme-studio';
  return 'theme-home';
}

export default function Layout() {
  const { pathname } = useLocation();
  const theme = themeFor(pathname);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return (
    <div className={`page-theme ${theme} flex min-h-screen flex-col`} data-theme={theme}>
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <SearchOverlay />
    </div>
  );
}
