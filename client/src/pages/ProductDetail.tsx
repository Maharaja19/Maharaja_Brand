import { useState, useEffect, Fragment } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Star, Shield, Truck, Leaf, Share2, Heart, AlertCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Image } from '../components/ui/Image';
import { Badge } from '../components/ui/Badge';
import { QuantitySelector } from '../components/ui/QuantitySelector';
import { Modal } from '../components/ui/Modal';
import { productService } from '../../services/productService';
import { useCartStore } from '../../store/cartStore.tsx';
import { useAuthStore } from '../../store/authStore.tsx';
import { useLanguageStore } from '../../store/languageStore';
import { formatCurrency, formatMoney } from '../../lib/utils';
import { ProductCard } from '../components/products/ProductCard';
import { cn } from '../../lib/utils';
import type { Product, ProductVariant, Language } from '@maharaja-brands/shared';

const STATUS_TIMELINE: { status: string; label: { ta: string; en: string }; icon: React.ReactNode }[] = [
  { status: 'pending', label: { ta: 'ஆர்டர் வைக்கப்பட்டது', en: 'Order Placed' }, icon: <CheckCircle className="w-5 h-5" /> },
  { status: 'payment_pending', label: { ta: 'கட்டணம் 대기中', en: 'Payment Pending' }, icon: <Clock className="w-5 h-5" /> },
  { status: 'payment_verified', label: { ta: 'கட்டணம் சரிபார்க்கப்பட்டது', en: 'Payment Verified' }, icon: <CheckCircle className="w-5 h-5" /> },
  { status: 'customer_contacted', label: { ta: 'வாடிக்கையாளர் தொடர்பு கொள்ளப்பட்டது', en: 'Customer Contacted' }, icon: <Clock className="w-5 h-5" /> },
  { status: 'address_verified', label: { ta: 'முகவரி சரிபார்க்கப்பட்டது', en: 'Address Verified' }, icon: <MapPin className="w-5 h-5" /> },
  { status: 'confirmed', label: { ta: 'உறுதி செய்யப்பட்டது', en: 'Confirmed' }, icon: <CheckCircle className="w-5 h-5" /> },
  { status: 'preparing', label: { ta: 'தயாராகுகிறது', en: 'Preparing' }, icon: <Clock className="w-5 h-5" /> },
  { status: 'ready_for_dispatch', label: { ta: 'அனுப்பத்திற்கு தயார்', en: 'Ready for Dispatch' }, icon: <Truck className="w-5 h-5" /> },
  { status: 'dispatched', label: { ta: 'அனுப்பப்பட்டது', en: 'Dispatched' }, icon: <Truck className="w-5 h-5" /> },
  { status: 'out_for_delivery', label: { ta: 'விநியோகத்தில்', en: 'Out for Delivery' }, icon: <Truck className="w-5 h-5" /> },
  { status: 'delivered', label: { ta: 'வசதி செய்யப்பட்டது', en: 'Delivered' }, icon: <CheckCircle className="w-5 h-5" /> },
  { status: 'completed', label: { ta: 'முடிந்தது', en: 'Completed' }, icon: <CheckCircle className="w-5 h-5" /> },
  { status: 'cancelled', label: { ta: 'ரத்து செய்யப்பட்டது', en: 'Cancelled' }, icon: <AlertCircle className="w-5 h-5" /> },
];

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const { addToCart } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  const lang = language as Language;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isInWishlist, setIsInWishlist] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const data = await productService.getProductById(id);
        setProduct(data);
        if (data.variants.length > 0) {
          setSelectedVariant(data.variants[0]);
        }
      } catch (error) {
        setError(language === 'ta' ? 'பொருள் கிடைக்கவில்லை' : 'Product not found');
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id, language]);

  const handleAddToCart = async () => {
    if (!product || !selectedVariant) return;
    if (!useAuthStore.getState().isAuthenticated) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    try {
      await useCartStore.getState().addToCart(product.id, selectedVariant.id, quantity);
    } catch (error) {
      console.error('Failed to add to cart:', error);
    }
  };

  const handleBuyNow = async () => {
    if (!product || !selectedVariant) return;
    if (!useAuthStore.getState().isAuthenticated) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    try {
      await useCartStore.getState().addToCart(product.id, selectedVariant.id, quantity);
      navigate('/checkout');
    } catch (error) {
      console.error('Failed to add to cart:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container py-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
            <ProductDetailSkeleton />
            <ProductDetailSkeleton />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="container text-center py-16">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h2 className="text-xl font-bold text-text-main mb-2">
            {language === 'ta' ? 'பொருள் கிடைக்கவில்லை' : 'Product Not Found'}
          </h2>
          <p className="text-text-muted mb-6">
            {language === 'ta' ? 'நீங்கள் தேடும் பொருள் கிடைக்கவில்லை அல்லது நீக்கப்பட்டிருக்கலாம்.' : 'The product you are looking for does not exist or has been removed.'}
          </p>
          <Link to="/products" className="btn btn-primary">
            <ArrowLeft className="w-4 h-4 mr-1" />
            {language === 'ta' ? 'பொருட்கள் பக்கத்திற்கு திரும்பு' : 'Back to Products'}
          </Link>
        </div>
      </div>
    );
  }

  const primaryImage = product.images.find(img => img.isPrimary) || product.images[0];
  const galleryImages = product.images.length > 1 ? product.images : [primaryImage].filter(Boolean);
  const minPrice = Math.min(...product.variants.map(v => v.price.regular.amount));
  const maxPrice = Math.max(...product.variants.map(v => v.price.regular.amount));
  const isPriceRange = minPrice !== maxPrice;
  const inStock = selectedVariant?.stock && selectedVariant.stock > 0 && selectedVariant.isActive;
  const lowStock = selectedVariant?.stock && selectedVariant.stock <= (selectedVariant.lowStockThreshold || 10) && selectedVariant.isActive;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <nav className="bg-white border-b border-border-color" aria-label="Breadcrumb">
        <div className="container py-3">
          <ol className="flex items-center gap-2 text-sm text-text-muted flex-wrap" role="list">
            <li><Link to="/" className="hover:text-primary">{language === 'ta' ? 'முகப்பு' : 'Home'}</Link></li>
            <li className="text-primary">/</li>
            <li><Link to="/products" className="hover:text-primary">{language === 'ta' ? 'பொருட்கள்' : 'Products'}</Link></li>
            <li className="text-primary">/</li>
            <li className="text-text-main truncate max-w-xs" aria-current="page">{product.name[language as 'ta' | 'en']}</li>
          </ol>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 max-w-6xl mx-auto">
          {/* Gallery */}
          <div className="space-y-4">
            {/* Main Image */}
            <div className="aspect-square relative rounded-2xl overflow-hidden bg-gray-50">
              <Image
                src={product.images[selectedImageIndex]?.url || '/placeholder.svg'}
                alt={product.name[language as 'ta' | 'en']}
                className="w-full h-full object-cover"
              />
              {product.isFeatured && (
                <Badge variant="gold" className="absolute top-4 left-4">
                  ⭐ {language === 'ta' ? 'முன்முடிவு' : 'Featured'}
                </Badge>
              )}
            </div>

            {/* Thumbnails */}
            {galleryImages.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {galleryImages.map((img, index) => (
                  <button
                    key={img.id}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                      index === selectedImageIndex
                        ? 'border-primary ring-2 ring-primary/20'
                        : 'border-transparent hover:border-primary/50'
                    }`}
                    aria-label={`${language === 'ta' ? 'படம்' : 'Image'} ${index + 1}`}
                    aria-current={index === selectedImageIndex ? 'true' : 'false'}
                  >
                    <Image
                      src={img.url}
                      alt={product.name[language as 'ta' | 'en']}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Trust Badges */}
            <div className="flex flex-wrap gap-3 pt-4">
              <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50 rounded-xl text-emerald-700 text-sm">
                <Shield className="w-4 h-4" />
                <span>{language === 'ta' ? '100% தூய்மை' : '100% Pure'}</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 rounded-xl text-blue-700 text-sm">
                <Truck className="w-4 h-4" />
                <span>{language === 'ta' ? 'விரைவு விநியோகம்' : 'Fast Delivery'}</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 rounded-xl text-amber-700 text-sm">
                <Leaf className="w-4 h-4" />
                <span>{language === 'ta' ? 'இயற்கை' : 'Natural'}</span>
              </div>
            </div>
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {/* Category & Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" size="sm">{product.category}</Badge>
              {product.isFeatured && <Badge variant="gold" size="sm">⭐ {language === 'ta' ? 'முன்முடிவு' : 'Featured'}</Badge>}
            </div>

            <h1 className="heading-1 text-text-main">{product.name[language as 'ta' | 'en']}</h1>

            {/* Price */}
            <div className="flex flex-wrap items-baseline gap-4">
              <span className="text-3xl font-extrabold text-primary">
                {isPriceRange
                  ? `${formatCurrency(minPrice, 'INR', language)} - ${formatCurrency(maxPrice, 'INR', language)}`
                  : formatMoney(selectedVariant?.price.regular || { amount: minPrice, currency: 'INR' }, language)}
              </span>
              {selectedVariant && (
                <span className="text-text-muted text-lg">{selectedVariant.size}</span>
              )}
            </div>

            {/* Stock Status */}
            <div className="flex items-center gap-2">
              {(() => {
                if (!inStock) {
                  return (
                    <div>
                      <span className="w-2 h-2 rounded-full bg-red-500" />
                      <span className="text-red-600 font-medium">{language === 'ta' ? 'இருப்பில் இல்லை' : 'Out of Stock'}</span>
                    </div>
                  );
                }
                if (lowStock) {
                  return (
                    <Fragment>
                      <AlertCircle className="w-5 h-5 text-amber-600" />
                      <span className="text-amber-700 font-medium">
                        {language === 'ta' ? `குறைந்த இருப்பு: ${selectedVariant?.stock} விளிம்பு` : `Low stock: ${selectedVariant?.stock} left`}
                      </span>
                    </Fragment>
                  );
                }
                return (
                  <Fragment>
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-emerald-700 font-medium">
                      {language === 'ta' ? 'இருப்பில் உள்ளது' : 'In Stock'}
                    </span>
                  </Fragment>
                );
              })()}
            </div>

            {/* Description */}
            <div className="prose prose-gray max-w-none">
              <p className="text-text-muted leading-relaxed">{product.description[language as 'ta' | 'en']}</p>
            </div>

            {/* Variant Selector */}
            <div>
              <label className="block text-sm font-medium text-text-main mb-3">
                {language === 'ta' ? 'அளவைத் தேர்வு செய்யவும்' : 'Select Pack Size'}
              </label>
              <div className="flex flex-wrap gap-3">
                {product.variants.filter(v => v.isActive).map((variant) => (
                  <button
                    key={variant.id}
                    onClick={() => {
                      setSelectedVariant(variant);
                      setQuantity(1);
                    }}
                    className={cn(
                      'flex flex-col items-center px-5 py-4 rounded-xl border-2 transition-all',
                      selectedVariant?.id === variant.id
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-border-color hover:border-primary/50 text-text-main'
                    )}
                    disabled={!variant.isActive || !variant.stock || variant.stock <= 0}
                  >
                    <span className="font-bold text-lg">{variant.size}</span>
                    <span className="text-sm text-text-muted">{formatMoney(variant.price.regular, language)}</span>
                    {!variant.stock || variant.stock <= 0 ? (
                      <span className="text-xs text-red-600 mt-1">{language === 'ta' ? 'இருப்பில் இல்லை' : 'Out of Stock'}</span>
                    ) : lowStock && selectedVariant?.id === variant.id ? (
                      <span className="text-xs text-amber-600 mt-1">{language === 'ta' ? `${variant.stock} விட்டு மட்டும்` : `Only ${variant.stock} left`}</span>
                    ) : (
                      <span className="text-xs text-text-muted mt-1">{variant.stock} {language === 'ta' ? 'விடு' : 'left'}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity Selector */}
            <div>
              <label className="block text-sm font-medium text-text-main mb-3">
                {language === 'ta' ? 'எண்ணிக்கை' : 'Quantity'}
              </label>
              <QuantitySelector
                value={quantity}
                onChange={setQuantity}
                min={1}
                max={selectedVariant?.stock || 99}
                size="lg"
                disabled={!inStock}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-border-color">
              <Button
                onClick={handleAddToCart}
                size="lg"
                className="flex-1"
                disabled={!inStock || loading}
              >
                <span className="w-5 h-5">🛒</span>
                {language === 'ta' ? 'கூடையில் சேர்க்க' : 'Add to Cart'}
              </Button>
              <Button
                onClick={handleBuyNow}
                variant="gold"
                size="lg"
                className="flex-1"
                disabled={!inStock || loading}
              >
                <span className="w-5 h-5">⚡</span>
                {language === 'ta' ? 'இப்போது வாங்கு' : 'Buy Now'}
              </Button>
            </div>

            {/* Share & Wishlist */}
            <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-border-color">
              <button
                onClick={() => setShowShareModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-border-color hover:border-primary hover:bg-primary/5 transition-colors"
              >
                <Share2 className="w-5 h-5" />
                <span className="font-medium">{language === 'ta' ? 'பகிர்' : 'Share'}</span>
              </button>
              <button
                onClick={() => setIsInWishlist(!isInWishlist)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-xl border-2 transition-colors',
                  isInWishlist ? 'border-red-500 bg-red-50 text-red-600' : 'border-border-color hover:border-primary hover:bg-primary/5'
                )}
              >
                <Heart className={cn('w-5 h-5', isInWishlist ? 'fill-current' : '')} />
                <span className="font-medium">{language === 'ta' ? 'விருப்பம்' : 'Wishlist'}</span>
              </button>
            </div>

            {/* Specs */}
            <div className="pt-6 border-t border-border-color">
              <h3 className="font-bold text-lg mb-4">{language === 'ta' ? 'விவரங்கள்' : 'Specifications'}</h3>
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div><dt className="text-text-muted">{language === 'ta' ? 'பிரிவு' : 'Category'}</dt><dd className="font-medium">{product.category}</dd></div>
                <div><dt className="text-text-muted">{language === 'ta' ? 'ப்ராண்ட்' : 'Brand'}</dt><dd className="font-medium">{product.brand}</dd></div>
                <div><dt className="text-text-muted">{language === 'ta' ? 'எஸ்கெயு' : 'SKU'}</dt><dd className="font-medium font-mono">{selectedVariant?.sku}</dd></div>
                <div><dt className="text-text-muted">{language === 'ta' ? 'பேக்கிங்' : 'Pack Size'}</dt><dd className="font-medium">{selectedVariant?.size}</dd></div>
                <div><dt className="text-text-muted">{language === 'ta' ? 'அலகு' : 'Unit'}</dt><dd className="font-medium">{selectedVariant?.unit}</dd></div>
                <div><dt className="text-text-muted">{language === 'ta' ? 'இருப்பு' : 'Stock'}</dt><dd className="font-medium">{selectedVariant?.stock} {language === 'ta' ? 'விடு' : 'left'}</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RelatedProducts({ productId, category, language }: { productId: string; category: string; language: Language }) {
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRelated = async () => {
      try {
        const response = await productService.getProducts({ category: category as any, limit: 4, page: 1 });
        setRelated(response.data.filter(p => p.id !== productId).slice(0, 4));
      } catch (error) {
        console.error('Failed to fetch related products:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchRelated();
  }, [productId, category, language]);

  if (loading || related.length === 0) return null;

  return (
    <section className="section bg-gray-50" aria-labelledby="related-heading">
      <div className="container">
        <header className="flex items-center justify-between mb-8">
          <h2 id="related-heading" className="heading-2 text-primary">
            {language === 'ta' ? 'தொடர்புடைய பொருட்கள்' : 'Related Products'}
          </h2>
        </header>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {related.map((product) => (
            <ProductCard key={product.id} product={product} language={language} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ProductDetailSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="aspect-square bg-gray-200 rounded-2xl" />
      <div className="space-y-4">
        <div className="h-4 bg-gray-200 rounded w-1/4" />
        <div className="h-8 bg-gray-200 rounded w-1/3" />
        <div className="h-6 bg-gray-200 rounded w-1/2" />
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-4 bg-gray-200 rounded w-1/2" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="h-10 bg-gray-200 rounded" />
        <div className="h-10 bg-gray-200 rounded" />
        <div className="h-10 bg-gray-200 rounded" />
        <div className="h-10 bg-gray-200 rounded" />
      </div>
      <div className="h-32 bg-gray-200 rounded-xl" />
      <div className="grid grid-cols-2 gap-4">
        <div className="h-10 bg-gray-200 rounded" />
        <div className="h-10 bg-gray-200 rounded" />
        <div className="h-10 bg-gray-200 rounded" />
        <div className="h-10 bg-gray-200 rounded" />
      </div>
    </div>
  );
}

import { AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { ArrowLeft } from 'lucide-react';
import { Clock } from 'lucide-react';