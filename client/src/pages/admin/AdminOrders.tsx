import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { useAdminAuthStore } from '../../store/adminAuthStore';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import type { OrderStatus } from '@maharaja-brands/shared';

interface OrderLine {
  productId: string;
  variantId: string;
  productName: { ta: string; en: string };
  variantSize: string;
  quantity: number;
  totalPrice: { amount: number };
  stockQuantityToConsume?: number;
  packagingBreakdown?: Array<{ size: string; packetCount: number }>;
}

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  source?: 'WEBSITE' | 'WHATSAPP' | 'PHONE_CALL' | 'WALK_IN';
  userName: string;
  userPhone: string;
  deliveryType: 'delivery' | 'pickup';
  status: OrderStatus;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: { amount: number };
  deliveryCharge: { amount: number };
  discount: { amount: number };
  total: { amount: number };
  items: OrderLine[];
  notes?: Array<{ _id?: string; authorName: string; text: string; createdAt: string }>;
  paymentRecords?: Array<{ _id?: string; method: string; amount: { amount: number }; reference?: string; recordedByName: string; recordedAt: string }>;
  timeline?: Array<{ _id?: string; status: string; actorName?: string; note?: string; timestamp: string }>;
  modificationRequests?: Array<{ _id: string; message: string; status: string }>;
  verification?: { paymentVerified?: boolean };
  createdAt: string;
}

interface ProductOption {
  id: string;
  name: { ta: string; en: string };
  variants: Array<{ _id: string; id?: string; size: string; price: { regular: { amount: number }; sale?: { amount: number } } }>;
}

interface CustomerOption {
  id?: string;
  _id?: string;
  name: string;
  phone: string;
  isVerified?: boolean;
}

const ORDER_STATUSES: OrderStatus[] = [
  'pending', 'payment_pending', 'payment_verified', 'customer_contacted',
  'address_verified', 'confirmed', 'preparing', 'ready_for_dispatch',
  'dispatched', 'out_for_delivery', 'delivered', 'completed', 'cancelled',
];

