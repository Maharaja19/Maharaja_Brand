import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { useAdminAuthStore } from '../../store/adminAuthStore';
import { Button } from '../../components/ui/Button';

interface StockRow {
  _id: string;
  productId: { _id: string; name?: { en: string; ta: string } } | string;
  variantId: string;
  available: number;
  reserved: number;
  lowStockThreshold?: number;
}

export function AdminInventory() {
  const { hasPermission } = useAdminAuthStore();
  const [rows, setRows] = useState<StockRow[]>([]);
  const [lowOnly, setLowOnly] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await adminService.getStockLevels(lowOnly);
      setRows(res.data || []);
    } catch {
      setFeedback('Failed to load inventory.');
    }
  };

  useEffect(() => {
    load();
  }, [lowOnly]);

  const handleAdjust = async (row: StockRow, delta: number) => {
    const productId = typeof row.productId === 'string' ? row.productId : row.productId._id;
    try {
      await adminService.adjustStock({
        productId,
        variantId: row.variantId,
        quantity: Math.abs(delta),
        type: delta > 0 ? 'in' : 'out',
        reason: 'Manual adjustment via Admin Portal',
      });
      setFeedback('Stock adjusted.');
      await load();
    } catch {
      setFeedback('Stock adjustment failed.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-primary">Inventory</h1>
        <label className="text-sm flex items-center gap-2">
          <input type="checkbox" checked={lowOnly} onChange={e => setLowOnly(e.target.checked)} />
          Low stock only
        </label>
      </div>
      {feedback && <div className="p-3 rounded-lg bg-primary/5 text-primary text-sm">{feedback}</div>}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-border-color">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">Variant ID</th>
              <th className="p-3">Available</th>
              <th className="p-3">Reserved</th>
              {hasPermission('inventory:write') && <th className="p-3">Quick Adjust</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r._id} className="border-b border-border-color last:border-0">
                <td className="p-3">{typeof r.productId === 'object' ? (r.productId?.name?.en || r.productId?._id) : r.productId}</td>
                <td className="p-3 font-mono text-xs">{r.variantId}</td>
                <td className="p-3 font-semibold">{r.available}</td>
                <td className="p-3">{r.reserved}</td>
                {hasPermission('inventory:write') && (
                  <td className="p-3 flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleAdjust(r, 1)}>+1</Button>
                    <Button size="sm" variant="outline" onClick={() => handleAdjust(r, -1)}>-1</Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminInventory;
