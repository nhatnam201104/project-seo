import type {
  ApiEnvelope,
  AxiosInstance,
  Page,
  PageParams,
} from "~/core/api";
import { unwrapData, unwrapPage } from "~/core/api";
import { CATEGORY_ENDPOINTS } from "./category.endpoints";
import type {
  AdminCategory,
  AdminCategoryInput,
  AdminCategoryNode,
  CategoryDetail,
  CategoryStatus,
  CategorySummary,
  CategoryTree,
} from "./category.types";

export type AdminCategoryListParams = PageParams & {
  status?: CategoryStatus;
};

export async function listPublicCategories(
  client: AxiosInstance,
  params?: PageParams,
  signal?: AbortSignal,
): Promise<Page<CategorySummary>> {
  const res = await client.get<ApiEnvelope<CategorySummary[]>>(
    CATEGORY_ENDPOINTS.publicCollection,
    { params, signal },
  );
  return unwrapPage(res.data);
}

export async function getPublicCategoryTree(
  client: AxiosInstance,
  signal?: AbortSignal,
): Promise<CategoryTree[]> {
  const res = await client.get<ApiEnvelope<CategoryTree[]>>(
    CATEGORY_ENDPOINTS.publicTree,
    { signal },
  );
  return unwrapData(res.data) ?? [];
}

export async function getPublicCategoryDetail(
  client: AxiosInstance,
  slug: string,
  signal?: AbortSignal,
): Promise<CategoryDetail> {
  const res = await client.get<ApiEnvelope<CategoryDetail>>(
    CATEGORY_ENDPOINTS.publicItem(slug),
    { signal },
  );
  return unwrapData(res.data);
}

export async function listAdminCategories(
  client: AxiosInstance,
  params?: AdminCategoryListParams,
  signal?: AbortSignal,
): Promise<Page<AdminCategory>> {
  const res = await client.get<ApiEnvelope<AdminCategory[]>>(
    CATEGORY_ENDPOINTS.adminCollection,
    { params, signal },
  );
  return unwrapPage(res.data);
}

export async function getAdminCategoryTree(
  client: AxiosInstance,
  signal?: AbortSignal,
): Promise<AdminCategoryNode[]> {
  const res = await client.get<ApiEnvelope<AdminCategoryNode[]>>(
    CATEGORY_ENDPOINTS.adminTree,
    { signal },
  );
  return unwrapData(res.data) ?? [];
}

export async function getAdminCategory(
  client: AxiosInstance,
  id: string,
  signal?: AbortSignal,
): Promise<AdminCategory> {
  const res = await client.get<ApiEnvelope<AdminCategory>>(
    CATEGORY_ENDPOINTS.adminItem(id),
    { signal },
  );
  return unwrapData(res.data);
}

export async function createAdminCategory(
  client: AxiosInstance,
  body: AdminCategoryInput,
  signal?: AbortSignal,
): Promise<AdminCategory> {
  const res = await client.post<ApiEnvelope<AdminCategory>>(
    CATEGORY_ENDPOINTS.adminCollection,
    body,
    { signal },
  );
  return unwrapData(res.data);
}

export async function updateAdminCategory(
  client: AxiosInstance,
  id: string,
  body: AdminCategoryInput,
  signal?: AbortSignal,
): Promise<AdminCategory> {
  const res = await client.put<ApiEnvelope<AdminCategory>>(
    CATEGORY_ENDPOINTS.adminItem(id),
    body,
    { signal },
  );
  return unwrapData(res.data);
}

export async function deleteAdminCategory(
  client: AxiosInstance,
  id: string,
  signal?: AbortSignal,
): Promise<void> {
  await client.delete(CATEGORY_ENDPOINTS.adminItem(id), { signal });
}
