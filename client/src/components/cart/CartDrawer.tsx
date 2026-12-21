import { useEffect } from 'react';
import { X, Trash2, CheckCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { formatCurrency, formatMoney } from '../../lib/utils';
import { Button } from '../ui/Button';
import { Image } from '../ui/Image';
import { QuantitySelector } from '../ui/QuantitySelector';
import { useCartStore } from '../../store/cartStore.tsx';
import { useAuthStore } from '../../store/authStore.tsx';
import { useLanguageStore } from '../../store/languageStore';
import type { Language } from '@maharaja-brands/shared';

export function CartDrawer() {
  const { isOpen, closeCart, items, getSubtotal, getItemCount } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  const { language } = useLanguageStore();
  const navigate = useNavigate();
  const lang = language as Language;

  const subtotal = getSubtotal();
  const itemCount = getItemCount();
  const deliveryCharge = 0;
  const freeDeliveryThreshold = 500;
  const remainingForFreeDelivery = Math.max(0, freeDeliveryThreshold - subtotal);
  const total = subtotal + deliveryCharge;

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const handleQuantityChange = async (itemId: string, quantity: number) => {
    try {
      await useCartStore.getState().updateQuantity(itemId, quantity);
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
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    if (itemCount === 0) return;
    closeCart();
    navigate('/checkout');
  };

  if (!isOpen) return null;

  const t = {
    ta: {
      title: 'உங்கள் கூடை',
      empty: 'உங்கள் கூடை காலியாக உள்ளது',
      emptyDesc: 'பொருட்களைத் தேர்வு செய்து கூடையில் சேர்க்கவும்.',
      subtotal: 'பொருட்களின் மொத்தம்',
      delivery: 'டெலிவரி',
      free: 'இலவசம்',
      total: 'மொத்த தொகை',
      freeDeliveryProgress: 'இலவச டெலிவரிக்கு ₹{amount} Tamil Nadu வெளியில் இருக்க வேண்டும்',
      checkout: 'ஆர்டர் செய்ய தொடரவும்',
      continueShopping: 'விறுவல் தொடரவும்',
      remove: 'நீக்கு',
      itemRemoved: 'பொருள் நீக்கப்பட்டது',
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
      freeDeliveryProgress: 'Add ₹{amount} more for free delivery',
      checkout: 'Proceed to Checkout',
      continueShopping: 'Continue Shopping',
      remove: 'Remove',
      itemRemoved: 'Item removed',
      quantityError: 'Invalid quantity',
    },
  }[lang];

  if (itemCount === 0) {
    return (
      <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
        <div className="fixed inset-0 bg-black/50 animate-fade-in" onClick={closeCart} />
        <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl animate-slide-in-right flex flex-col">
          <div className="flex items-center justify-between p-4 border-b border-border-color">
            <h2 className="text-xl font-bold text-text-main">{t.title}</h2>
            <button onClick={closeCart} className="p-2 rounded-lg hover:bg-primary/10">
              <X className="w-6 h-6 text-text-main" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-text-main mb-2">{t.empty}</h3>
              <p className="text-text-muted mb-6">{t.emptyDesc}</p>
              <Button onClick={() => { closeCart(); navigate('/products'); }} className="w-full">
                🛍️ {t.continueShopping}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/50 animate-fade-in" onClick={closeCart} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl animate-slide-in-right flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border-color sticky top-0 bg-white z-10">
          <h2 className="text-xl font-bold text-text-main">{t.title} ({itemCount})</h2>
          <button onClick={closeCart} className="p-2 rounded-lg hover:bg-primary/10">
            <X className="w-6 h-6 text-text-main" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {items.map((item) => {
            const product = item.product;
            const langKey = language as 'ta' | 'en';
            const primaryImage = product.images.find(img => img.isPrimary) || product.images[0];
            const minPrice = Math.min(...product.variants.map(v => v.price.regular.amount));
            const minVariant = product.variants.find(v => v.price.regular.amount === minPrice);
            const itemTotal = (item.variant?.price?.regular?.amount || minPrice) * item.quantity;
            const inStock = item.variant?.stock && item.variant.stock >= item.quantity && item.variant.isActive;
            const lowStock = item.variant?.stock && item.variant.stock <= (item.variant.lowStockThreshold || 10) && item.variant.isActive;

            const rawItem = item as unknown as { id?: string; _id?: string };
            const itemId = rawItem.id || rawItem._id || item.variantId;
            return (
              <article key={itemId} className="flex gap-3 p-3 bg-gray-50 rounded-xl border border-border-color">
                <Link to={`/products/${product.id}`} className="flex-shrink-0">
                  <Image
                    src={primaryImage?.url || '/placeholder.svg'}
                    alt={product.name[langKey]}
                    width={72}
                    height={72}
                    className="w-18 h-18 rounded-lg object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/products/${product.id}`} className="block">
                    <h4 className="font-semibold text-text-main truncate">{product.name[langKey]}</h4>
                    <p className="text-sm text-text-muted">{item.variant?.size || minVariant?.size || ''}</p>
                  </Link>
                  <div className="flex items-center justify-between mt-2">
                    <QuantitySelector
                      value={item.quantity}
                      onChange={(qty) => handleQuantityChange(itemId, qty)}
                      min={1}
                      max={item.variant?.stock || 99}
                      size="sm"
                      disabled={!inStock}
                    />
                    <span className="font-bold text-primary">
                      {formatMoney({ amount: itemTotal, currency: 'INR' }, langKey)}
                    </span>
                  </div>
                  {!inStock && (
                    <p className="text-sm text-red-600 mt-1">{t.quantityError}</p>
                  )}
                  {lowStock && inStock && (
                    <p className="text-sm text-amber-600 mt-1">
                      {t.freeDeliveryProgress.replace('{amount}', formatCurrency(item.variant?.stock || 0, 'INR', langKey))}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleRemoveItem(itemId)}
                  className="flex-shrink-0 p-2 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                  aria-label={t.remove}
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </article>
            )
          })}
          </div>

          {/* Summary */}
          <div className="border-t border-border-color p-4 space-y-3 bg-white sticky bottom-0">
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

            <Button
              onClick={handleCheckout}
              className="w-full"
              size="lg"
              disabled={itemCount === 0}
            >
              <CheckCircle className="w-5 h-5" />
              {t.checkout} - {formatCurrency(total, 'INR', lang)}
            </Button>

            <Button
              onClick={closeCart}
              variant="outline"
              className="w-full"
            >
              <span className="w-5 h-5">🛍️</span>
              {t.continueShopping}
            </Button>
          </div>
        </div>
      </div>
  );
}

export default CartDrawer;