export function AdminOrders() {
  const { hasPermission } = useAdminAuthStore();
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [sourceFilter, setSourceFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Staff-created order form state
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    source: 'WHATSAPP' as 'WHATSAPP' | 'PHONE_CALL' | 'WALK_IN',
    customerSearch: '',
    customerId: '',
    customerPhone: '',
    customerName: '',
    deliveryType: 'pickup' as 'delivery' | 'pickup',
    paymentMethod: 'cod' as 'cod' | 'upi',
    productId: '',
    variantId: '',
    quantity: 1,
    deliveryCharge: 0,
    discount: 0,
    note: '',
    usePackaging: false,
    requestedTotalValue: 1,
    requestedUnit: 'kg' as 'g' | 'kg' | 'ml' | 'l' | 'pcs',
    packetSize: '500g',
    packetCount: 2,
  });
  const [customerResults, setCustomerResults] = useState<CustomerOption[]>([]);

  // Per-order inline action state
  const [noteText, setNoteText] = useState<Record<string, string>>({});
  const [chargeDraft, setChargeDraft] = useState<Record<string, { deliveryCharge: string; discount: string }>>({});
  const [payDraft, setPayDraft] = useState<Record<string, { method: string; amount: string; reference: string }>>({});
  const [statusDraft, setStatusDraft] = useState<Record<string, string>>({});
  const [editItemDraft, setEditItemDraft] = useState<Record<string, { productId: string; variantId: string; quantity: number }>>({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.getOrders({ source: sourceFilter || undefined, search: search || undefined, limit: 50 });
      setOrders(res.data || []);
    } catch {
      setFeedback({ type: 'err', text: 'Failed to load orders.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [sourceFilter]);

  useEffect(() => {
    adminService.getProducts(1, 100)
      .then(res => {
        const list: ProductOption[] = res.data || [];
        setProducts(list);
        if (list.length > 0 && list[0].variants.length > 0) {
          const firstVar = list[0].variants[0];
          setCreateForm(p => ({ ...p, productId: list[0].id, variantId: firstVar.id || firstVar._id }));
        }
      })
      .catch(() => {});
  }, []);

  const searchCustomers = async () => {
    try {
      const res = await adminService.getCustomers(createForm.customerSearch.trim());
      setCustomerResults(res.data || []);
    } catch {
      setFeedback({ type: 'err', text: 'Customer search failed.' });
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.productId || !createForm.variantId) return;
    if (!createForm.customerId && !createForm.customerPhone.trim()) {
      setFeedback({ type: 'err', text: 'Select an existing customer or enter a phone number.' });
      return;
    }

    setBusyId('create');
    try {
      const itemPayload: Record<string, unknown> = {
        productId: createForm.productId,
        variantId: createForm.variantId,
        quantity: Number(createForm.quantity) || 1,
      };
      if (createForm.usePackaging) {
        itemPayload.packaging = {
          requestedTotalValue: Number(createForm.requestedTotalValue),
          requestedUnit: createForm.requestedUnit,
          breakdown: [{ size: createForm.packetSize, packetCount: Number(createForm.packetCount) }],
        };
      }

      await adminService.createOrder({
        source: createForm.source,
        ...(createForm.customerId ? { customerId: createForm.customerId } : { customerPhone: createForm.customerPhone.trim(), customerName: createForm.customerName.trim() || undefined }),
        deliveryType: createForm.deliveryType,
        paymentMethod: createForm.paymentMethod,
        deliveryCharge: Number(createForm.deliveryCharge) || 0,
        discount: Number(createForm.discount) || 0,
        note: createForm.note.trim() || undefined,
        items: [itemPayload],
      });
      setFeedback({ type: 'ok', text: `Order created (${createForm.source}).` });
      setShowCreate(false);
      await load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
      setFeedback({ type: 'err', text: msg || 'Failed to create order.' });
    } finally {
      setBusyId(null);
    }
  };

  const runAction = async (id: string, fn: () => Promise<unknown>, okMsg: string) => {
    setBusyId(id);
    try {
      await fn();
      setFeedback({ type: 'ok', text: okMsg });
      await load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
      setFeedback({ type: 'err', text: msg || 'Operation failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const selectedProduct = products.find(p => p.id === createForm.productId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-primary">Orders</h1>
        <div className="flex flex-wrap gap-2">
          {hasPermission('orders:write') && (
            <Button size="sm" onClick={() => setShowCreate(v => !v)}>
              {showCreate ? 'Close Create Form' : '+ Create Staff Order'}
            </Button>
          )}
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="rounded-lg border border-border-color px-3 py-2 text-sm bg-white"
          >
            <option value="">All Sources</option>
            <option value="WEBSITE">Website</option>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="PHONE_CALL">Phone Call</option>
            <option value="WALK_IN">Walk-In</option>
          </select>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order # or phone"
            className="rounded-lg border border-border-color px-3 py-2 text-sm bg-white"
          />
          <Button size="sm" variant="outline" onClick={load}>Search</Button>
        </div>
      </div>

      {feedback && (
        <div className={`p-3 rounded-lg text-sm ${feedback.type === 'ok' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {feedback.text}
        </div>
      )}

      {showCreate && hasPermission('orders:write') && (
        <form onSubmit={handleCreateOrder} className="card p-5 space-y-4 border-2 border-primary/20">
          <h2 className="font-bold text-primary">Create WhatsApp / Phone / Walk-In Order</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Order Source</label>
              <select
                value={createForm.source}
                onChange={e => setCreateForm(p => ({ ...p, source: e.target.value as 'WHATSAPP' | 'PHONE_CALL' | 'WALK_IN' }))}
                className="w-full rounded-lg border border-border-color px-3 py-2 text-sm bg-white"
              >
                <option value="WHATSAPP">WHATSAPP</option>
                <option value="PHONE_CALL">PHONE_CALL</option>
                <option value="WALK_IN">WALK_IN</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Fulfillment</label>
              <select
                value={createForm.deliveryType}
                onChange={e => setCreateForm(p => ({ ...p, deliveryType: e.target.value as 'delivery' | 'pickup' }))}
                className="w-full rounded-lg border border-border-color px-3 py-2 text-sm bg-white"
              >
                <option value="pickup">Pickup</option>
                <option value="delivery">Delivery</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Payment Method</label>
              <select
                value={createForm.paymentMethod}
                onChange={e => setCreateForm(p => ({ ...p, paymentMethod: e.target.value as 'cod' | 'upi' }))}
                className="w-full rounded-lg border border-border-color px-3 py-2 text-sm bg-white"
              >
                <option value="cod">COD / Cash</option>
                <option value="upi">UPI</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <Input
              label="Search Existing Customer (Phone/Name)"
              value={createForm.customerSearch}
              onChange={e => setCreateForm(p => ({ ...p, customerSearch: e.target.value }))}
            />
            <Button type="button" variant="outline" size="sm" onClick={searchCustomers}>Find Customer</Button>
            {createForm.customerId && (
              <div className="text-xs text-emerald-700">
                Selected ID: {createForm.customerId}{' '}
                <button type="button" className="underline ml-1" onClick={() => setCreateForm(p => ({ ...p, customerId: '' }))}>Clear</button>
              </div>
            )}
          </div>

          {customerResults.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {customerResults.map(c => {
                const cid = c.id || c._id || '';
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setCreateForm(p => ({ ...p, customerId: cid, customerPhone: c.phone, customerName: c.name }))}
                    className={`px-3 py-1.5 rounded-lg text-xs border ${createForm.customerId === cid ? 'border-primary bg-primary/10 font-semibold' : 'border-border-color'}`}
                  >
                    {c.name} ({c.phone})
                  </button>
                );
              })}
            </div>
          )}

          {!createForm.customerId && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input label="New Customer Phone" value={createForm.customerPhone} onChange={e => setCreateForm(p => ({ ...p, customerPhone: e.target.value }))} />
              <Input label="New Customer Name" value={createForm.customerName} onChange={e => setCreateForm(p => ({ ...p, customerName: e.target.value }))} />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Product</label>
              <select
                value={createForm.productId}
                onChange={e => {
                  const prod = products.find(pr => pr.id === e.target.value);
                  const vId = prod?.variants[0]?.id || prod?.variants[0]?._id || '';
                  setCreateForm(p => ({ ...p, productId: e.target.value, variantId: vId }));
                }}
                className="w-full rounded-lg border border-border-color px-3 py-2 text-sm bg-white"
              >
                {products.map(p => <option key={p.id} value={p.id}>{p.name.en}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Variant</label>
              <select
                value={createForm.variantId}
                onChange={e => setCreateForm(p => ({ ...p, variantId: e.target.value }))}
                className="w-full rounded-lg border border-border-color px-3 py-2 text-sm bg-white"
              >
                {(selectedProduct?.variants || []).map(v => {
                  const vid = v.id || v._id;
                  return <option key={vid} value={vid}>{v.size} (₹{v.price.sale?.amount ?? v.price.regular.amount})</option>;
                })}
              </select>
            </div>
            <Input
              label="Quantity"
              type="number"
              min={1}
              value={createForm.quantity}
              onChange={e => setCreateForm(p => ({ ...p, quantity: Number(e.target.value) }))}
            />
            <Input
              label="Delivery Charge (₹)"
              type="number"
              min={0}
              value={createForm.deliveryCharge}
              onChange={e => setCreateForm(p => ({ ...p, deliveryCharge: Number(e.target.value) }))}
            />
          </div>

          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={createForm.usePackaging} onChange={e => setCreateForm(p => ({ ...p, usePackaging: e.target.checked }))} />
            Specify wholesale packaging breakdown
          </label>
          {createForm.usePackaging && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <Input label="Total Value" type="number" step="0.1" value={createForm.requestedTotalValue} onChange={e => setCreateForm(p => ({ ...p, requestedTotalValue: Number(e.target.value) }))} />
              <Input label="Unit (g/kg)" value={createForm.requestedUnit} onChange={e => setCreateForm(p => ({ ...p, requestedUnit: e.target.value as 'g' | 'kg' }))} />
              <Input label="Packet Size" value={createForm.packetSize} onChange={e => setCreateForm(p => ({ ...p, packetSize: e.target.value }))} />
              <Input label="Packet Count" type="number" min={1} value={createForm.packetCount} onChange={e => setCreateForm(p => ({ ...p, packetCount: Number(e.target.value) }))} />
            </div>
          )}

          <div className="flex gap-2">
            <Button type="submit" loading={busyId === 'create'}>Create Order</Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-text-muted">Loading orders...</p>
      ) : orders.length === 0 ? (
        <p className="text-sm text-text-muted">No orders found.</p>
      ) : (
        <div className="space-y-3">
          {orders.map(order => {
            const isExpanded = expandedId === order.id;
            const isLocked = Boolean(order.verification?.paymentVerified) || ['preparing', 'ready_for_dispatch', 'dispatched', 'out_for_delivery', 'delivered', 'completed', 'cancelled', 'refunded'].includes(order.status);
            const chDraft = chargeDraft[order.id] || {
              deliveryCharge: String(order.deliveryCharge?.amount ?? 0),
              discount: String(order.discount?.amount ?? 0),
            };
            const pDraft = payDraft[order.id] || { method: 'cash', amount: String(order.total.amount), reference: '' };
            const sDraft = statusDraft[order.id] || order.status;
            const itemDraft = editItemDraft[order.id] || {
              productId: order.items[0]?.productId || products[0]?.id || '',
              variantId: order.items[0]?.variantId || products[0]?.variants[0]?._id || '',
              quantity: order.items[0]?.quantity || 1,
            };

            return (
              <div key={order.id} className="card p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-primary">{order.orderNumber}</span>
                    <span className="ml-2 text-xs text-text-muted">{order.source || 'WEBSITE'}</span>
                    <p className="text-sm text-text-muted">{order.userName} ({order.userPhone}) • {order.deliveryType} • {formatDateTime(order.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={order.status === 'cancelled' ? 'danger' : 'primary'}>{order.status}</Badge>
                    <Badge variant={order.paymentStatus === 'completed' ? 'success' : 'warning'}>{order.paymentStatus}</Badge>
                    <span className="font-bold">{formatCurrency(order.total.amount)}</span>
                    <Button size="sm" variant="outline" onClick={() => setExpandedId(isExpanded ? null : order.id)}>
                      {isExpanded ? 'Hide Details' : 'Manage'}
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {hasPermission('orders:contact-customer') && (
                    <Button size="sm" variant="outline" disabled={busyId === order.id} onClick={() => runAction(order.id, () => adminService.verifyOrderAction(order.id, 'contact-customer'), 'Customer marked contacted.')}>Mark Contacted</Button>
                  )}
                  {hasPermission('orders:verify-address') && order.deliveryType === 'delivery' && (
                    <Button size="sm" variant="outline" disabled={busyId === order.id} onClick={() => runAction(order.id, () => adminService.verifyOrderAction(order.id, 'verify-address'), 'Address verified.')}>Verify Address</Button>
                  )}
                  {hasPermission('orders:verify-payment') && order.paymentStatus !== 'completed' && (
                    <Button size="sm" variant="outline" disabled={busyId === order.id} onClick={() => runAction(order.id, () => adminService.verifyOrderAction(order.id, 'verify-payment'), 'Payment verified.')}>Verify Payment</Button>
                  )}
                  {hasPermission('orders:confirm') && order.status !== 'confirmed' && order.status !== 'cancelled' && (
                    <Button size="sm" disabled={busyId === order.id} onClick={() => runAction(order.id, () => adminService.verifyOrderAction(order.id, 'confirm'), 'Order confirmed.')}>Confirm</Button>
                  )}
                </div>

                {(order.modificationRequests || []).filter(r => r.status === 'pending').map(r => (
                  <div key={r._id} className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm flex flex-wrap items-center justify-between gap-2">
                    <span><strong>Modification Request:</strong> {r.message}</span>
                    {hasPermission('orders:write') && (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => runAction(order.id, () => adminService.resolveModificationRequest(order.id, r._id, 'approved'), 'Modification approved.')}>Approve</Button>
                        <Button size="sm" variant="outline" onClick={() => runAction(order.id, () => adminService.resolveModificationRequest(order.id, r._id, 'rejected'), 'Modification rejected.')}>Reject</Button>
                      </div>
                    )}
                  </div>
                ))}

                {isExpanded && (
                  <div className="pt-3 border-t border-border-color space-y-4 text-sm">
                    {/* Items + Edit Items */}
                    <div>
                      <h3 className="font-semibold text-primary mb-1">Items</h3>
                      <ul className="space-y-1 text-xs text-text-muted">
                        {order.items.map((it, idx) => (
                          <li key={idx}>
                            {it.productName?.en} ({it.variantSize}) × {it.quantity} — {formatCurrency(it.totalPrice.amount)}
                            {it.stockQuantityToConsume ? ` [consumes ${it.stockQuantityToConsume}]` : ''}
                          </li>
                        ))}
                      </ul>
                      {hasPermission('orders:write') && !isLocked && (
                        <div className="mt-2 flex flex-wrap gap-2 items-center">
                          <input
                            type="number"
                            min={1}
                            value={itemDraft.quantity}
                            onChange={e => setEditItemDraft(d => ({ ...d, [order.id]: { ...itemDraft, quantity: Number(e.target.value) } }))}
                            className="w-20 rounded border border-border-color px-2 py-1 text-xs"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => runAction(order.id, () => adminService.editOrderItems(order.id, { items: [itemDraft], note: 'Quantity adjusted by staff' }), 'Order items updated.')}
                          >
                            Update Qty
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Status Update & Charges */}
                    {hasPermission('orders:write') && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="flex items-center gap-2">
                          <select
                            value={sDraft}
                            onChange={e => setStatusDraft(d => ({ ...d, [order.id]: e.target.value }))}
                            className="rounded border border-border-color px-2 py-1.5 text-xs bg-white"
                          >
                            {ORDER_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                          </select>
                          <Button size="sm" variant="outline" onClick={() => runAction(order.id, () => adminService.updateOrderStatus(order.id, sDraft), `Status updated to ${sDraft}.`)}>
                            Set Status
                          </Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            placeholder="Delivery ₹"
                            value={chDraft.deliveryCharge}
                            onChange={e => setChargeDraft(d => ({ ...d, [order.id]: { ...chDraft, deliveryCharge: e.target.value } }))}
                            className="w-24 rounded border border-border-color px-2 py-1.5 text-xs"
                          />
                          <input
                            type="number"
                            min={0}
                            placeholder="Discount ₹"
                            value={chDraft.discount}
                            onChange={e => setChargeDraft(d => ({ ...d, [order.id]: { ...chDraft, discount: e.target.value } }))}
                            className="w-24 rounded border border-border-color px-2 py-1.5 text-xs"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => runAction(order.id, () => adminService.updateCharges(order.id, { deliveryCharge: Number(chDraft.deliveryCharge), discount: Number(chDraft.discount) }), 'Charges updated.')}
                          >
                            Save Charges
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Offline Payment Recording (orders:verify-payment only) */}
                    {hasPermission('orders:verify-payment') && order.paymentStatus !== 'completed' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={pDraft.method}
                          onChange={e => setPayDraft(d => ({ ...d, [order.id]: { ...pDraft, method: e.target.value } }))}
                          className="rounded border border-border-color px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="cash">Cash</option>
                          <option value="upi">UPI</option>
                          <option value="bank_transfer">Bank Transfer</option>
                        </select>
                        <input
                          type="number"
                          min={1}
                          value={pDraft.amount}
                          onChange={e => setPayDraft(d => ({ ...d, [order.id]: { ...pDraft, amount: e.target.value } }))}
                          className="w-24 rounded border border-border-color px-2 py-1.5 text-xs"
                        />
                        <input
                          placeholder="Receipt / Ref #"
                          value={pDraft.reference}
                          onChange={e => setPayDraft(d => ({ ...d, [order.id]: { ...pDraft, reference: e.target.value } }))}
                          className="w-36 rounded border border-border-color px-2 py-1.5 text-xs"
                        />
                        <Button
                          size="sm"
                          onClick={() => runAction(order.id, () => adminService.recordPayment(order.id, { method: pDraft.method, amount: Number(pDraft.amount), reference: pDraft.reference || undefined }), 'Payment recorded.')}
                        >
                          Record Payment
                        </Button>
                      </div>
                    )}

                    {/* Operational Notes */}
                    <div>
                      <h3 className="font-semibold text-primary mb-1">Operational Notes</h3>
                      {(order.notes || []).map((n, i) => (
                        <p key={n._id || i} className="text-xs text-text-muted">• {n.authorName}: {n.text} ({formatDateTime(n.createdAt)})</p>
                      ))}
                      {hasPermission('orders:write') && (
                        <div className="flex gap-2 mt-2">
                          <input
                            value={noteText[order.id] || ''}
                            onChange={e => setNoteText(n => ({ ...n, [order.id]: e.target.value }))}
                            placeholder="Add operational remark..."
                            className="flex-1 rounded border border-border-color px-2 py-1 text-xs"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const txt = (noteText[order.id] || '').trim();
                              if (!txt) return;
                              runAction(order.id, async () => {
                                await adminService.addOrderNote(order.id, txt);
                                setNoteText(n => ({ ...n, [order.id]: '' }));
                              }, 'Note added.');
                            }}
                          >
                            Add Note
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Payment Records & Timeline */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-text-muted">
                      <div>
                        <strong className="text-text-main">Payment Records:</strong>
                        {(order.paymentRecords || []).length === 0 ? (
                          <p>None recorded</p>
                        ) : (
                          (order.paymentRecords || []).map((pr, idx) => (
                            <p key={pr._id || idx}>• {pr.method} {formatCurrency(pr.amount.amount)} {pr.reference ? `(${pr.reference})` : ''} by {pr.recordedByName}</p>
                          ))
                        )}
                      </div>
                      <div>
                        <strong className="text-text-main">Status History:</strong>
                        {(order.timeline || []).slice(-4).map((ev, idx) => (
                          <p key={ev._id || idx}>• {ev.status} {ev.note ? `— ${ev.note}` : ''} ({formatDateTime(ev.timestamp)})</p>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
