import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, CreditCard, Truck, Store, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { orderService, type PackagingSelectionPayload } from '../services/orderService';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import { useLanguageStore } from '../store/languageStore';
import { useShopSettingsStore } from '../store/shopSettingsStore';
import { formatCurrency } from '../lib/utils';
import type { Language, Address } from '@maharaja-brands/shared';

interface CartLineLike {
  productId?: string | { _id?: string };
  variantId?: string;
  quantity: number;
  productName?: { ta: string; en: string };
  variantSize?: string;
  unitPrice?: { amount: number };
  packaging?: PackagingSelectionPayload;
  product?: { id?: string; name?: { ta: string; en: string } };
  variant?: { size?: string; price?: { sale?: { amount: number }; regular?: { amount: number } } };
}

export function Checkout() {
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const { user } = useAuthStore();
  const { items, fetchCart, clearCart, getSubtotal } = useCartStore();
  const { settings, fetchSettings } = useShopSettingsStore();
  const lang = language as Language;

  const [deliveryType, setDeliveryType] = useState<'delivery' | 'pickup'>('delivery');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi'>('cod');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [newAddress, setNewAddress] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    landmark: '',
    city: settings.address.city || 'Udangudi',
    state: settings.address.state || 'Tamil Nadu',
    pincode: settings.address.pincode || '628203',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrderNumber, setPlacedOrderNumber] = useState<string | null>(null);
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);

  useEffect(() => {
    fetchCart();
    fetchSettings();
  }, [fetchCart, fetchSettings]);

  const savedAddresses: Address[] = user?.addresses || [];
  useEffect(() => {
    if (!selectedAddressId && savedAddresses.length > 0) {
      const def = savedAddresses.find(a => a.isDefault) || savedAddresses[0];
      setSelectedAddressId(def.id || '');
    }
  }, [savedAddresses, selectedAddressId]);

  const subtotal = getSubtotal();

  const buildOrderItems = () => {
    return (items as unknown as CartLineLike[]).map(line => {
      const productId = typeof line.productId === 'string'
        ? line.productId
        : (line.productId?._id || line.product?.id || '');
      return {
        productId,
        variantId: String(line.variantId || ''),
        quantity: line.quantity,
        ...(line.packaging && {
          packaging: {
            requestedTotalValue: line.packaging.requestedTotalValue,
            requestedUnit: line.packaging.requestedUnit,
            breakdown: line.packaging.breakdown,
          },
        }),
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || items.length === 0) return;

    setError(null);
    let deliveryAddress: Address | undefined;

    if (deliveryType === 'delivery') {
      const picked = savedAddresses.find(a => a.id === selectedAddressId);
      if (picked) {
        deliveryAddress = picked;
      } else {
        if (!newAddress.name.trim() || !newAddress.phone.trim() || !newAddress.line1.trim() || !/^\d{6}$/.test(newAddress.pincode.trim())) {
          setError(lang === 'ta'
            ? 'தயவுசெய்து முழுமையான டெலிவரி முகவரியும் 6 இலக்க பின்கோடும் உள்ளிடவும்.'
            : 'Please enter a complete delivery address with a valid 6-digit pincode.');
          return;
        }
        deliveryAddress = {
          type: 'home',
          ...newAddress,
          isDefault: false,
          createdAt: new Date(),
        };
      }
    }

    setSubmitting(true);
    try {
      const orderItems = buildOrderItems();
      let razorpayOrderId: string | undefined;

      // Server calculates authoritative amount in integer paise; client never sends amount.
      if (paymentMethod === 'upi') {
        const rzpOrder = await orderService.createRazorpayOrder({
          items: orderItems,
          receipt: `chk_${Date.now()}`,
        });
        razorpayOrderId = rzpOrder.id;
      }

      const order = await orderService.placeOrder({
        items: orderItems,
        deliveryType,
        ...(deliveryType === 'delivery' && deliveryAddress && {
          deliveryAddress: {
            type: deliveryAddress.type || 'home',
            name: deliveryAddress.name,
            phone: deliveryAddress.phone,
            line1: deliveryAddress.line1,
            line2: deliveryAddress.line2,
            landmark: deliveryAddress.landmark,
            city: deliveryAddress.city,
            state: deliveryAddress.state,
            pincode: deliveryAddress.pincode,
          },
        }),
        deliveryInstructions: deliveryInstructions.trim() || undefined,
        paymentMethod,
        ...(razorpayOrderId && { razorpayOrderId }),
      });

      await clearCart();
      setPlacedOrderId(order.id);
      setPlacedOrderNumber(order.orderNumber);
    } catch (err: unknown) {
      const axiosMsg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
      setError(axiosMsg || (lang === 'ta' ? 'ஆர்டர் செய்ய முடியவில்லை.' : 'Failed to place order.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrderId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="card max-w-md w-full p-8 text-center">
          <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-primary mb-2">
            {lang === 'ta' ? 'ஆர்டர் பதிவு செய்யப்பட்டது!' : 'Order Placed!'}
          </h1>
          <p className="text-text-muted mb-6">
            {lang === 'ta' ? 'ஆர்டர் எண்:' : 'Order Number:'} <strong>{placedOrderNumber}</strong>
          </p>
          <div className="flex flex-col gap-3">
            <Button onClick={() => navigate(`/orders/${placedOrderId}`)}>
              {lang === 'ta' ? 'ஆர்டரைக் காண்க' : 'View Order'}
            </Button>
            <Link to="/products" className="btn btn-outline">
              {lang === 'ta' ? 'மேலும் வாங்க' : 'Continue Shopping'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container max-w-4xl">
        <Link to="/cart" className="inline-flex items-center text-sm text-primary hover:underline mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" />
          {lang === 'ta' ? 'கூடைக்குத் திரும்பு' : 'Back to Cart'}
        </Link>

        <h1 className="heading-2 text-primary mb-6">
          {lang === 'ta' ? 'ஆர்டர் உறுதிப்படுத்தல்' : 'Checkout'}
        </h1>

        {items.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-text-muted mb-4">
              {lang === 'ta' ? 'உங்கள் கூடை காலியாக உள்ளது.' : 'Your cart is empty.'}
            </p>
            <Link to="/products" className="btn btn-primary">
              {lang === 'ta' ? 'பொருட்களைக் காண்க' : 'Browse Products'}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {error && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-2 text-sm">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Delivery vs Pickup */}
              <div className="card p-6">
                <h2 className="font-bold text-primary mb-4">
                  {lang === 'ta' ? 'பெறும் முறை' : 'Fulfillment Method'}
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('delivery')}
                    className={`p-4 rounded-xl border-2 flex items-center justify-center gap-2 font-semibold ${deliveryType === 'delivery' ? 'border-primary bg-primary/5 text-primary' : 'border-border-color text-text-muted'}`}
                  >
                    <Truck className="w-5 h-5" />
                    {lang === 'ta' ? 'வீட்டு டெலிவரி' : 'Home Delivery'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType('pickup')}
                    className={`p-4 rounded-xl border-2 flex items-center justify-center gap-2 font-semibold ${deliveryType === 'pickup' ? 'border-primary bg-primary/5 text-primary' : 'border-border-color text-text-muted'}`}
                  >
                    <Store className="w-5 h-5" />
                    {lang === 'ta' ? 'கடையில் எடுப்பு' : 'Shop Pickup'}
                  </button>
                </div>

                {deliveryType === 'pickup' && (
                  <p className="mt-4 text-sm text-text-muted flex items-start gap-2">
                    <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-primary" />
                    <span>
                      {settings.name[lang] || 'Maharaja Brands'} —{' '}
                      {[settings.address.line1, settings.address.city, settings.address.state, settings.address.pincode].filter(Boolean).join(', ')}
                    </span>
                  </p>
                )}
              </div>

              {/* Delivery Address */}
              {deliveryType === 'delivery' && (
                <div className="card p-6 space-y-4">
                  <h2 className="font-bold text-primary">
                    {lang === 'ta' ? 'டெலிவரி முகவரி' : 'Delivery Address'}
                  </h2>

                  {savedAddresses.length > 0 && (
                    <div className="space-y-2">
                      {savedAddresses.map(addr => (
                        <label
                          key={addr.id}
                          className={`block p-3 rounded-xl border-2 cursor-pointer text-sm ${selectedAddressId === addr.id ? 'border-primary bg-primary/5' : 'border-border-color'}`}
                        >
                          <input
                            type="radio"
                            name="savedAddress"
                            className="mr-2"
                            checked={selectedAddressId === addr.id}
                            onChange={() => setSelectedAddressId(addr.id || '')}
                          />
                          <strong>{addr.name}</strong> ({addr.phone}) — {addr.line1}, {addr.city} - {addr.pincode}
                        </label>
                      ))}
                      <label className={`block p-3 rounded-xl border-2 cursor-pointer text-sm ${!selectedAddressId ? 'border-primary bg-primary/5' : 'border-border-color'}`}>
                        <input
                          type="radio"
                          name="savedAddress"
                          className="mr-2"
                          checked={!selectedAddressId}
                          onChange={() => setSelectedAddressId('')}
                        />
                        {lang === 'ta' ? 'புதிய முகவரி உள்ளிடவும்' : 'Use a new address'}
                      </label>
                    </div>
                  )}

                  {!selectedAddressId && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input label={lang === 'ta' ? 'பெயர்' : 'Name'} value={newAddress.name} onChange={e => setNewAddress(p => ({ ...p, name: e.target.value }))} required />
                      <Input label={lang === 'ta' ? 'தொலைபேசி' : 'Phone'} value={newAddress.phone} onChange={e => setNewAddress(p => ({ ...p, phone: e.target.value }))} required />
                      <div className="sm:col-span-2">
                        <Input label={lang === 'ta' ? 'முகவரி வரிசை 1' : 'Address Line 1'} value={newAddress.line1} onChange={e => setNewAddress(p => ({ ...p, line1: e.target.value }))} required />
                      </div>
                      <Input label={lang === 'ta' ? 'முகவரி வரிசை 2' : 'Address Line 2'} value={newAddress.line2} onChange={e => setNewAddress(p => ({ ...p, line2: e.target.value }))} />
                      <Input label={lang === 'ta' ? 'அடையாளம்' : 'Landmark'} value={newAddress.landmark} onChange={e => setNewAddress(p => ({ ...p, landmark: e.target.value }))} />
                      <Input label={lang === 'ta' ? 'நகரம்' : 'City'} value={newAddress.city} onChange={e => setNewAddress(p => ({ ...p, city: e.target.value }))} required />
                      <Input label={lang === 'ta' ? 'பின்கோடு' : 'Pincode'} value={newAddress.pincode} onChange={e => setNewAddress(p => ({ ...p, pincode: e.target.value }))} required />
                    </div>
                  )}
                </div>
              )}

              {/* Payment Method */}
              <div className="card p-6 space-y-3">
                <h2 className="font-bold text-primary flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  {lang === 'ta' ? 'கட்டண முறை' : 'Payment Method'}
                </h2>
                <label className={`block p-3 rounded-xl border-2 cursor-pointer text-sm ${paymentMethod === 'cod' ? 'border-primary bg-primary/5' : 'border-border-color'}`}>
                  <input type="radio" name="pay" className="mr-2" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                  {lang === 'ta' ? 'கேஷ் ஆன் டெலிவரி / கடையில் பணம்' : 'Cash on Delivery / Pay at Shop'}
                </label>
                <label className={`block p-3 rounded-xl border-2 cursor-pointer text-sm ${paymentMethod === 'upi' ? 'border-primary bg-primary/5' : 'border-border-color'}`}>
                  <input type="radio" name="pay" className="mr-2" checked={paymentMethod === 'upi'} onChange={() => setPaymentMethod('upi')} />
                  {lang === 'ta' ? 'ஆன்லைன் கட்டணம் (Razorpay UPI/Card)' : 'Online Payment (Razorpay UPI/Card)'}
                </label>
                <Input
                  label={lang === 'ta' ? 'குறிப்பு (விருப்பம்)' : 'Delivery Instructions (Optional)'}
                  value={deliveryInstructions}
                  onChange={e => setDeliveryInstructions(e.target.value)}
                />
              </div>
            </div>

            {/* Order Summary */}
            <div className="card p-6 h-fit space-y-4">
              <h2 className="font-bold text-primary">
                {lang === 'ta' ? 'ஆர்டர் சுருக்கம்' : 'Order Summary'}
              </h2>
              <div className="space-y-2 text-sm">
                {(items as unknown as CartLineLike[]).map((line, idx) => {
                  const name = line.productName?.[lang] || line.product?.name?.[lang] || 'Product';
                  const price = line.unitPrice?.amount ?? line.variant?.price?.sale?.amount ?? line.variant?.price?.regular?.amount ?? 0;
                  return (
                    <div key={idx} className="flex justify-between gap-2">
                      <div>
                        <span>{name}</span>
                        {line.variantSize && <span className="text-text-muted"> ({line.variantSize})</span>}
                        <span className="text-text-muted"> × {line.quantity}</span>
                        {line.packaging && (
                          <div className="text-xs text-text-muted">
                            {line.packaging.requestedTotalValue}{line.packaging.requestedUnit} ({line.packaging.breakdown.map(b => `${b.packetCount}×${b.size}`).join(', ')})
                          </div>
                        )}
                      </div>
                      <span className="font-medium">{formatCurrency(price * line.quantity)}</span>
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-border-color pt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-muted">{lang === 'ta' ? 'துணை மொத்தம்' : 'Subtotal'}</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">{lang === 'ta' ? 'டெலிவரி கட்டணம்' : 'Delivery Charge'}</span>
                  <span className="text-xs text-text-muted">
                    {deliveryType === 'pickup'
                      ? formatCurrency(0)
                      : (lang === 'ta' ? 'கடை உறுதிப்படுத்தும்' : 'Confirmed by shop')}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-base pt-2 border-t border-border-color">
                  <span>{lang === 'ta' ? 'மதிப்பிடப்பட்ட மொத்தம்' : 'Estimated Total'}</span>
                  <span className="text-primary">{formatCurrency(subtotal)}</span>
                </div>
              </div>
              <Button type="submit" className="w-full" size="lg" loading={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    {lang === 'ta' ? 'செயலாக்கப்படுகிறது...' : 'Placing Order...'}
                  </>
                ) : (
                  lang === 'ta' ? 'ஆர்டர் செய்ய' : 'Place Order'
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default Checkout;
