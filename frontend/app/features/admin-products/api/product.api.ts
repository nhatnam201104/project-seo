import type { ApiEnvelope, AxiosInstance, Page } from "~/core/api";
import { unwrapData, unwrapPage } from "~/core/api";
import { PRODUCT_ENDPOINTS } from "./product.endpoints";
import type {
  AdminProductDetail,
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
