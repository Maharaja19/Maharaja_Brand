import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Truck, Shield, HeadphonesIcon, Star, MapPin, Phone, Mail } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Image } from '../components/ui/Image';
import { Badge } from '../components/ui/Badge';
import { productService } from '../services/productService';
import { useLanguageStore } from '../store/languageStore';
import { useShopSettingsStore } from '../store/shopSettingsStore';
import { formatCurrency } from '../lib/utils';
import type { Product, Language } from '@maharaja-brands/shared';

const FEATURES = [
  { icon: Sparkles, title: { ta: 'தூய்மையான மிளகு', en: 'Pure Spices' }, desc: { ta: 'கலப்படமற்ற முதல் தர மிளகு பொருட்கள்', en: 'Unadulterated premium spice products' } },
  { icon: Truck, title: { ta: 'விரைவான விநியோகம்', en: 'Fast Delivery' }, desc: { ta: 'உடன்குடி பகுதியில் நாள் முழுவதும் விநியோகம்', en: 'Same-day delivery in Udangudi area' } },
  { icon: Shield, title: { ta: 'நம்பகமான தரம்', en: 'Trusted Quality' }, desc: { ta: 'நாவல் வருடங்களாக நம்பகமான சேவை', en: 'Years of trusted service' } },
  { icon: HeadphonesIcon, title: { ta: 'வாடிக்கையாளர் ஆதரவு', en: 'Customer Support' }, desc: { ta: 'நேரடி கடை உதவி', en: 'Direct shop support' } },
];

const SHOP_HOURS = { ta: 'நாள் முழுவதும்: 8:00 AM - 9:00 PM', en: 'Daily: 8:00 AM - 9:00 PM' };

