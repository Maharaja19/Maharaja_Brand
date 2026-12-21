import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { formatCurrency } from '../../lib/utils';

interface OrderStats {
  totalOrders?: number;
  pendingOrders?: number;
  todayOrders?: number;
  totalRevenue?: number;
  todayRevenue?: number;
}

export function AdminDashboard() {
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      adminService.getOrderStats(),
      adminService.getStockLevels(true),
    ])
      .then(([s, low]) => {
        setStats(s || {});
        setLowStockCount(Array.isArray(low?.data) ? low.data.length : 0);
      })
      .catch(() => setError('Failed to load dashboard metrics.'));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-primary">Dashboard</h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5">
          <p className="text-sm text-text-muted">Total Orders</p>
          <p className="text-2xl font-bold text-primary mt-1">{stats?.totalOrders ?? '—'}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-text-muted">Pending Orders</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{stats?.pendingOrders ?? '—'}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-text-muted">Total Revenue</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            {typeof stats?.totalRevenue === 'number' ? formatCurrency(stats.totalRevenue) : '—'}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-text-muted">Low Stock Alerts</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{lowStockCount}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link to="/admin/orders" className="btn btn-primary">Manage Orders</Link>
        <Link to="/admin/inventory" className="btn btn-outline">Check Inventory</Link>
      </div>
    </div>
  );
}

export default AdminDashboard;
