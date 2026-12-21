import api from './api';
import type { Product, ProductCategory } from '@maharaja-brands/shared';

export interface ProductFilters {
  query?: string;
  category?: ProductCategory;
  subCategory?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  tags?: string[];
  sortBy?: 'name' | 'price' | 'newest' | 'popular' | 'rating';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface PaginatedProducts {
  data: Product[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const productService = {
  async getProducts(filters: ProductFilters = {}): Promise<PaginatedProducts> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, String(value));
      }
    });
    const response = await api.get(`/products?${params.toString()}`);
    return response.data;
  },

  async getFeaturedProducts(limit = 10): Promise<Product[]> {
    const response = await api.get(`/products/featured?limit=${limit}`);
    return response.data.data;
  },

  async getProductById(id: string): Promise<Product> {
    const response = await api.get(`/products/${id}`);
    return response.data.data;
  },

  async getCategories(): Promise<Array<{ _id: string; count: number }>> {
    const response = await api.get('/products/categories');
    return response.data.data;
  },

  async validatePackaging(
    productId: string,
    payload: {
      requestedTotalValue: number;
      requestedUnit: 'g' | 'kg' | 'ml' | 'l' | 'pcs';
      breakdown: Array<{ size: string; packetCount: number }>;
    }
  ) {
    const response = await api.post(`/products/${productId}/validate-packaging`, payload);
    return response.data.data;
  },
};

export default productService;