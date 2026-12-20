import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Minus, Trash2, RotateCcw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Image } from '../components/ui/Image';
import { Badge } from '../components/ui/Badge';
import { QuantitySelector } from '../components/ui/QuantitySelector';
import { useCartStore } from '../../store/cartStore.tsx';
import { useAuthStore } from '../../store/authStore.tsx';
import { useLanguageStore } from '../../store/languageStore';
import { formatCurrency, formatMoney } from '../../lib/utils';
import type { Language } from '@maharaja-brands/shared';

const FREE_DELIVERY_THRESHOLD = 500;
const DELIVERY_CHARGE = 0;

export function Cart() {
  const navigate = useNavigate();
  const { items, getSubtotal, getItemCount, updateQuantity, removeItem, clearCart } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  const { language } = useLanguageStore();
  const lang = language as Language;

  const subtotal = useCartStore.getState().getSubtotal();
  const itemCount = useCartStore.getState().getItemCount();
  const deliveryCharge = DELIVERY_CHARGE;
  const freeDeliveryThreshold = FREE_DELIVERY_THRESHOLD;
  const remainingForFreeDelivery = Math.max(0, freeDeliveryThreshold - subtotal);
  const total = subtotal + deliveryCharge;

  const t = {
    ta: {
      title: 'உங்கள் கூடை',
      empty: 'உங்கள் கூடை காலியாக உள்ளது',
      emptyDesc: 'பொருட்களைத் தேர்வு செய்து கூடையில் சேர்க்கவும்.',
      subtotal: 'பொருட்களின் மொத்தம்',
      delivery: 'டெலிவரி',
      free: 'இலவசம்',
      total: 'மொத்த தொகை',
      checkout: 'ஆர்டர் செய்ய தொடருங்கள்',
      continueShopping: 'விறுவல் தொடரவும்',
      remove: 'நீக்கு',
      update: 'மேம்படுத்து',
      quantityError: 'தவறான எண்ணிக்கை',
    },
    en: {
      title: 'Your Cart',
      empty: 'Your cart is empty',
      emptyDesc: 'Add products to get started.',
      subtotal: 'Subtotal',
      delivery: 'Delivery',
      free: 'Free',
      total: 'Total',
      checkout: 'Proceed to Checkout',
      continueShopping: 'Continue Shopping',
      remove: 'Remove',
      update: 'Update',
      quantityError: 'Invalid quantity',
    },
  }[lang];

  const handleQuantityChange = async (itemId: string, newQuantity: number) => {
    try {
      await useCartStore.getState().updateQuantity(itemId, newQuantity);
    } catch (error) {
      console.error('Failed to update quantity:', error);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    try {
      await useCartStore.getState().removeItem(itemId);
    } catch (error) {
      console.error('Failed to remove item:', error);
    }
  };

  const handleCheckout = () => {
    if (!useAuthStore.getState().isAuthenticated) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    if (itemCount === 0) return;
    navigate('/checkout');
  };

  if (itemCount === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12">
        <div className="max-w-md mx-auto text-center py-16">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center">
            <svg className="w-12 h-12 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-text-main mb-3">{t.empty}</h2>
          <p className="text-text-muted mb-8">{t.emptyDesc}</p>
          <Link to="/products">
            <Button size="lg" className="w-full sm:w-auto">
              <span>🛍️ </span>
              {t.continueShopping}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container py-8 lg:py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Link to="/products" className="flex items-center gap-2 text-text-muted hover:text-primary transition-colors mb-2">
              <ArrowLeft className="w-5 h-5" />
              <span className="text-sm font-medium">{language === 'ta' ? 'விறுவல் தொடரவும்' : 'Continue Shopping'}</span>
            </Link>
            <h1 className="heading-2 text-primary">{t.title} ({itemCount})</h1>
          </div>
          {itemCount > 0 && (
            <Button variant="outline" onClick={() => { if (confirm(language === 'ta' ? 'நிச்சயமாக அனைத்து பொருட்களையும் நீக்க விரும்புகிறீர்களா?' : 'Are you sure you want to remove all items?')) useCartStore.getState().clearCart(); }}>
              <RotateCcw className="w-4 h-4 mr-1" />
              {language === 'ta' ? 'அனைத்தையும் நீக்கு' : 'Clear Cart'}
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const product = item.product;
              const langKey = language as 'ta' | 'en';
              const primaryImage = product.images.find(img => img.isPrimary) || product.images[0];
              const minPrice = Math.min(...product.variants.map(v => v.price.regular.amount));
              const minVariant = product.variants.find(v => v.price.regular.amount === minPrice);
              const itemTotal = (item.variant?.price?.regular?.amount || minPrice) * item.quantity;
              const inStock = item.variant?.stock && item.variant.stock >= item.quantity && item.variant.isActive;
              const lowStock = item.variant?.stock && item.variant.stock <= (item.variant.lowStockThreshold || 10) && item.variant.isActive;

              return (
                <article key={item._id} className="card p-4 flex gap-4">
                  <Link to={`/products/${product.id}`} className="flex-shrink-0">
                    <Image
                      src={primaryImage?.url || '/placeholder.svg'}
                      alt={product.name[langKey]}
                      width={100}
                      height={100}
                      className="w-24 h-24 rounded-lg object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link to={`/products/${product.id}`} className="block">
                      <h3 className="font-semibold text-text-main truncate">{product.name[langKey]}</h3>
                      <p className="text-sm text-text-muted">{item.variant?.size || minVariant?.size || ''}</p>
                    </Link>
                    <div className="flex items-center justify-between mt-2">
                      <QuantitySelector
                        value={item.quantity}
                        onChange={(qty) => handleQuantityChange(item._id, qty)}
                        min={1}
                        max={item.variant?.stock || 99}
                        size="sm"
                        disabled={!inStock}
                      />
                      <span className="font-bold text-primary">
                        {formatMoney({ amount: itemTotal, currency: 'INR' }, lang)}
                      </span>
                    </div>
                    {!inStock && (
                      <p className="text-sm text-red-600 mt-1">{language === 'ta' ? 'இருப்பில் இல்லை' : 'Out of Stock'}</p>
                    )}
                    {lowStock && inStock && (
                      <p className="text-sm text-amber-600 mt-1">
                        {language === 'ta' ? `குறைந்த இருப்பு: ${item.variant?.stock} விடு` : `Low stock: ${item.variant?.stock} left`}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end justify-between">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveItem(item._id)}
                      aria-label={language === 'ta' ? 'நீக்கு' : 'Remove'}
                    >
                      <Trash2 className="w-5 h-5 text-red-600" />
                    </Button>
                    <div className="text-right">
                      <p className="font-bold text-primary text-lg">
                        {formatCurrency(itemTotal, 'INR', lang)}
                      </p>
                      <p className="text-xs text-text-muted">{item.variant?.size || minVariant?.size}</p>
                    </div>
                  </div>
                </article>
              )}
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="card p-6 sticky top-24 space-y-4">
              <h2 className="heading-3 text-primary">{language === 'ta' ? 'ஆர்டர் خلாசா' : 'Order Summary'}</h2>

              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">{t.subtotal}</span>
                  <span className="font-semibold">{formatCurrency(subtotal, 'INR', lang)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">{t.delivery}</span>
                  <span className="font-semibold text-emerald-600">
                    {deliveryCharge === 0 ? t.free : formatCurrency(deliveryCharge, 'INR', lang)}
                  </span>
                </div>
                {remainingForFreeDelivery > 0 && (
                  <div className="p-3 bg-gold-50 rounded-xl border border-gold-200">
                    <p className="text-sm text-gold-800">
                      {t.freeDeliveryProgress.replace('{amount}', formatCurrency(remainingForFreeDelivery, 'INR', lang))}
                    </p>
                    <div className="mt-2 h-2 bg-gold-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gold-500 transition-all duration-500"
                        style={{ width: `${Math.min(100, (subtotal / freeDeliveryThreshold) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-border-color">
                  <span>{t.total}</span>
                  <span>{formatCurrency(total, 'INR', lang)}</span>
                </div>
              </div>

              <Button
                onClick={handleCheckout}
                className="w-full"
                size="lg"
                disabled={itemCount === 0}
              >
                <CheckCircle className="w-5 h-5" />
                {t.checkout} - {formatCurrency(total, 'INR', lang)}
              </Button>

              <Link to="/products">
                <Button variant="outline" className="w-full">
                  <span className="w-5 h-5">🛍️</span>
                  {t.continueShopping}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const handleQuantityChange = async (itemId: string, newQuantity: number) => {
  try {
    await useCartStore.getState().updateQuantity(itemId, newQuantity);
  } catch (error) {
    console.error('Failed to update quantity:', error);
  }
};

const handleRemoveItem = async (itemId: string) => {
  try {
    await useCartStore.getState().removeItem(itemId);
  } catch (error) {
    console.error('Failed to remove item:', error);
  }
};

const handleCheckout = () => {
  if (!useAuthStore.getState().isAuthenticated) {
    useNavigate('/login', { state: { from: '/checkout' } });
    return;
  }
  if (itemCount === 0) return;
  useNavigate('/checkout');
};

export default Cart;