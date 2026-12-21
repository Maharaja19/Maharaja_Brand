import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Clock, Truck, MapPin, CheckCircle, AlertCircle, RotateCcw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Image } from '../components/ui/Image';
import { orderService } from '../services/orderService';
import { useLanguageStore } from '../store/languageStore';
import { formatCurrency, formatDateTime, getOrderStatusLabel, getOrderStatusColor } from '../lib/utils';
import { cn } from '../lib/utils';
import type { Order, OrderStatus, Language } from '@maharaja-brands/shared';

const STATUS_TIMELINE: { status: OrderStatus; label: { ta: string; en: string }; icon: React.ReactNode }[] = [
  { status: 'pending', label: { ta: 'ஆர்டர் வைக்கப்பட்டது', en: 'Order Placed' }, icon: <CheckCircle className="w-5 h-5" /> },
  { status: 'payment_pending', label: { ta: 'கட்டணம் நிலுவையில்', en: 'Payment Pending' }, icon: <Clock className="w-5 h-5" /> },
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

export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const lang = language as Language;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modMessage, setModMessage] = useState('');
  const [modSubmitting, setModSubmitting] = useState(false);
  const [modFeedback, setModFeedback] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrder = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const data = await orderService.getOrderById(id);
        setOrder(data);
      } catch (error) {
        setError(language === 'ta' ? 'ஆர்டர் கிடைக்கவில்லை' : 'Order not found');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id, language]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container py-12">
          <OrderDetailSkeleton />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="container text-center py-16">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h2 className="text-xl font-bold text-text-main mb-2">
            {language === 'ta' ? 'ஆர்டர் கிடைக்கவில்லை' : 'Order Not Found'}
          </h2>
          <p className="text-text-muted mb-6">
            {language === 'ta' ? 'நீங்கள் தேடும் ஆர்டர் கிடைக்கவில்லை அல்லது நீக்கப்பட்டிருக்கலாம்.' : 'The order you are looking for does not exist or has been removed.'}
          </p>
          <Link to="/orders" className="btn btn-primary">
            <ArrowLeft className="w-4 h-4 mr-1" />
            {language === 'ta' ? 'ஆர்டர்கள் பக்கத்திற்கு திரும்பு' : 'Back to Orders'}
          </Link>
        </div>
      </div>
    );
  }

  const t = {
    ta: {
      orderDetails: 'ஆர்டர் விவரங்கள்',
      orderNumber: 'ஆர்டர் எண்',
      status: 'நிலை',
      placedOn: 'வைக்கப்பட்ட தேதி',
      items: 'பொருட்கள்',
      subtotal: 'பொருட்களின் மொத்தம்',
      deliveryCharge: 'டெலிவரி கட்டணம்',
      total: 'மொத்தம்',
      paymentMethod: 'கட்டண முறை',
      deliveryType: 'டெலிவரி வகை',
      deliveryAddress: 'டெலிவரி முகவரி',
      pickupAddress: 'கடை எடுப்பு முகவரி',
      timeline: 'நிலை வரலாறு',
      cancelOrder: 'ஆர்டர் ரத்து செய்',
      backToOrders: 'ஆர்டர்களுக்குத் திரும்பு',
      delivery: 'டெலிவரி',
      pickup: 'கடை எடுப்பு',
    },
    en: {
      orderDetails: 'Order Details',
      orderNumber: 'Order Number',
      status: 'Status',
      placedOn: 'Placed On',
      items: 'Items',
      subtotal: 'Subtotal',
      deliveryCharge: 'Delivery Charge',
      total: 'Total',
      paymentMethod: 'Payment Method',
      deliveryType: 'Delivery Type',
      deliveryAddress: 'Delivery Address',
      pickupAddress: 'Pickup Address',
      timeline: 'Status Timeline',
      cancelOrder: 'Cancel Order',
      backToOrders: 'Back to Orders',
      delivery: 'Delivery',
      pickup: 'Store Pickup',
    },
  }[lang];

  const handleCancel = async () => {
    if (!confirm(language === 'ta' ? 'நீங்கள் இந்த ஆர்டரை ரத்து செய்வதில் உறுதியாக இருக்கிறீர்களா?' : 'Are you sure you want to cancel this order?')) return;
    try {
      await orderService.cancelOrder(order.id, language === 'ta' ? 'வாடிக்கையாளர் ரத்து செய்தார்' : 'Cancelled by customer');
      navigate('/orders');
    } catch (error) {
      console.error('Failed to cancel order:', error);
    }
  };

  const isCancellable = ['pending', 'payment_pending', 'confirmed', 'preparing'].includes(order.status);
  const canRequestMod = !['dispatched', 'out_for_delivery', 'delivered', 'completed', 'cancelled', 'refunded'].includes(order.status);
  const modRequests = ((order as unknown as { modificationRequests?: Array<{ _id?: string; message: string; status: string; resolutionNote?: string; requestedAt: string }> }).modificationRequests) || [];

  const handleRequestModification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modMessage.trim().length < 3 || modSubmitting) return;
    setModSubmitting(true);
    setModFeedback(null);
    try {
      const updated = await orderService.requestModification(order.id, modMessage.trim());
      setOrder(updated);
      setModMessage('');
      setModFeedback(language === 'ta' ? 'மாற்றக் கோரிக்கை அனுப்பப்பட்டது.' : 'Modification request submitted.');
    } catch {
      setModFeedback(language === 'ta' ? 'கோரிக்கையை அனுப்ப முடியவில்லை.' : 'Failed to submit modification request.');
    } finally {
      setModSubmitting(false);
    }
  };

  const statusColor = getOrderStatusColor(order.status);
  const statusLabel = getOrderStatusLabel(order.status, lang);
  void statusColor;
  void statusLabel;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container py-8 lg:py-12">
        <div className="flex items-center justify-between mb-8">
          <Link to="/orders" className="flex items-center gap-2 text-text-muted hover:text-primary transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span>{t.backToOrders}</span>
          </Link>
        </div>

        {error && (
          <div className="max-w-4xl mx-auto mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-red-700">{error}</p>
          </div>
        )}

        <div className="max-w-4xl mx-auto">
          <div className="card p-6 lg:p-8 mb-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-2xl font-bold text-text-main">#{order.id}</span>
                  <span className={cn('px-4 py-1.5 rounded-full text-sm font-semibold', getOrderStatusColor(order.status))}>
                    {getOrderStatusLabel(order.status, lang)}
                  </span>
                </div>
                <p className="text-text-muted mt-2">
                  {t.placedOn} {formatDateTime(order.createdAt, lang)}
                </p>
              </div>
              <div className="text-right lg:flex-1">
                <p className="text-3xl font-extrabold text-primary">{formatCurrency(order.total.amount, 'INR', lang)}</p>
                <p className="text-text-muted mt-1">{formatCurrency(order.total.amount, 'INR', lang)}</p>
              </div>
            </div>

            <div className="border-t border-border-color pt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-sm text-text-muted mb-1">{t.paymentMethod}</p>
                  <p className="font-semibold capitalize">{order.paymentMethod === 'upi' ? 'UPI' : 'COD'}</p>
                </div>
                <div>
                  <p className="text-sm text-text-muted mb-1">{t.deliveryType}</p>
                  <p className="font-semibold capitalize">{order.deliveryType === 'delivery' ? 'Delivery' : 'Pickup'}</p>
                </div>
                <div>
                  <p className="text-sm text-text-muted mb-1">{t.placedOn}</p>
                  <p className="font-semibold">{formatDateTime(order.createdAt, lang)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="card p-6 lg:p-8 mb-6">
            <h3 className="heading-3 text-primary mb-4">
              {order.deliveryType === 'delivery' ? t.deliveryAddress : t.pickupAddress}
            </h3>
            <address className="not-italic text-text-muted leading-relaxed">
              {order.deliveryType === 'delivery'
                ? `${order.deliveryAddress?.name}<br/>${order.deliveryAddress?.phone}<br/>${order.deliveryAddress?.line1}${order.deliveryAddress?.line2 ? `, ${order.deliveryAddress.line2}` : ''}${order.deliveryAddress?.landmark ? `, ${order.deliveryAddress.landmark}` : ''}<br/>${order.deliveryAddress?.city}, ${order.deliveryAddress?.state} - ${order.deliveryAddress?.pincode}`
                : `${order.pickupAddress?.name}<br/>${order.pickupAddress?.phone}<br/>${order.pickupAddress?.line1}${order.pickupAddress?.line2 ? `, ${order.pickupAddress.line2}` : ''}<br/>${order.pickupAddress?.city}, ${order.pickupAddress?.state} - ${order.pickupAddress?.pincode}`}
              </address>
              {order.deliveryInstructions && (
                <p className="mt-4 text-sm text-text-muted">
                  <strong>{language === 'ta' ? 'வழிகாட்டிகள்: ' : 'Instructions: '}</strong>
                  {order.deliveryInstructions}
                </p>
              )}
          </div>

          <div className="card p-6 lg:p-8 mb-6">
            <h3 className="heading-3 text-primary mb-4">{t.items} ({order.items.length})</h3>
            <div className="space-y-4">
              {order.items.map((item, index) => (
                <div key={index} className="flex flex-col md:flex-row md:items-center gap-4 p-4 bg-gray-50 rounded-xl">
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                    <Image
                      src={item.image || '/placeholder.svg'}
                      alt={item.productName[lang]}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-text-main">{item.productName[lang]}</h4>
                    <p className="text-sm text-text-muted">{item.variantSize}</p>
                    <p className="text-sm text-text-muted mt-1">Qty: {item.quantity}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">{formatCurrency(item.totalPrice.amount, 'INR', lang)}</p>
                    <p className="text-sm text-text-muted">{item.variantSize}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6 lg:p-8 mb-6 bg-gray-50">
            <h3 className="heading-3 text-primary mb-4">{language === 'ta' ? 'விலை விளக்கம்' : 'Price Breakdown'}</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">{t.subtotal} ({order.items.length} items)</span>
                <span className="font-semibold">{formatCurrency(order.subtotal.amount, 'INR', lang)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-muted">{t.deliveryCharge}</span>
                <span className="font-semibold text-emerald-600">
                  {order.deliveryCharge.amount === 0 ? 'Free' : formatCurrency(order.deliveryCharge.amount, 'INR', lang)}
                </span>
              </div>
              <div className="flex justify-between text-lg font-bold pt-2 border-t border-border-color">
                <span>{t.total}</span>
                <span className="text-primary">{formatCurrency(order.total.amount, 'INR', lang)}</span>
              </div>
            </div>
          </div>

          <div className="card p-6 lg:p-8 mb-6">
            <h3 className="heading-3 text-primary mb-6">{t.timeline}</h3>
            <div className="relative">
              <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200" />
              <div className="space-y-6 ml-4">
                {STATUS_TIMELINE.map((step, index) => {
                  const isCompleted = STATUS_TIMELINE.findIndex(s => s.status === order.status) >= index;
                  const isCurrent = STATUS_TIMELINE.findIndex(s => s.status === order.status) === index;
                  const stepData = order.timeline?.find(t => t.status === step.status);

                  return (
                    <div key={step.status} className="relative flex items-start gap-4">
                      <div className={cn(
                        'w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 z-10 transition-colors',
                        isCompleted ? 'bg-primary text-white' : isCurrent ? 'bg-primary text-white animate-pulse' : 'bg-gray-200 text-gray-400'
                      )}>
                        {isCompleted ? (
                          <CheckCircle className="w-5 h-5" />
                        ) : (
                          step.icon
                        )}
                      </div>
                      <div className="ml-2 pt-1 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className={cn('font-semibold', isCompleted || isCurrent ? 'text-primary' : 'text-text-main')}>
                            {step.label[lang]}
                          </h4>
                          {isCurrent && (
                            <Badge variant="primary" size="sm">{language === 'ta' ? 'தற்போது' : 'Current'}</Badge>
                          )}
                        </div>
                        {stepData && (
                          <p className="text-sm text-text-muted mt-1">
                            {formatDateTime(stepData.timestamp, lang)}
                            {stepData.note && ` - ${stepData.note}`}
                          </p>
                        )}
                        {!stepData && index < STATUS_TIMELINE.findIndex(s => s.status === order.status) && (
                          <p className="text-sm text-text-muted mt-1">
                            {language === 'ta' ? 'முடிந்தது' : 'Completed'}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {isCancellable && (
            <div className="mt-6 text-center">
              <Button variant="outline" onClick={handleCancel} className="w-full sm:w-auto border-red-300 text-red-700 hover:bg-red-50">
                <RotateCcw className="w-5 h-5 mr-1" />
                {t.cancelOrder}
              </Button>
            </div>
          )}

          {/* Customer Order Modification Requests (FR-CHANGE-002..005) */}
          <div className="card p-6 mt-6">
            <h3 className="text-lg font-bold text-primary mb-3">
              {language === 'ta' ? 'ஆர்டர் மாற்றக் கோரிக்கைகள்' : 'Order Modification Requests'}
            </h3>
            {modRequests.length > 0 && (
              <div className="space-y-3 mb-4">
                {modRequests.map((r, idx) => (
                  <div key={r._id || idx} className="p-3 rounded-lg border border-border-color bg-gray-50 text-sm">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <Badge variant={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'warning'}>
                        {r.status}
                      </Badge>
                      <span className="text-xs text-text-muted">{formatDateTime(r.requestedAt)}</span>
                    </div>
                    <p className="text-text-main">{r.message}</p>
                    {r.resolutionNote && (
                      <p className="text-xs text-text-muted mt-1">{language === 'ta' ? 'குறிப்பு:' : 'Note:'} {r.resolutionNote}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
            {canRequestMod && (
              <form onSubmit={handleRequestModification} className="space-y-3">
                <textarea
                  value={modMessage}
                  onChange={(e) => setModMessage(e.target.value)}
                  rows={2}
                  placeholder={language === 'ta' ? 'அளவு அல்லது பேக்கிங் மாற்றம் கேட்கவும்...' : 'Request a quantity or packaging change...'}
                  className="w-full rounded-lg border border-border-color px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {modFeedback && <p className="text-sm text-primary">{modFeedback}</p>}
                <Button type="submit" variant="outline" size="sm" loading={modSubmitting} disabled={modMessage.trim().length < 3}>
                  {language === 'ta' ? 'கோரிக்கை அனுப்பு' : 'Submit Modification Request'}
                </Button>
              </form>
            )}
          </div>

          <div className="mt-6 text-center">
            <Link to="/orders" className="btn btn-outline">
              <ArrowLeft className="w-4 h-4 mr-1" />
              {t.backToOrders}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function OrderDetailSkeleton() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
      <div className="card p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-8 bg-gray-200 rounded w-1/4" />
          <div className="h-8 bg-gray-200 rounded w-1/5" />
        </div>
      </div>
      <div className="card p-6">
        <div className="h-6 bg-gray-200 rounded w-1/4 mb-4" />
        <div className="space-y-4">
          <div className="flex gap-4">
            <div className="w-16 h-16 rounded bg-gray-200" />
            <div className="flex-1 space-y-2">
              <div className="h-6 bg-gray-200 rounded w-1/3" />
              <div className="h-4 bg-gray-200 rounded w-1/4" />
            </div>
          </div>
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-4 p-4 bg-gray-100 rounded-xl">
              <div className="w-16 h-16 rounded bg-gray-200" />
              <div className="flex-1 space-y-2">
                <div className="h-5 bg-gray-200 rounded w-1/2" />
                <div className="h-4 bg-gray-200 rounded w-1/3" />
              </div>
              <div className="h-8 bg-gray-200 rounded w-20" />
            </div>
          ))}
        </div>
      </div>
      <div className="card p-6 bg-gray-50">
        <div className="space-y-3">
          <div className="flex justify-between">
            <div className="h-4 bg-gray-200 rounded w-1/3" />
            <div className="h-4 bg-gray-200 rounded w-1/4" />
          </div>
          <div className="flex justify-between">
            <div className="h-4 bg-gray-200 rounded w-1/3" />
            <div className="h-4 bg-gray-200 rounded w-1/4" />
          </div>
          <div className="flex justify-between pt-2 border-t">
            <div className="h-5 bg-gray-200 rounded w-1/3" />
            <div className="h-5 bg-gray-200 rounded w-1/4" />
          </div>
        </div>
      </div>
      <div className="card p-6">
        <div className="h-6 bg-gray-200 rounded w-1/4 mb-4" />
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex gap-4">
              <div className="w-10 h-10 rounded bg-gray-200" />
              <div className="flex-1 space-y-1">
                <div className="h-5 bg-gray-200 rounded w-1/2" />
                <div className="h-4 bg-gray-200 rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
