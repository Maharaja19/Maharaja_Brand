import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { useAdminAuthStore } from '../../store/adminAuthStore';
import { formatCurrency } from '../../lib/utils';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

interface ProductRow {
  id: string;
  name: { ta: string; en: string };
  category: string;
  isActive: boolean;
  variants: Array<{ size: string; sku: string; stock: number; price: { regular: { amount: number }; sale?: { amount: number } } }>;
}

export function AdminProducts() {
  const { hasPermission } = useAdminAuthStore();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.getProducts(1, 100);
      setProducts(res.data || []);
    } catch {
      setFeedback('Failed to load products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleActive = async (product: ProductRow) => {
    try {
      await adminService.updateProduct(product.id, { isActive: !product.isActive });
      setFeedback(`${product.name.en} updated.`);
      await load();
    } catch {
      setFeedback('Failed to update product.');
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary">Products</h1>
      {feedback && <div className="p-3 rounded-lg bg-primary/5 text-primary text-sm">{feedback}</div>}
      {loading ? (
        <p className="text-sm text-text-muted">Loading products...</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b border-border-color">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Category</th>
                <th className="p-3">Variants & Price</th>
                <th className="p-3">Status</th>
                {hasPermission('products:write') && <th className="p-3">Action</th>}
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id} className="border-b border-border-color last:border-0">
                  <td className="p-3">
                    <div className="font-medium">{p.name.en}</div>
                    <div className="text-xs text-text-muted">{p.name.ta}</div>
                  </td>
                  <td className="p-3">{p.category}</td>
                  <td className="p-3 space-y-1">
                    {p.variants.map(v => (
                      <div key={v.sku} className="text-xs">
                        {v.size}: {formatCurrency(v.price.sale?.amount ?? v.price.regular.amount)} (stock: {v.stock})
                      </div>
                    ))}
                  </td>
                  <td className="p-3">
                    <Badge variant={p.isActive ? 'success' : 'danger'}>{p.isActive ? 'Active' : 'Inactive'}</Badge>
                  </td>
                  {hasPermission('products:write') && (
                    <td className="p-3">
                      <Button size="sm" variant="outline" onClick={() => toggleActive(p)}>
                        {p.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminProducts;
