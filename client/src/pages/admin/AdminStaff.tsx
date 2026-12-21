import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { Badge } from '../../components/ui/Badge';

interface StaffRow {
  _id?: string;
  id?: string;
  name: string;
  username: string;
  email: string;
  role: string;
  isActive: boolean;
}

export function AdminStaff() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminService.getStaffUsers()
      .then(data => setStaff(Array.isArray(data) ? data : []))
      .catch(() => setError('Owner-only: unable to load staff accounts.'));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary">Staff Accounts (Owner Only)</h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-border-color">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Username</th>
              <th className="p-3">Email</th>
              <th className="p-3">Role</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {staff.map(s => (
              <tr key={s.id || s._id} className="border-b border-border-color last:border-0">
                <td className="p-3 font-medium">{s.name}</td>
                <td className="p-3">{s.username}</td>
                <td className="p-3">{s.email}</td>
                <td className="p-3"><Badge variant="primary">{s.role}</Badge></td>
                <td className="p-3"><Badge variant={s.isActive ? 'success' : 'danger'}>{s.isActive ? 'Active' : 'Disabled'}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminStaff;
