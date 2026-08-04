// 商城商品服务：对接后端 /api/products（由 metro-admin 配置，MetroApp 消费）。
// 支持双标价（积分价 / 美元价）与支付方式（points / usd，USD 预留 UptickPay）。
import api from './api';
import {PRODUCTS} from '@/data/mock';
import type {AdminProduct} from '@/types';

export async function fetchProducts(cityId?: string): Promise<AdminProduct[]> {
  const q = cityId ? `?cityId=${encodeURIComponent(cityId)}` : '';
  try {
    return await api.get<AdminProduct[]>(`/products${q}`);
  } catch {
    console.warn('[productService] 后端不可用，回落 mock');
    return PRODUCTS as AdminProduct[];
  }
}

export async function createProduct(input: AdminProduct): Promise<AdminProduct> {
  return api.post<AdminProduct>('/products', input);
}

export async function updateProduct(id: string, patch: Partial<AdminProduct>): Promise<AdminProduct> {
  return api.put<AdminProduct>(`/products/${id}`, patch);
}

export async function deleteProduct(id: string): Promise<void> {
  await api.del(`/products/${id}`);
}
