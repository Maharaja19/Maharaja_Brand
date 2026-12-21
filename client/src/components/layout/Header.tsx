import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Search, ShoppingCart, User, Phone, Globe } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Image } from '../ui/Image';
import { useAuthStore } from '../../store/authStore.tsx';
import { useCartStore } from '../../store/cartStore.tsx';
import { useLanguageStore } from '../../store/languageStore';
import { useShopSettingsStore } from '../../store/shopSettingsStore';
import type { Language } from '@maharaja-brands/shared';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  language: Language;
}

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

const NAV_LINKS = [
  { href: '/', label: { ta: 'முகப்பு', en: 'Home' } },
  { href: '/products', label: { ta: 'பொருட்கள்', en: 'Products' } },
  { href: '/assistant', label: { ta: 'AI உதவியாளர்', en: 'AI Assistant' } },
];

export function Header() {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useAuthStore();
  const { getItemCount, toggleCart } = useCartStore();
  const itemCount = getItemCount();
  const { language, toggleLanguage } = useLanguageStore();
  const { settings } = useShopSettingsStore();
  const SHOP_PHONE = settings.phone;

  const isActive = (href: string) => location.pathname === href || (href !== '/' && location.pathname.startsWith(href));

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-border-color shadow-sm">
      {/* Top Announcement Bar */}
      <div className="bg-primary py-2 px-4">
        <div className="container flex items-center justify-between gap-4 text-white text-sm">
          <div className="flex items-center gap-2">
            <span className="bg-gold-500 text-white px-2 py-0.5 rounded-full text-xs font-bold">
              {language === 'ta' ? 'உடன்குடி' : 'Udangudi'}
            </span>
            <span className="font-medium">
              {language === 'ta'
                ? '✨ எங்கள் கடைக்கு வரவேற்கிறோம் | நேரடி கடை விற்பனை & ஆன்லைன் ஆர்டர்'
                : '✨ Welcome to our shop | Walk-in & Online Orders'}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={`tel:${SHOP_PHONE}`}
              className="flex items-center gap-1 font-semibold hover:underline text-gold-100 transition-colors"
            >
              <Phone className="w-4 h-4" />
              <span>{SHOP_PHONE}</span>
            </a>
          </div>
        </div>
      </div>

      <nav className="bg-white border-b border-border-color" role="navigation" aria-label="Main navigation">
        <div className="container">
          <div className="flex items-center justify-between h-16 lg:h-20 gap-4">
            <Link to="/" onClick={scrollToTop} className="flex items-center gap-3 flex-shrink-0" aria-label="Maharaja Brands Home">
              <Image
                src="/shop-logo.png"
                alt="Maharaja Brands Logo"
                width={48}
                height={48}
                className="rounded-xl border-2 border-gold-500 p-1 bg-white"
              />
              <div className="hidden sm:block">
                <h1 className="text-xl md:text-2xl font-extrabold text-primary leading-tight">
                  {language === 'ta' ? 'மகாராஜா பிராண்ட்' : 'Maharaja Brands'}
                </h1>
                <p className="text-xs font-bold text-secondary uppercase tracking-wider">
                  {language === 'ta' ? 'தரமான மளிகை & பலசரக்கு' : 'Quality Spices & Groceries'}
                </p>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-8">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className={cn(
                    'font-semibold text-sm transition-colors relative py-2',
                    isActive(link.href)
                      ? 'text-primary'
                      : 'text-text-muted hover:text-primary'
                  )}
                >
                  {link.label[language as 'ta' | 'en']}
                  {isActive(link.href) && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-2 h-2 bg-primary rounded-full" />
                  )}
                </Link>
              ))}
            </div>

            <div className="hidden lg:flex items-center gap-3">
              <button
                onClick={toggleLanguage}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 border-border-color text-text-main hover:border-primary hover:bg-primary/5 transition-all"
                aria-label={language === 'ta' ? 'Switch to English' : 'தமிழில் மாற்று'}
              >
                <Globe className="w-4 h-4" />
                <span className="font-medium">{language === 'ta' ? 'English' : 'தமிழ்'}</span>
              </button>

              <button
                onClick={() => setIsSearchOpen(true)}
                className="p-2 rounded-xl border-2 border-border-color hover:border-primary hover:bg-primary/5 transition-colors"
                aria-label="Search products"
              >
                <Search className="w-5 h-5 text-text-muted" />
              </button>

              <button onClick={toggleCart} className="relative p-2 rounded-xl hover:bg-primary/5 transition-colors">
                <ShoppingCart className="w-6 h-6 text-primary" />
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {itemCount > 99 ? '99+' : itemCount}
                  </span>
                )}
              </button>

              <UserMenu />
            </div>

            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-primary hover:bg-primary/10"
              aria-label="Open menu"
            >
              <Menu className="w-7 h-7" />
            </button>
          </div>
        </div>
      </nav>

      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        language={language}
      />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        query={searchQuery}
        onQueryChange={setSearchQuery}
        language={language}
      />
    </header>
  );
}

