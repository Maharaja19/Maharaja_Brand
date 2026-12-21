import adminApi from './adminApi';

export const adminService = {
  // Dashboard & Orders
  async getOrderStats() {
    const res = await adminApi.get('/orders/admin/stats');
    return res.data.data;
  },
  async getOrders(params: Record<string, string | number | undefined> = {}) {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') q.append(k, String(v));
    });
    const res = await adminApi.get(`/orders/admin?${q.toString()}`);
    return res.data;
  },
  async createOrder(payload: Record<string, unknown>) {
    const res = await adminApi.post('/orders/admin', payload);
    return res.data.data;
  },
  async updateOrderStatus(id: string, status: string, note?: string) {
    const res = await adminApi.patch(`/orders/admin/${id}/status`, { status, note });
    return res.data.data;
  },
  async verifyOrderAction(id: string, action: 'verify-payment' | 'contact-customer' | 'verify-address' | 'confirm') {
    const res = await adminApi.post(`/orders/admin/${id}/verify`, { action });
    return res.data.data;
  },
  async recordPayment(id: string, payload: { method: string; amount: number; reference?: string; note?: string }) {
    const res = await adminApi.post(`/orders/admin/${id}/payment`, payload);
    return res.data.data;
  },
  async updateCharges(id: string, payload: { deliveryCharge?: number; discount?: number; note?: string }) {
    const res = await adminApi.patch(`/orders/admin/${id}/charges`, payload);
    return res.data.data;
  },
  async editOrderItems(id: string, payload: { items: Array<{ productId: string; variantId: string; quantity: number }>; note?: string }) {
    const res = await adminApi.patch(`/orders/admin/${id}/items`, payload);
    return res.data.data;
  },
  async addOrderNote(id: string, text: string) {
    const res = await adminApi.post(`/orders/admin/${id}/notes`, { text });
    return res.data.data;
  },
  async resolveModificationRequest(id: string, requestId: string, decision: 'approved' | 'rejected', resolutionNote?: string) {
    const res = await adminApi.patch(`/orders/admin/${id}/modification-requests/${requestId}`, { decision, resolutionNote });
    return res.data.data;
  },
  async cancelOrder(id: string, reason: string) {
    const res = await adminApi.delete(`/orders/admin/${id}`, { data: { reason } });
    return res.data;
  },

  // Products
  async getProducts(page = 1, limit = 50) {
    const res = await adminApi.get(`/products?page=${page}&limit=${limit}`);
    return res.data;
  },
  async updateProduct(id: string, payload: Record<string, unknown>) {
    const res = await adminApi.put(`/products/${id}`, payload);
    return res.data.data;
  },
  async getImageUploadStatus() {
    const res = await adminApi.get('/products/images/status');
    return res.data.data as { provider: string; configured: boolean };
  },
  async uploadProductImage(id: string, file: File) {
    const res = await adminApi.post(`/products/${id}/images`, file, {
      headers: { 'Content-Type': file.type },
    });
    return res.data.data;
  },

  // Inventory
  async getStockLevels(lowStock = false) {
    const res = await adminApi.get(`/inventory?limit=100${lowStock ? '&lowStock=true' : ''}`);
    return res.data;
  },
  async adjustStock(payload: { productId: string; variantId: string; quantity: number; type: string; reason: string }) {
    const res = await adminApi.post('/inventory/adjust', payload);
    return res.data;
  },

  // Customers & Staff
  async getCustomers(search = '') {
    const res = await adminApi.get(`/auth/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`);
    return res.data;
  },
  async getStaffUsers() {
    const res = await adminApi.get('/admin/users');
    return res.data.data;
  },
  async createStaffUser(payload: Record<string, unknown>) {
    const res = await adminApi.post('/admin/users', payload);
    return res.data.data;
  },

  // Audit logs (owner-only, read-only)
  async getAuditLogs(page = 1, limit = 50) {
    const res = await adminApi.get(`/audit?page=${page}&limit=${limit}`);
    return res.data;
  },
};

export default adminService;