export function Home() {
  const { language } = useLanguageStore();
  const { settings, fetchSettings } = useShopSettingsStore();
  const lang = language as Language;
  const shopName = settings.name[lang] || 'Maharaja Brands';
  const addressText = [
    settings.address.line1,
    settings.address.line2,
    settings.address.city,
    settings.address.state,
    settings.address.pincode,
  ].filter(Boolean).join(', ');
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const response = await productService.getFeaturedProducts(6);
        setFeaturedProducts(response);
      } catch (error) {
        console.error('Failed to fetch featured products:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  const scrollToProducts = () => {
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary/5 via-white to-secondary/5">
        <div className="container py-20 lg:py-32">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="gold" className="mb-6 animate-fade-in">
              <Star className="w-3 h-3 mr-1" />
              {language === 'ta' ? '100% தூய்மை • நியாயமான விலை • உடனடி விநியோகம்' : '100% Pure • Fair Prices • Fast Delivery'}
            </Badge>
            <h1 className="heading-1 text-primary mb-6 animate-slide-up text-balance">
              {language === 'ta'
                ? 'தரமான பொருட்கள்<span class="block text-secondary">நம்பிக்கையான சேவை</span>'
                : 'Quality Products<span class="block text-secondary">Trusted Service</span>'}
            </h1>
            <p className="text-xl text-text-muted mb-8 max-w-2xl mx-auto animate-fade-in">
              {language === 'ta'
                ? 'உங்களுக்குத் தேவையான பொருட்களை எங்கள் கடையிலிருந்து எளிதாக ஆர்டர் செய்யுங்கள். தூய்மையான மிளகு, நறுமண மசாலா மற்றும் ஆரோக்கியமான பலசரக்கு.'
                : 'Order your essentials easily from our shop. Pure spices, aromatic masalas, and healthy groceries.'}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up">
              <Button size="lg" onClick={scrollToProducts} className="w-full sm:w-auto">
                <span>🛍️ </span>
                {language === 'ta' ? 'பொருட்களைப் பார்க்க' : 'Browse Products'}
              </Button>
              <Button variant="outline" size="lg" onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })} className="w-full sm:w-auto">
                <span>📞 </span>
                {language === 'ta' ? 'கடைக்கு அழைக்க' : 'Call Shop'}
              </Button>
            </div>
          </div>
        </div>

        {/* Floating Shop Card */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md px-4 animate-slide-up">
          <div className="bg-primary rounded-2xl border-2 border-gold-500 p-6 shadow-2xl shadow-primary/20">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-xl bg-white p-2 border-2 border-gold-500">
                <img src="/shop-logo.png" alt="Maharaja Brands" className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white">{shopName}</h3>
                {addressText && <p className="text-gold-200 text-sm">{addressText}</p>}
              </div>
            </div>
            {settings.phone && (
              <a href={`tel:${settings.phone}`} className="flex items-center justify-center gap-2 bg-gold-500 text-white font-extrabold py-3 rounded-xl hover:bg-gold-600 transition-colors">
                <Phone className="w-5 h-5" />
                <span className="text-lg">{settings.phone}</span>
              </a>
            )}
            <div className="mt-4 pt-4 border-t border-white/20 space-y-2 text-sm text-gold-100">
              {addressText && <div className="flex justify-between gap-2"><span>{language === 'ta' ? 'முகவரி:' : 'Address:'}</span><strong className="text-right">{addressText}</strong></div>}
              <div className="flex justify-between"><span>{language === 'ta' ? 'ஆர்டர் முறை:' : 'Order Mode:'}</span><strong>{language === 'ta' ? 'இணையதளம் / தொலைபேசி அழைப்பு' : 'Website / Phone Call'}</strong></div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section bg-white" aria-labelledby="features-heading">
        <div className="container">
          <header className="text-center mb-16">
            <h2 id="features-heading" className="heading-2 text-primary mb-4">
              {language === 'ta' ? 'நம்மை ஏன் தேர்வு செய்வீர்கள்?' : 'Why Choose Us?'}
            </h2>
            <p className="text-text-muted max-w-2xl mx-auto">
              {language === 'ta'
                ? 'நமது கடை தரமான மிளகு மற்றும் வாடிக்கையாளர் திருப்திக்கு அரிந்துள்ள பாரம்பரிய கடை.'
                : 'Our shop is a traditional store known for quality spices and customer satisfaction.'}
            </p>
          </header>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {FEATURES.map((feature, index) => (
              <article key={index} className="card-hover p-6 text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <feature.icon className="w-8 h-8 text-primary" />
                </div>
                <h3 className="heading-3 text-primary mb-2">{feature.title[language as 'ta' | 'en']}</h3>
                <p className="text-text-muted">{feature.desc[language as 'ta' | 'en']}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section id="products" className="section bg-gradient-to-b from-white to-gray-50" aria-labelledby="featured-heading">
        <div className="container">
          <header className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <h2 id="featured-heading" className="heading-2 text-primary">
                {language === 'ta' ? 'முன்முடிவு பொருட்கள்' : 'Featured Products'}
              </h2>
              <p className="text-text-muted mt-1">
                {language === 'ta'
                  ? 'எங்கள் வாடிக்கையாளர்கள் பிடித்திருக்கும் பிரபலமான பொருட்கள்.'
                  : 'Our customers\' favorite products.'}
              </p>
            </div>
            <Link to="/products" className="btn btn-outline self-end md:self-center">
              {language === 'ta' ? 'அனைத்தையும் காண' : 'View All'} <ArrowRight className="w-4 h-4" />
            </Link>
          </header>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="card p-6 animate-pulse">
                  <div className="aspect-square bg-gray-200 rounded-xl mb-4" />
                  <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} language={language} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="section bg-primary relative overflow-hidden" aria-labelledby="cta-heading">
        <div className="absolute inset-0 bg-[url('/pattern.svg')] opacity-5" />
        <div className="container relative">
          <div className="max-w-3xl mx-auto text-center">
            <h2 id="cta-heading" className="heading-1 text-white mb-6">
              {language === 'ta'
                ? 'இன்று ஆர்டர் செய்யுங்கள், நாளை ஆரோக்கியமாக வாழுங்கள்'
                : 'Order Today, Live Healthy Tomorrow'}
            </h2>
            <p className="text-xl text-gold-200 mb-8 max-w-2xl mx-auto">
              {language === 'ta'
                ? 'தூய்மையான மிளகு பொருட்கள் உங்கள் வீட்டு வாயிலைக் கண்டு வருவர். இப்போது ஆர்டர் செய்யுங்கள்.'
                : 'Pure spice products delivered to your doorstep. Order now.'}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" variant="gold" onClick={scrollToProducts} className="w-full sm:w-auto">
                <span>🛒 </span>
                {language === 'ta' ? 'இப்போது ஆர்டர் செய்ய' : 'Order Now'}
              </Button>
              <Button size="lg" variant="outline" onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })} className="w-full sm:w-auto border-white text-white hover:bg-white/10">
                <span>📞 </span>
                {settings.phone || (language === 'ta' ? 'தொடர்பு கொள்ள' : 'Contact Us')}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="section bg-white" aria-labelledby="contact-heading">
        <div className="container">
          <header className="text-center mb-12">
            <h2 id="contact-heading" className="heading-2 text-primary mb-4">
              {language === 'ta' ? 'எங்களைத் தொடர்பு கொள்ளுங்கள்' : 'Contact Us'}
            </h2>
            <p className="text-text-muted max-w-2xl mx-auto">
              {language === 'ta'
                ? 'எங்கள் கடை நேரடியாக வருகிறோம் அல்லது ஆன்லைன் ஆர்டர் செய்யுங்கள். எங்கள் விவரங்கள் எங்கும் கிடைக்கும்.'
                : 'Visit our shop directly or order online. Our details are available everywhere.'}
            </p>
          </header>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <article className="card p-6 text-center hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center">
                <MapPin className="w-8 h-8 text-primary" />
              </div>
              <h3 className="heading-3 text-primary mb-2">{language === 'ta' ? 'எங்கள் கடை' : 'Our Shop'}</h3>
              <address className="not-italic text-text-muted leading-relaxed">
                {addressText || (language === 'ta' ? 'உடன்குடி, தமிழ்நாடு' : 'Udangudi, Tamil Nadu')}
              </address>
              <div className="mt-4 pt-4 border-t border-border-color">
                <p className="text-sm text-text-muted">{SHOP_HOURS[lang]}</p>
              </div>
            </article>
            <article className="card p-6 text-center hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Phone className="w-8 h-8 text-primary" />
              </div>
              <h3 className="heading-3 text-primary mb-2">{language === 'ta' ? 'தொலைபேசி' : 'Phone'}</h3>
              {settings.phone ? (
                <a href={`tel:${settings.phone}`} className="block text-2xl font-bold text-primary hover:text-primary-dark transition-colors my-2">
                  {settings.phone}
                </a>
              ) : (
                <p className="text-sm text-text-muted my-2">{language === 'ta' ? 'கடை அமைப்புகளில் புதுப்பிக்கப்படும்' : 'Configured via shop settings'}</p>
              )}
              <p className="text-sm text-text-muted">{language === 'ta' ? 'நேரடி உதவிக்கு அழைக்கவும்' : 'Call for direct support'}</p>
            </article>
            <article className="card p-6 text-center hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Mail className="w-8 h-8 text-primary" />
              </div>
              <h3 className="heading-3 text-primary mb-2">{language === 'ta' ? 'மின்னஞ்சல்' : 'Email'}</h3>
              {settings.email ? (
                <a href={`mailto:${settings.email}`} className="block text-primary hover:text-primary-dark transition-colors my-2">
                  {settings.email}
                </a>
              ) : (
                <p className="text-sm text-text-muted my-2">{language === 'ta' ? 'கடை அமைப்புகளில் புதுப்பிக்கப்படும்' : 'Configured via shop settings'}</p>
              )}
              <p className="text-sm text-text-muted">{language === 'ta' ? 'எங்களுக்கு மின்னஞ்சல் அனுப்பவும்' : 'Send us an email'}</p>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}