function MobileMenu({ isOpen, onClose, language }: Omit<MobileMenuProps, never>) {
  const { isAuthenticated } = useAuthStore();
  const { toggleCart, getItemCount } = useCartStore();
  const itemCount = getItemCount();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/50 animate-fade-in" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-sm bg-white shadow-xl animate-slide-in-right flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border-color">
          <div className="flex items-center gap-3">
            <Image src="/shop-logo.png" alt="Logo" width={40} height={40} className="rounded-lg border-2 border-gold-500 p-1" />
            <strong className="text-primary text-lg">{language === 'ta' ? 'மகாராஜா பிராண்ட்' : 'Maharaja Brands'}</strong>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-primary/10">
            <X className="w-6 h-6 text-text-main" />
          </button>
        </div>
        <nav className="flex-1 p-4 space-y-3 overflow-y-auto">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={onClose}
              className="block px-4 py-3 rounded-xl font-semibold text-lg transition-colors hover:bg-primary/10 text-primary"
            >
              {link.label[language as 'ta' | 'en']}
            </a>
          ))}
          <div className="border-t border-border-color my-4 pt-4 space-y-3">
            <button
              onClick={() => { toggleCart(); onClose(); }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-primary/5 text-primary font-semibold"
            >
              <span>🛒 {language === 'ta' ? 'கூடை' : 'Cart'}</span>
              {itemCount > 0 && (
                <span className="w-6 h-6 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </button>
            {useShopSettingsStore.getState().settings.phone && (
              <a
                href={`tel:${useShopSettingsStore.getState().settings.phone}`}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 text-emerald-700 font-semibold"
              >
                <span>📞</span>
                <span>{language === 'ta' ? 'கடைக்கு அழைக்க' : 'Call Shop'}</span>
              </a>
            )}
            {isAuthenticated ? (
              <>
                <a href="/profile" onClick={onClose} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-border-color text-text-main font-semibold hover:border-primary hover:bg-primary/5">
                  <User className="w-5 h-5" />
                  <span>{language === 'ta' ? 'எனது சுயவிவரம்' : 'My Profile'}</span>
                </a>
                <a href="/orders" onClick={onClose} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-border-color text-text-main font-semibold hover:border-primary hover:bg-primary/5">
                  <span>📦</span>
                  <span>{language === 'ta' ? 'எனது ஆர்டர்கள்' : 'My Orders'}</span>
                </a>
              </>
            ) : (
              <a href="/login" onClick={onClose} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary text-white font-semibold hover:bg-primary-dark">
                <User className="w-5 h-5" />
                <span>{language === 'ta' ? 'உள்நுழை' : 'Login'}</span>
              </a>
            )}
          </div>
        </nav>
      </div>
      </div>
    );
  }

function SearchModal({ isOpen, onClose, query, onQueryChange, language }: SearchModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/50 animate-fade-in" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 animate-slide-down">
        <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-border-color animate-scale-in">
          <div className="flex items-center gap-3 p-4 border-b border-border-color">
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-primary/10">
              <X className="w-6 h-6 text-text-main" />
            </button>
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={language === 'ta' ? 'பொருட்களைத் தேடுங்கள்...' : 'Search products...'}
              className="flex-1 px-4 py-3 border-2 border-border-color rounded-xl text-lg text-text-main placeholder-text-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              autoFocus
            />
          </div>
          <div className="p-4">
            <p className="text-center text-text-muted py-8">
              {language === 'ta' ? 'தேடல் முடிவுகள் இங்கே தோன்றும்' : 'Search results will appear here'}
            </p>
          </div>
        </div>
      </div>
      </div>
    );
  }

function UserMenu() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { language } = useLanguageStore();

  if (!isAuthenticated) {
    return (
      <Link to="/login" className="btn btn-outline btn-sm">
        <User className="w-4 h-4" />
        <span className="hidden sm:inline">{language === 'ta' ? 'உள்நுழை' : 'Login'}</span>
      </Link>
    );
  }

  return (
    <div className="relative group">
      <button className="flex items-center gap-2 px-3 py-2 rounded-xl border-2 border-border-color hover:border-primary hover:bg-primary/5 transition-all">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
          <User className="w-5 h-5 text-primary" />
        </div>
        <span className="font-semibold text-sm hidden md:inline">{user?.name || 'User'}</span>
      </button>
      <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl border border-border-color shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all py-2 z-20">
        <Link to="/profile" className="block px-4 py-2 text-text-main hover:bg-primary/5">
          👤 {language === 'ta' ? 'எனது проபைல்' : 'My Profile'}
        </Link>
        <Link to="/orders" className="block px-4 py-2 text-text-main hover:bg-primary/5">
          📦 {language === 'ta' ? 'எனது ஆர்டர்கள்' : 'My Orders'}
        </Link>
        <hr className="my-1 border-border-color" />
        <button onClick={() => { logout(); }} className="w-full px-4 py-2 text-red-600 hover:bg-red-50">
          🚪 {language === 'ta' ? 'வெளியேறு' : 'Logout'}
        </button>
      </div>
    </div>
  );
}

export default Header;