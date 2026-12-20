import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Clock, Truck, CheckCircle, AlertCircle, RotateCcw, Filter, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Image } from '../components/ui/Image';
import { orderService } from '../../services/orderService';
import { useAuthStore } from '../../store/authStore.tsx';
import { useLanguageStore } from '../../store/languageStore';
import { formatCurrency, formatDate, getOrderStatusLabel, getOrderStatusColor } from '../../lib/utils';
import { cn } from '../../lib/utils';
import type { Order, OrderStatus, Language } from '@maharaja-brands/shared';

const STATUS_FILTERS: { value: OrderStatus | 'all'; label: { ta: string; en: string } }[] = [
  { value: 'all', label: { ta: 'அனைத்து', en: 'All' } },
  { value: 'pending', label: { ta: 'தேவைப்படுத்தப்பட்டது', en: 'Pending' } },
  { value: 'payment_pending', label: { ta: 'கட்டணம் 대기中', en: 'Payment Pending' } },
  { value: 'confirmed', label: { ta: 'உறுதி செய்யப்பட்டது', en: 'Confirmed' } },
  { value: 'preparing', label: { ta: 'தயாராகுகிறது', en: 'Preparing' } },
  { value: 'ready_for_dispatch', label: { ta: 'அனுப்பத்திற்கு தயார்', en: 'Ready for Dispatch' } },
  { value: 'dispatched', label: { ta: 'அனுப்பப்பட்டது', en: 'Dispatched' } },
  { value: 'out_for_delivery', label: { ta: 'விநியோகத்தில்', en: 'Out for Delivery' } },
  { value: 'delivered', label: { ta: 'வசதி செய்யப்பட்டது', en: 'Delivered' } },
  { value: 'cancelled', label: { ta: 'ரத்து செய்யப்பட்டது', en: 'Cancelled' } },
];

export function Orders() {
  const { language } = useLanguageStore();
  const lang = language as Language;
  const { isAuthenticated } = useAuthStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [activeFilters, setActiveFilters] = useState<OrderStatus[]>([]);

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const response = await orderService.getMyOrders(page, 10);
        setOrders(response);
      } catch (error) {
        console.error('Failed to fetch orders:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [page]);

  const getStatusLabel = (status: string) => {
    return getOrderStatusLabel(status, lang);
  };

  const getStatusColor = (status: string) => {
    return getOrderStatusColor(status);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container py-8 lg:py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Link to="/" className="flex items-center gap-2 text-text-muted hover:text-primary transition-colors mb-2">
              <ArrowLeft className="w-5 h-5" />
              <span className="text-sm font-medium">{language === 'ta' ? 'முகப்பு' : 'Home'}</span>
            </Link>
            <h1 className="heading-2 text-primary">
              {language === 'ta' ? 'எனது ஆர்டர்கள்' : 'My Orders'}
            </h1>
          </div>
        </div>

        <div className="card p-4 mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm font-medium text-text-main">{language === 'ta' ? 'நிலை:' : 'Status:'}</label>
              <div className="flex flex-wrap gap-2">
                {STATUS_FILTERS.map((filter) => (
                  <button
                    key={filter.value}
                    onClick={() => {
                      if (filter.value === 'all') {
                        setActiveFilters([]);
                      } else if (activeFilters.includes(filter.value)) {
                        setActiveFilters(activeFilters.filter(f => f !== filter.value));
                      } else {
                        setActiveFilters([...activeFilters, filter.value]);
                      }
                    }}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-sm font-medium transition-colors',
                      activeFilters.length === 0 && filter.value === 'all'
                        ? 'bg-primary text-white'
                        : activeFilters.includes(filter.value)
                        ? 'bg-primary text-white'
                        : 'bg-white border border-border-color hover:border-primary/50'
                    )}
                  >
                    {filter.label[lang]}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {activeFilters.length > 0 && (
                <Button variant="outline" size="sm" onClick={() => setActiveFilters([])}>
                  <X className="w-4 h-4 mr-1" />
                  {language === 'ta' ? 'அனைத்தையும் தூக்கு' : 'Clear All'}
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <OrderCardSkeleton key={i} />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="card p-12 text-center">
              <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.707l-3 3a1 1 0 01-.707.707v.586c0 .553.448 1 1 1h12a1 1 0 001-1v-4.586a1 1 0 00-.293-.707l-3-3a1 1 0 01-.707-.707l-2.414-2.414A1 1 0 0116.414 7H16z" />
              </svg>
              <h3 className="text-xl font-bold text-text-main mb-2">
                {language === 'ta' ? 'ஆர்டர்கள் எதுவும் இல்லை' : 'No orders yet'}
              </h3>
              <p className="text-text-muted mb-6">
                {language === 'ta'
                  ? 'நீங்கள் மேலும் ஆர்டர் வைக்கவில்லை. இப்போது விறுவல் தொடங்கவும்!'
                  : "You haven't placed any orders yet. Start shopping now!"}
              </p>
              <Link to="/products">
                <Button size="lg">
                  <span>🛍️ </span>
                  {language === 'ta' ? 'விறுவல் தொடங்கவும்' : 'Start Shopping'}
                </Button>
              </Link>
            </div>
          ) : (
            <div>
              <div className="space-y-4">
                {orders.map((order) => (
                  <OrderCard key={order.id} order={order} language={language} />
                ))}
              </div>

              <nav className="flex items-center justify-center gap-2 mt-8" aria-label="Pagination">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  aria-label={language === 'ta' ? 'முந்தைய பக்கம்' : 'Previous page'}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (page <= 3) pageNum = i + 1;
                  else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = page - 2 + i;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      className={cn(
                        'w-10 h-10 rounded-xl font-semibold transition-colors',
                        page === pageNum
                          ? 'bg-primary text-white'
                          : 'text-text-main hover:bg-primary/10'
                      )}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  aria-label={language === 'ta' ? 'அடுத்த பக்கம்' : 'Next page'}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </nav>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function OrderCard({ order, language }: { order: any; language: 'ta' | 'en' }) {
  const lang = language as 'ta' | 'en';
  const statusColor = getOrderStatusColor(order.status);
  const statusLabel = getOrderStatusLabel(order.status, lang);

  return (
    <Link to={`/orders/${order.id}`} className="card-hover">
      <div className="p-4 lg:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
              <Truck className="w-8 h-8 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-bold text-text-main text-lg">#{order.id}</span>
                <span className={cn('px-3 py-1 rounded-full text-sm font-semibold', getOrderStatusColor(order.status))}>
                  {getOrderStatusLabel(order.status, lang)}
                </span>
              </div>
              <p className="text-text-muted text-sm mt-1">
                {order.items.length} {language === 'ta' ? 'பொருட்கள்' : 'items'} • {formatDate(order.createdAt, language)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xl font-extrabold text-primary">{formatCurrency(order.total.amount, 'INR', language)}</p>
              <p className="text-sm text-text-muted">{order.paymentMethod === 'upi' ? 'UPI' : 'COD'}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-text-muted" />
          </div>
        </div>
      </div>
    </Link>
  );
}

function OrderCardSkeleton() {
  return (
    <div className="card p-4 lg:p-6 animate-pulse">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-xl bg-gray-200 flex-shrink-0" />
          <div>
            <div className="h-6 bg-gray-200 rounded w-1/3 mb-2" />
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-1" />
            <div className="h-4 bg-gray-200 rounded w-1/3" />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="h-8 bg-gray-200 rounded w-24 mb-1" />
            <div className="h-4 bg-gray-200 rounded w-16" />
          </div>
        </div>
      </div>
    </div>
  );
}