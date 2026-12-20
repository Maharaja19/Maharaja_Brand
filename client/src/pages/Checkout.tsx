import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { ArrowLeft, MapPin, User, Mail, Phone, CreditCard, Smartphone, Shield, CheckCircle, AlertCircle, Loader2, Truck, Store, RotateCcw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Image } from '../components/ui/Image';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { orderService, CreateRazorpayOrderData, VerifyPaymentData } from '../../services/orderService';
import { productService } from '../../services/productService';
import { useCartStore } from '../../store/cartStore.tsx';
import { useAuthStore } from '../../store/authStore.tsx';
import { useLanguageStore } from '../../store/languageStore';
import { formatCurrency, formatMoney } from '../../lib/utils';
import { cn } from '../../lib/utils';
import { useAuthStore as useAuthStoreHook } from '../../store/authStore.tsx';
import type { Language, Product, ProductVariant } from '@maharaja-brands/shared';

const FREE_DELIVERY_THRESHOLD = 500;
const DELIVERY_CHARGE = 0;

export function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useLanguageStore();
  const { user, isAuthenticated } = useAuthStoreHook();
  const { items, getSubtotal, getItemCount } = useCartStore();
  const lang = language as Language;

  const from = (location.state as any)?.from || '/cart';

  const [step, setStep] = useState<'details' | 'payment' | 'confirmation'>('details');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    deliveryType: 'delivery' as 'delivery' | 'pickup',
    address: {
      type: 'home' as const,
      name: '',
      phone: '',
      line1: '',
      line2: '',
      landmark: '',
      city: '',
      state: '',
      pincode: '',
    },
    pickupAddress: {
      type: 'work' as const,
      name: 'Maharaja Brands',
      phone: '9486611573',
      line1: 'Door No: 2/49, West Street',
      line2: 'JJ Nagar',
      landmark: '',
      city: 'Udangudi',
      state: 'Tamil Nadu',
      pincode: '628203',
    },
    deliveryInstructions: '',
    paymentMethod: 'upi' as 'upi' | 'cod',
  });

  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);

  const subtotal = useCartStore.getState().getSubtotal();
  const itemCount = useCartStore.getState().getItemCount();
  const deliveryCharge = DELIVERY_CHARGE;
  const total = subtotal + deliveryCharge;

  const t = {
    ta: {
      title: 'ஆர்டர் விவரங்கள்',
      deliveryInfo: 'டெலிவரி தகவல்',
      delivery: 'டெலிவரி',
      pickup: 'கடையில் எடுப்பு',
      name: 'பெயர்',
      phone: 'தொலைபேசி எண்',
      email: 'மின்னஞ்சல்',
      address: 'முகவரி',
      city: 'நகரம்',
      state: 'மாநிலம்',
      pincode: 'பின்கோடு',
      landmark: 'அருகில் உள்ள மாபம் (விருப்பம்)',
      deliveryInstructions: 'டெலிவரி வழிகாட்டிகள் (விருப்பம்)',
      paymentMethod: 'கட்டண முறை',
      upi: 'UPI',
      cod: 'கேச் ஆன் டெலிவரி (கை நிகட்)',
      placeOrder: 'ஆர்டர் செய்ய',
      continue: 'தொடரவும்',
      back: 'பின்',
      required: 'இந்த கோப்புத் தேவை',
      invalidPhone: 'தவறான தொலைபேசி எண்',
      invalidPincode: 'தவறான பின்கோடு',
      orderSuccess: 'ஆர்டர் வெற்றிகரமாக வைக்கப்பட்டது!',
      orderId: 'ஆர்டர் ஐடி',
      processing: 'செயலாக்கப்படுகிறது...',
      deliveryType: 'டெலிவரி வகை',
      addressType: 'முகவரி வகை',
      home: 'வீடு',
      work: 'வேலை',
      other: 'மற்றவை',
    },
    en: {
      title: 'Order Details',
      deliveryInfo: 'Delivery Information',
      delivery: 'Delivery',
      pickup: 'Store Pickup',
      name: 'Name',
      phone: 'Phone Number',
      email: 'Email',
      address: 'Address',
      city: 'City',
      state: 'State',
      pincode: 'Pincode',
      landmark: 'Landmark (Optional)',
      deliveryInstructions: 'Delivery Instructions (Optional)',
      paymentMethod: 'Payment Method',
      upi: 'UPI',
      cod: 'Cash on Delivery (COD)',
      placeOrder: 'Place Order',
      continue: 'Continue',
      back: 'Back',
      required: 'This field is required',
      invalidPhone: 'Invalid phone number',
      invalidPincode: 'Invalid pincode',
      orderSuccess: 'Order placed successfully!',
      orderId: 'Order ID',
      processing: 'Processing...',
      deliveryType: 'Delivery Type',
      addressType: 'Address Type',
      home: 'Home',
      work: 'Work',
      other: 'Other',
    },
  }[language as 'ta' | 'en'];

  useEffect(() => {
    if (user?.addresses) {
      setSavedAddresses(user.addresses);
      const defaultAddr = user.addresses.find((a: any) => a.isDefault);
      if (defaultAddr && !selectedAddressId) {
        setSelectedAddressId(defaultAddr.id);
        setFormData(prev => ({
          ...prev,
          address: { ...prev.address, ...defaultAddr, name: defaultAddr.name, phone: defaultAddr.phone },
        }));
      }
    }
  }, [user, selectedAddressId]);

  // Load cart items with product details
  const cartItems = useCartStore.getState().items;
  const cartItemsWithProducts = useMemo(() => {
    return items.map(item => {
      const product = item.product;
      return { ...item, product };
    });
  }, [items]);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
  };

  const handleAddressInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, address: { ...prev.address, [field]: value } }));
    setError(null);
  };

  const handleAddressSelect = (address: any) => {
    setSelectedAddressId(address.id);
    setFormData(prev => ({
      ...prev,
      address: {
        ...prev.address,
        type: address.type,
        name: address.name,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2 || '',
        landmark: address.landmark || '',
        city: address.city,
        state: address.state,
        pincode: address.pincode,
      },
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.name.trim()) {
      setError(t.required);
      return false;
    }
    if (!formData.phone.trim() || !/^[6-9]\d{9}$/.test(formData.phone)) {
      setError(t.invalidPhone);
      return false;
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('Invalid email');
      return false;
    }
    if (formData.deliveryType === 'delivery') {
      if (!formData.address.line1.trim()) {
        setError(`${t.address} ${t.required}`);
        return false;
      }
      if (!formData.address.city.trim()) {
        setError(`${t.city} ${t.required}`);
        return false;
      }
      if (!formData.address.state.trim()) {
        setError(`${t.state} ${t.required}`);
        return false;
      }
      if (!formData.address.pincode.trim() || !/^\d{6}$/.test(formData.address.pincode)) {
        setError(t.invalidPincode);
        return false;
      }
    }
    return true;
  };

  const handleContinue = () => {
    if (validateForm()) {
      setStep('payment');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setStep('details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlaceOrder = async () => {
    setLoading(true);
    setError(null);

    try {
      // Prepare order items with product details
      const orderItems = items.map(item => {
        const product = item.product;
        const variant = product.variants.find(v => v.id === item.variantId);
        return {
          productId: product.id,
          variantId: item.variantId,
          quantity: item.quantity,
        };
      });

      // Create Razorpay order if UPI
      let razorpayOrderId: string | undefined;
      if (formData.paymentMethod === 'upi') {
        const response = await orderService.createRazorpayOrder({
          amount: { amount: total, currency: 'INR' },
          receipt: `order_${Date.now()}`,
          notes: { userId: useAuthStoreHook.getState().user?.id || '' },
        });
        razorpayOrderId = response.orderId;
      }

      // Place order
      const orderData = {
        items: orderItems,
        deliveryType: formData.deliveryType,
        deliveryAddress: formData.deliveryType === 'delivery' ? formData.address : undefined,
        pickupAddress: formData.deliveryType === 'pickup' ? formData.pickupAddress : undefined,
        deliveryInstructions: formData.deliveryInstructions,
        paymentMethod: formData.paymentMethod,
        razorpayOrderId,
      };

      const order = await orderService.placeOrder(orderData);
      setOrderId(order.id);

      if (formData.paymentMethod === 'upi' && razorpayOrderId) {
        // Redirect to Razorpay checkout
        // This would typically use Razorpay's JS SDK
        // For now, we'll simulate the payment flow
        setStep('confirmation');
        setSuccess(true);
      } else {
        // COD order
        setStep('confirmation');
        setSuccess(true);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : (language === 'ta' ? 'ஆர்டர் வைப்பில் பிழை' : 'Failed to place order');
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="container text-center py-16">
          <h2 className="text-2xl font-bold text-text-main mb-4">
            {language === 'ta' ? 'தேவையானது உள்நுழைவு' : 'Login Required'}
          </h2>
          <p className="text-text-muted mb-6">
            {language === 'ta' ? 'ஆர்டர் வைக்க உள்நுழைவு செய்வதรือ니다' : 'Please login to place an order'}
          </p>
          <Link to="/login">
            <Button size="lg">
              {language === 'ta' ? 'உள்நுழை/பதிவு செய்' : 'Login / Sign Up'}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (itemCount === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="container text-center py-16">
          <h2 className="text-2xl font-bold text-text-main mb-4">
            {language === 'ta' ? 'உங்கள் கூடை காலியாக உள்ளது' : 'Your cart is empty'}
          </h2>
          <Link to="/products">
            <Button size="lg">
              {language === 'ta' ? 'விறுவல் தொடங்கவும்' : 'Start Shopping'}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const progressSteps = [
    { key: 'details', label: { ta: 'விவரங்கள்', en: 'Details' } },
    { key: 'payment', label: { ta: 'கட்டணம்', en: 'Payment' } },
    { key: 'confirmation', label: { ta: 'உறுதிப்படுத்தல்', en: 'Confirmation' } },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container py-8 lg:py-12">
        {/* Progress Indicator */}
        <div className="max-w-3xl mx-auto mb-8">
          <div className="flex items-center justify-between">
            {progressSteps.map((stepItem, index) => (
              <React.Fragment key={stepItem.key}>
                <div className="flex items-center">
                  <div className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-colors',
                    (step === stepItem.key || progressSteps.findIndex(s => s.key === step) > index)
                      ? 'bg-primary text-white'
                      : 'bg-gray-200 text-gray-400'
                  )}>
                    {progressSteps.findIndex(s => s.key === step) > index ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>
                  <span className={cn(
                    'ml-2 text-sm font-medium hidden sm:block',
                    step === stepItem.key ? 'text-primary' : 'text-text-muted'
                  )}>
                    {stepItem.label[language as 'ta' | 'en']}
                  </span>
                </div>
                {index < progressSteps.length - 1 && (
                  <div className={cn(
                    'flex-1 h-1 mx-2',
                    index < progressSteps.findIndex(s => s.key === step) ? 'bg-primary' : 'bg-gray-200'
                  )} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {error && (
          <div className="max-w-3xl mx-auto mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-red-700">{error}</p>
          </div>
        )}

        <div className="max-w-3xl mx-auto">
          {step === 'details' && (
            <DetailsStep
              formData={formData}
              setFormData={setFormData}
              t={t}
              user={user}
              savedAddresses={savedAddresses}
              selectedAddressId={selectedAddressId}
              handleInputChange={handleInputChange}
              handleAddressInputChange={handleAddressInputChange}
              handleAddressSelect={handleAddressSelect}
              handleContinue={handleContinue}
              handleBack={handleBack}
              t={t}
              language={language}
              items={items}
            />
          )}

          {step === 'payment' && (
            <PaymentStep
              formData={formData}
              setFormData={setFormData}
              t={t}
              total={total}
              subtotal={subtotal}
              deliveryCharge={deliveryCharge}
              itemCount={itemCount}
              loading={loading}
              handleBack={handleBack}
              handlePlaceOrder={handlePlaceOrder}
              t={t}
              language={language}
            />
          )}

          {step === 'confirmation' && (
            <ConfirmationStep
              success={success}
              orderId={orderId}
              t={t}
              language={language}
              navigate={navigate}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function DetailsStep({
  formData,
  setFormData,
  t,
  user,
  savedAddresses,
  selectedAddressId,
  handleInputChange,
  handleAddressInputChange,
  handleAddressSelect,
  handleContinue,
  handleBack,
  t: tLabel,
  language,
  items,
}: any) {
  const lang = language as 'ta' | 'en';

  return (
    <div className="max-w-3xl mx-auto">
      <div className="card p-6 lg:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="heading-3 text-primary">{tLabel.title}</h2>
        </div>

        {/* Contact Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label={tLabel.name}
            value={formData.name}
            onChange={(e) => handleInputChange('name', e.target.value)}
            placeholder={tLabel.name}
            required
          />
          <Input
            label={tLabel.phone}
            type="tel"
            value={formData.phone}
            onChange={(e) => handleInputChange('phone', e.target.value)}
            placeholder={tLabel.phone}
            required
          />
          <Input
            label={tLabel.email}
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            placeholder={tLabel.email}
          />
        </div>

        {/* Delivery Type */}
        <div>
          <label className="block text-sm font-medium text-text-main mb-3">
            {tLabel.deliveryType}
          </label>
          <div className="grid grid-cols-2 gap-3">
            {['delivery', 'pickup'].map((type) => (
              <label
                key={type}
                className={cn(
                  'relative p-4 rounded-xl border-2 cursor-pointer transition-all',
                  formData.deliveryType === type
                    ? 'border-primary bg-primary/5'
                    : 'border-border-color hover:border-primary/50'
                )}
              >
                <input
                  type="radio"
                  name="deliveryType"
                  value={type}
                  checked={formData.deliveryType === type}
                  onChange={(e) => handleInputChange('deliveryType', e.target.value)}
                  className="sr-only"
                />
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'w-12 h-12 rounded-xl flex items-center justify-center',
                    type === 'delivery' ? 'bg-blue-50' : 'bg-emerald-50'
                  )}>
                    {type === 'delivery' ? (
                      <Truck className="w-6 h-6 text-blue-600" />
                    ) : (
                      <Store className="w-6 h-6 text-emerald-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-text-main">
                      {type === 'delivery' ? tLabel.delivery : tLabel.pickup}
                    </p>
                    <p className="text-sm text-text-muted">
                      {type === 'delivery'
                        ? (language === 'ta' ? 'உங்கள் வீட்டிற்கு டெலிவரி' : 'Delivered to your doorstep')
                        : (language === 'ta' ? 'கடையில் நேரடியாக எடுப்பு' : 'Collect from our shop')}
                      </p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Address Form */}
        <div className="space-y-4">
          {formData.deliveryType === 'delivery' && (
            <>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-text-main">
                  {tLabel.address}
                </label>
                {savedAddresses.length > 0 && (
                  <select
                    value={selectedAddressId || ''}
                    onChange={(e) => {
                      const addr = savedAddresses.find(a => a.id === e.target.value);
                      if (addr) handleAddressSelect(addr);
                    }}
                    className="px-3 py-2 border-2 border-border-color rounded-xl text-text-main focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  >
                    <option value="">{language === 'ta' ? 'சேமிக்கப்பட்ட முகவரியைத் தேர்வு செய்யவும்' : 'Select saved address'}</option>
                    {savedAddresses.map((addr: any) => (
                      <option key={addr.id} value={addr.id}>
                        {addr.name} - {addr.line1}, {addr.city} - {addr.pincode}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label={tLabel.name}
                  value={formData.address.name}
                  onChange={(e) => handleAddressInputChange('name', e.target.value)}
                  placeholder={tLabel.name}
                  required
                />
                <Input
                  label={tLabel.phone}
                  type="tel"
                  value={formData.address.phone}
                  onChange={(e) => handleAddressInputChange('phone', e.target.value)}
                  placeholder={tLabel.phone}
                  required
                />
              </div>
              <Input
                label={tLabel.address}
                value={formData.address.line1}
                onChange={(e) => handleAddressInputChange('line1', e.target.value)}
                placeholder={tLabel.address}
                required
              />
              <Input
                label={tLabel.landmark}
                value={formData.address.line2}
                onChange={(e) => handleAddressInputChange('line2', e.target.value)}
                placeholder={tLabel.landmark}
              />
              <Input
                label={tLabel.landmark}
                value={formData.address.landmark}
                onChange={(e) => handleAddressInputChange('landmark', e.target.value)}
                placeholder={tLabel.landmark}
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input
                  label={tLabel.city}
                  value={formData.address.city}
                  onChange={(e) => handleAddressInputChange('city', e.target.value)}
                  placeholder={tLabel.city}
                  required
                />
                <Input
                  label={tLabel.state}
                  value={formData.address.state}
                  onChange={(e) => handleAddressInputChange('state', e.target.value)}
                  placeholder={tLabel.state}
                  required
                />
                <Input
                  label={tLabel.pincode}
                  value={formData.address.pincode}
                  onChange={(e) => handleAddressInputChange('pincode', e.target.value)}
                  placeholder={tLabel.pincode}
                  maxLength={6}
                  required
                />
              </div>
              <Input
                label={tLabel.deliveryInstructions}
                value={formData.deliveryInstructions}
                onChange={(e) => handleInputChange('deliveryInstructions', e.target.value)}
                placeholder={tLabel.deliveryInstructions}
                multiline
                rows={2}
              />
            </>
          )}
        </div>
      </div>
    </div>
    )
  );
}

function PaymentStep({
  formData,
  setFormData,
  t,
  total,
  subtotal,
  deliveryCharge,
  itemCount,
  loading,
  handleBack,
  handlePlaceOrder,
  t: tLabel,
  language,
}: any) {
  const lang = language as 'ta' | 'en';

  return (
    <div className="max-w-3xl mx-auto">
      <div className="card p-6 lg:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="heading-3 text-primary">{tLabel.paymentMethod}</h2>
          <Button variant="outline" onClick={handleBack} size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" />
            {tLabel.back}
          </Button>
        </div>

        <div className="space-y-4">
          {['upi', 'cod'].map((method) => (
            <label
              key={method}
              className={cn(
                'relative p-4 rounded-xl border-2 cursor-pointer transition-all',
                formData.paymentMethod === method
                  ? 'border-primary bg-primary/5'
                  : 'border-border-color hover:border-primary/50'
              )}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={method}
                checked={formData.paymentMethod === method}
                onChange={(e) => handleInputChange('paymentMethod', e.target.value)}
                className="sr-only"
              />
              <div className="flex items-center gap-4">
                <div className={cn(
                  'w-12 h-12 rounded-xl flex items-center justify-center',
                  method === 'upi' ? 'bg-blue-50' : 'bg-emerald-50'
                )}>
                  {method === 'upi' ? (
                    <Smartphone className="w-6 h-6 text-blue-600" />
                  ) : (
                    <CreditCard className="w-6 h-6 text-emerald-600" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-text-main">
                    {method === 'upi' ? tLabel.upi : tLabel.cod}
                  </p>
                  <p className="text-sm text-text-muted">
                    {method === 'upi'
                      ? (language === 'ta' ? 'UPI, கார்டு, நெற்றுல் வங்கி வழியாக பாதுகாப்பான கட்டணம்' : 'Secure payment via UPI, Card, Net Banking')
                      : (language === 'ta' ? 'கை நிகட் கண்டு தகவல் கோடு முறையில் கட்டணம்' : 'Pay when you receive your order')}
                  </p>
                </div>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Order Summary */}
      <div className="card p-6 bg-gray-50">
        <h3 className="font-bold text-lg mb-4">{tLabel.title}</h3>
        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-text-muted">{tLabel.subtotal} ({itemCount} items)</span>
            <span className="font-semibold">{formatCurrency(subtotal, 'INR', language)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-text-muted">{tLabel.delivery}</span>
            <span className="font-semibold text-emerald-600">
              {deliveryCharge === 0 ? tLabel.free : formatCurrency(deliveryCharge, 'INR', language)}
            </span>
          </div>
          <div className="flex justify-between text-lg font-bold pt-2 border-t border-border-color">
            <span>{tLabel.total}</span>
            <span>{formatCurrency(total, 'INR', language)}</span>
          </div>
        </div>

        <Button
          onClick={handlePlaceOrder}
          className="w-full mt-6"
          size="lg"
          loading={loading}
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              {tLabel.processing}
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5 mr-2" />
              {tLabel.placeOrder} - {formatCurrency(total, 'INR', language)}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

function ConfirmationStep({
  success,
  orderId,
  t,
  language,
  navigate,
}: any) {
  const lang = language as 'ta' | 'en';

  return (
    <div className="max-w-md mx-auto text-center py-12">
      <div className="card p-8 space-y-6">
        {success ? (
          <>
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-emerald-100 flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-emerald-600" />
            </div>
            <h2 className="heading-2 text-emerald-600">{t.orderSuccess}</h2>
            <p className="text-text-muted">
              {language === 'ta'
                ? 'உங்கள் ஆர்டர் வெற்றிகரமாக வைக்கப்பட்டது. எங்கள் துறை நிர்வாக அமைப்பு விரைவில் உங்களை தொடர்பு கொள்ளும்.'
                : 'Your order has been placed successfully. Our team will contact you shortly.'}
            </p>
            {orderId && (
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-text-muted">{t.orderId}</p>
                <p className="font-mono font-bold text-lg text-primary">{orderId}</p>
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Link to="/orders">
                <Button className="w-full sm:w-auto">
                  <span className="w-5 h-5">📦</span>
                  {language === 'ta' ? 'எனது ஆர்டர்களைப் பார்க்க' : 'View My Orders'}
                </Button>
              </Link>
              <Link to="/products">
                <Button variant="outline" className="w-full sm:w-auto">
                  <span className="w-5 h-5">🛍️</span>
                  {language === 'ta' ? 'விறுவல் தொடரவும்' : 'Continue Shopping'}
                </Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
              <AlertCircle className="w-10 h-10 text-red-600" />
            </div>
            <h2 className="heading-2 text-red-600">{language === 'ta' ? 'ஆர்டர் தோல்வி' : 'Order Failed'}</h2>
            <p className="text-text-muted mb-6">
              {language === 'ta'
                ? 'உங்கள் ஆர்டர் செயலாக்குவதில் பிழை ஏற்பட்டது. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.'
                : 'There was an error processing your order. Please try again.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={() => navigate(from)} className="w-full sm:w-auto">
                <ArrowLeft className="w-4 h-4 mr-1" />
                {language === 'ta' ? 'மீண்டும் முயற்சி' : 'Try Again'}
              </Button>
              <Link to="/cart">
                <Button variant="outline" className="w-full sm:w-auto">
                  <span className="w-5 h-5">🛒</span>
                  {language === 'ta' ? 'கூடைக்குத் திரும்பு' : 'Back to Cart'}
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';