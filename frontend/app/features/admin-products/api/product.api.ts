import type { ApiEnvelope, AxiosInstance, Page } from "~/core/api";
import { unwrapData, unwrapPage } from "~/core/api";
import { PRODUCT_ENDPOINTS } from "./product.endpoints";
import type {
  AdminProductDetail,
  ProductFacets,
  ProductListItem,
  ProductListParams,
  ProductSaveInput,
} from "./product.types";

export async function listProducts(
  client: AxiosInstance,
  params?: ProductListParams,
  signal?: AbortSignal,
): Promise<Page<ProductListItem>> {
  const res = await client.get<ApiEnvelope<ProductListItem[]>>(
    PRODUCT_ENDPOINTS.collection,
    { params, signal },
  );
  return unwrapPage(res.data);
}

export async function getProductFacets(
  client: AxiosInstance,
  signal?: AbortSignal,
): Promise<ProductFacets> {
  const res = await client.get<ApiEnvelope<ProductFacets>>(
    PRODUCT_ENDPOINTS.facets,
    { signal },
  );
  return unwrapData(res.data);
}

export async function getRelatedProducts(
  client: AxiosInstance,
  slug: string,
  limit = 8,
  signal?: AbortSignal,
): Promise<ProductListItem[]> {
  const normalized = slug.trim();
  if (!normalized) return [];
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 12);
  const res = await client.get<ApiEnvelope<ProductListItem[]>>(
    PRODUCT_ENDPOINTS.related(normalized),
    { params: { limit: safeLimit }, signal },
  );
  return unwrapData(res.data);
}

export async function getProductById(
  client: AxiosInstance,
  id: string,
  signal?: AbortSignal,
): Promise<AdminProductDetail> {
  const res = await client.get<ApiEnvelope<AdminProductDetail>>(
    PRODUCT_ENDPOINTS.byId(id),
    { signal },
  );
  return unwrapData(res.data);
}

export async function getProductBySlug(
  client: AxiosInstance,
  slug: string,
  signal?: AbortSignal,
): Promise<AdminProductDetail> {
  const res = await client.get<ApiEnvelope<AdminProductDetail>>(
    PRODUCT_ENDPOINTS.bySlug(slug),
    { signal },
  );
  return unwrapData(res.data);
}

export async function createProduct(
  client: AxiosInstance,
  body: ProductSaveInput,
  signal?: AbortSignal,
): Promise<AdminProductDetail> {
  const res = await client.post<ApiEnvelope<AdminProductDetail>>(
    PRODUCT_ENDPOINTS.collection,
    body,
    { signal },
  );
  return unwrapData(res.data);
}

export async function updateProduct(
  client: AxiosInstance,
  id: string,
  body: ProductSaveInput,
  signal?: AbortSignal,
): Promise<AdminProductDetail> {
  const res = await client.put<ApiEnvelope<AdminProductDetail>>(
    PRODUCT_ENDPOINTS.item(id),
    body,
    { signal },
  );
  return unwrapData(res.data);
}

export async function deleteProduct(
  client: AxiosInstance,
  id: string,
  signal?: AbortSignal,
): Promise<void> {
  await client.delete(PRODUCT_ENDPOINTS.item(id), { signal });
}
