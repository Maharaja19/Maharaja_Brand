import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ShoppingBag, Package, Boxes, Users, ShieldCheck, FileText, LogOut } from 'lucide-react';
import { useAdminAuthStore } from '../../store/adminAuthStore';

export function AdminLayout() {
  const navigate = useNavigate();
  const { admin, logout, hasPermission, isOwner } = useAdminAuthStore();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const navItems = [
    { to: '/admin', end: true, label: 'Dashboard', icon: LayoutDashboard, visible: hasPermission('orders:read') },
    { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, visible: hasPermission('orders:read') },
    { to: '/admin/products', label: 'Products', icon: Package, visible: hasPermission('products:read') },
    { to: '/admin/inventory', label: 'Inventory', icon: Boxes, visible: hasPermission('inventory:read') },
    { to: '/admin/customers', label: 'Customers', icon: Users, visible: hasPermission('users:read') },
    { to: '/admin/staff', label: 'Staff', icon: ShieldCheck, visible: isOwner() },
    { to: '/admin/audit', label: 'Audit Logs', icon: FileText, visible: isOwner() },
  ].filter(item => item.visible);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      <aside className="w-full md:w-60 bg-primary text-white flex flex-col">
        <div className="p-4 border-b border-white/10">
          <Link to="/admin" className="font-extrabold text-lg">Maharaja Admin</Link>
          <p className="text-xs text-gold-200 mt-1">{admin?.name} ({admin?.role})</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${isActive ? 'bg-white/20 text-white' : 'text-gray-200 hover:bg-white/10'}`
              }
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-200 hover:bg-white/10"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-8 overflow-x-auto">
        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;