function ProductCard({ product, language }: { product: Product; language: Language }) {
  const lang = language as 'ta' | 'en';
  const primaryImage = product.images.find(img => img.isPrimary) || product.images[0];
  const minPrice = Math.min(...product.variants.map(v => v.price.regular.amount));
  const minVariant = product.variants.find(v => v.price.regular.amount === minPrice);

  return (
    <Link to={`/products/${product.id}`} className="card-hover group">
      <div className="aspect-square relative overflow-hidden bg-gray-50">
        <Image
          src={primaryImage?.url || '/placeholder.svg'}
          alt={product.name[lang]}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {product.isFeatured && (
          <Badge variant="gold" className="absolute top-3 left-3">
            ⭐ {language === 'ta' ? 'முன்முடிவு' : 'Featured'}
          </Badge>
        )}
        <div className="absolute bottom-3 left-3 right-3 flex justify-between opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="primary" size="sm" className="flex-1 mr-1">
            🛒 {language === 'ta' ? 'சேர்' : 'Add'}
          </Button>
          <Button variant="outline" size="sm" className="flex-1 ml-1">
            👁️ {language === 'ta' ? 'நோக்கு' : 'View'}
          </Button>
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Badge variant="outline" size="sm">{product.category}</Badge>
          {product.isFeatured && <Badge variant="gold" size="sm">⭐</Badge>}
        </div>
        <h3 className="font-bold text-text-main group-hover:text-primary transition-colors line-clamp-1 mb-1">
          {product.name[lang]}
        </h3>
        <p className="text-sm text-text-muted mb-3 line-clamp-2">{product.description[lang]}</p>
        <div className="flex items-center justify-between">
          <span className="text-xl font-extrabold text-primary">
            {formatCurrency(minPrice, 'INR', language)}
          </span>
          <span className="text-sm text-text-muted">{minVariant?.size || ''}</span>
        </div>
      </div>
    </Link>
  );
}