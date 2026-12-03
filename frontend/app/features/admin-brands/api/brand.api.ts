import type { ApiEnvelope, AxiosInstance, Page } from "~/core/api";
import { unwrapData, unwrapPage } from "~/core/api";
import { BRAND_ENDPOINTS } from "./brand.endpoints";
import type { BrandInput, BrandItem, BrandListParams } from "./brand.types";

export async function listBrands(
  client: AxiosInstance,
  params?: BrandListParams,
  signal?: AbortSignal,
): Promise<Page<BrandItem>> {
  const res = await client.get<ApiEnvelope<BrandItem[]>>(
    BRAND_ENDPOINTS.collection,
    { params, signal },
  );
  return unwrapPage(res.data);
}

export async function listPublicBrands(
  client: AxiosInstance,
  params?: BrandListParams,
  signal?: AbortSignal,
): Promise<BrandItem[]> {
  const page = await listBrands(
    client,
    { page: 0, size: 100, sort: "name,asc", ...params, status: "ACTIVE" },
    signal,
  );
  return page.content.filter((brand) => brand.status === "ACTIVE");
}

export async function getBrandById(
  client: AxiosInstance,
  id: string,
  signal?: AbortSignal,
): Promise<BrandItem> {
  const res = await client.get<ApiEnvelope<BrandItem>>(
    BRAND_ENDPOINTS.byId(id),
    { signal },
  );
  return unwrapData(res.data);
}

export async function getBrandBySlug(
  client: AxiosInstance,
  slug: string,
  signal?: AbortSignal,
): Promise<BrandItem> {
  const res = await client.get<ApiEnvelope<BrandItem>>(
    BRAND_ENDPOINTS.bySlug(slug),
    { signal },
  );
  return unwrapData(res.data);
}

export async function createBrand(
  client: AxiosInstance,
  body: BrandInput,
  signal?: AbortSignal,
): Promise<BrandItem> {
  const res = await client.post<ApiEnvelope<BrandItem>>(
    BRAND_ENDPOINTS.collection,
    body,
    { signal },
  );
  return unwrapData(res.data);
}

export async function updateBrand(
  client: AxiosInstance,
  id: string,
  body: BrandInput,
  signal?: AbortSignal,
): Promise<BrandItem> {
  const res = await client.put<ApiEnvelope<BrandItem>>(
    BRAND_ENDPOINTS.item(id),
    body,
    { signal },
  );
  return unwrapData(res.data);
}

export async function deleteBrand(
  client: AxiosInstance,
  id: string,
  signal?: AbortSignal,
): Promise<void> {
  await client.delete(BRAND_ENDPOINTS.item(id), { signal });
}
