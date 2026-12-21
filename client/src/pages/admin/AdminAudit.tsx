import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { formatDateTime } from '../../lib/utils';

interface AuditRow {
  _id: string;
  actorRole: string;
  actorName?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  createdAt: string;
}

export function AdminAudit() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminService.getAuditLogs(1, 50)
      .then(res => setLogs(res.data || []))
      .catch(() => setError('Owner-only: unable to load audit logs.'));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary">Audit Logs (Read-Only, Owner Only)</h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-border-color">
            <tr>
              <th className="p-3">Time</th>
              <th className="p-3">Actor</th>
              <th className="p-3">Action</th>
              <th className="p-3">Resource</th>
            </tr>
          </thead>
          <tbody>
            {logs.map(l => (
              <tr key={l._id} className="border-b border-border-color last:border-0">
                <td className="p-3 whitespace-nowrap text-xs">{formatDateTime(l.createdAt)}</td>
                <td className="p-3">{l.actorName || l.actorRole}</td>
                <td className="p-3 font-mono text-xs">{l.action}</td>
                <td className="p-3 text-xs">{l.resourceType}{l.resourceId ? `:${l.resourceId}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminAudit;
