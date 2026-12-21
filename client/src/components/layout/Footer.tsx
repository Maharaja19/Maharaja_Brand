import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import { Facebook, Instagram, MessageCircle, MapPin, Phone, Mail, Clock } from 'lucide-react';
import { useLanguageStore } from '../../store/languageStore';
import { useShopSettingsStore } from '../../store/shopSettingsStore';
import type { Language } from '@maharaja-brands/shared';

const FOOTER_LINKS = {
  pages: [
    { href: '/', label: { ta: 'முகப்பு', en: 'Home' } },
    { href: '/products', label: { ta: 'பொருட்கள்', en: 'Products' } },
    { href: '/orders', label: { ta: 'எனது ஆர்டர்கள்', en: 'My Orders' } },
    { href: '/assistant', label: { ta: 'AI உதவியாளர்', en: 'AI Assistant' } },
  ],
  categories: [
    { href: '/products?category=spices', label: { ta: 'மளிகைப் பொருட்கள்', en: 'Spices' } },
    { href: '/products?category=pulses', label: { ta: 'பருப்பு வகைகள்', en: 'Pulses & Lentils' } },
    { href: '/products?category=rice', label: { ta: 'அரிசி வகைகள்', en: 'Rice Varieties' } },
    { href: '/products?category=oil', label: { ta: 'எண்ணெய் வகைகள்', en: 'Oils' } },
  ],
  support: [
    { href: '/products', label: { ta: 'பொருட்கள் பற்றி', en: 'About Products' } },
    { href: '/assistant', label: { ta: 'AI உதவியாளர்', en: 'AI Assistant' } },
    { href: '/login', label: { ta: 'உள்நுழை', en: 'Login' } },
  ],
};

const SHOP_HOURS = {
  ta: 'நாள் முழுவதும்: 8:00 AM - 9:00 PM',
  en: 'Daily: 8:00 AM - 9:00 PM',
};

export function Footer() {
  const { language } = useLanguageStore();
  const { settings, fetchSettings } = useShopSettingsStore();
  const lang = language as Language;

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const addressText = [
    settings.address.line1,
    settings.address.line2,
    settings.address.city,
    settings.address.state,
    settings.address.pincode,
  ].filter(Boolean).join(', ');
  const shopName = settings.name[lang] || 'Maharaja Brands';
  const shopTagline = settings.tagline?.[lang] || '';

  return (
    <footer className="bg-primary text-white" role="contentinfo">
      <div className="container py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center gap-3">
              <img src="/shop-logo.png" alt="Maharaja Brands Logo" className="w-16 h-16 rounded-xl border-2 border-gold-500 p-1 bg-white" />
              <div>
                <h2 className="text-2xl font-extrabold">{shopName}</h2>
                <p className="text-gold-200 font-semibold uppercase tracking-wider text-sm">{shopTagline}</p>
              </div>
            </div>
            <p className="text-gray-300 text-base leading-relaxed max-w-xs">
              {language === 'ta'
                ? 'உங்கள் நம்பிக்கைக்கு தகுந்த தரமான மளிகை மற்றும் பலசரக்குகள். உங்கள் ஆரோக்கியம் எங்கள் முன்னுரிமை.'
                : 'Quality spices and groceries you can trust. Your health is our priority.'}
            </p>
            <div className="flex items-center gap-4 pt-4">
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-gold-500 hover:text-primary transition-colors">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-gold-500 hover:text-primary transition-colors">
                <Instagram className="w-5 h-5" />
              </a>
              {settings.phone && (
                <a href={`https://wa.me/91${settings.phone}`} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-gold-500 hover:text-primary transition-colors">
                  <MessageCircle className="w-5 h-5" />
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-bold text-lg mb-4 text-gold-300">{language === 'ta' ? 'வேகமான இணைப்புகள்' : 'Quick Links'}</h3>
            <nav className="space-y-3">
              {FOOTER_LINKS.pages.map((link) => (
                <Link key={link.href} to={link.href} className="block text-gray-300 hover:text-gold-400 transition-colors">
                  {link.label[lang]}
                </Link>
              ))}
            </nav>
          </div>

          {/* Categories */}
          <div>
            <h3 className="font-bold text-lg mb-4 text-gold-300">{language === 'ta' ? 'பொருள் வகைகள்' : 'Categories'}</h3>
            <nav className="space-y-3">
              {FOOTER_LINKS.categories.map((link) => (
                <Link key={link.href} to={link.href} className="block text-gray-300 hover:text-gold-400 transition-colors">
                  {link.label[lang]}
                </Link>
              ))}
            </nav>
          </div>

          {/* Contact & Hours */}
          <div>
            <h3 className="font-bold text-lg mb-4 text-gold-300">{language === 'ta' ? 'தொடர்பு & நேரம்' : 'Contact & Hours'}</h3>
            <div className="space-y-4 text-gray-300">
              {addressText && (
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-gold-400 mt-0.5 flex-shrink-0" />
                  <address className="not-italic text-sm leading-relaxed">{addressText}</address>
                </div>
              )}
              {settings.phone && (
                <a href={`tel:${settings.phone}`} className="flex items-center gap-3 text-gray-300 hover:text-gold-400 transition-colors">
                  <Phone className="w-5 h-5 text-gold-400 flex-shrink-0" />
                  <span>{settings.phone}</span>
                </a>
              )}
              {settings.email && (
                <a href={`mailto:${settings.email}`} className="flex items-center gap-3 text-gray-300 hover:text-gold-400 transition-colors">
                  <Mail className="w-5 h-5 text-gold-400 flex-shrink-0" />
                  <span>{settings.email}</span>
                </a>
              )}
              <div className="flex items-center gap-3 pt-2">
                <Clock className="w-5 h-5 text-gold-400 flex-shrink-0" />
                <span className="text-sm">{SHOP_HOURS[lang]}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/10 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-400 text-sm">
            © {new Date().getFullYear()} <strong>{shopName}</strong>. {language === 'ta' ? 'அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.' : 'All rights reserved.'}
          </p>
          <p className="text-gray-400 text-sm">
            {settings.address.city}{settings.phone ? ` • ${language === 'ta' ? 'தொலைபேசி' : 'Phone'}: ${settings.phone}` : ''}
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;