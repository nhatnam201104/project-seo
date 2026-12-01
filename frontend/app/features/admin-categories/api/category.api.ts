import type { ApiEnvelope, AxiosInstance, Page } from "~/core/api";
import { unwrapData, unwrapPage } from "~/core/api";
import { CATEGORY_ENDPOINTS } from "./category.endpoints";
import type {
  AdminCategory,
  AdminCategoryInput,
  AdminCategoryListParams,
  AdminCategoryNode,
  CategoryDetail,
  CategoryItem,
  CategoryListParams,
  CategoryStatus,
  CategoryTreeNode,
} from "./category.types";

export type { AdminCategoryListParams, CategoryListParams };

export async function listCategories(
  client: AxiosInstance,
  params?: CategoryListParams,
  signal?: AbortSignal,
): Promise<Page<CategoryItem>> {
  const res = await client.get<ApiEnvelope<CategoryItem[]>>(
    CATEGORY_ENDPOINTS.collection,
    { params, signal },
  );
  return unwrapPage(res.data);
}

export async function getCategoryTree(
  client: AxiosInstance,
  signal?: AbortSignal,
  status?: CategoryStatus,
): Promise<CategoryTreeNode[]> {
  const res = await client.get<ApiEnvelope<CategoryTreeNode[]>>(
    CATEGORY_ENDPOINTS.tree,
    { params: status ? { status } : undefined, signal },
  );
  return unwrapData(res.data) ?? [];
}

export async function getCategoryById(
  client: AxiosInstance,
  id: string,
  signal?: AbortSignal,
): Promise<CategoryItem> {
  const res = await client.get<ApiEnvelope<CategoryItem>>(
    CATEGORY_ENDPOINTS.byId(id),
    { signal },
  );
  return unwrapData(res.data);
}

export async function getCategoryBySlug(
  client: AxiosInstance,
  slug: string,
  signal?: AbortSignal,
): Promise<CategoryDetail> {
  const res = await client.get<ApiEnvelope<CategoryDetail>>(
    CATEGORY_ENDPOINTS.bySlug(slug),
    { signal },
  );
  return unwrapData(res.data);
}

export async function listPublicCategories(
  client: AxiosInstance,
  params?: CategoryListParams,
  signal?: AbortSignal,
): Promise<Page<CategoryItem>> {
  return listCategories(client, params, signal);
}

export async function getPublicCategoryTree(
  client: AxiosInstance,
  signal?: AbortSignal,
): Promise<CategoryTreeNode[]> {
  return getCategoryTree(client, signal);
}

export async function getPublicCategoryDetail(
  client: AxiosInstance,
  slug: string,
  signal?: AbortSignal,
): Promise<CategoryDetail> {
  return getCategoryBySlug(client, slug, signal);
}

export async function listAdminCategories(
  client: AxiosInstance,
  params?: AdminCategoryListParams,
  signal?: AbortSignal,
): Promise<Page<AdminCategory>> {
  return listCategories(client, params, signal);
}

export async function getAdminCategoryTree(
  client: AxiosInstance,
  signal?: AbortSignal,
  status?: CategoryStatus,
): Promise<AdminCategoryNode[]> {
  return getCategoryTree(client, signal, status);
}

export async function getAdminCategory(
  client: AxiosInstance,
  id: string,
  signal?: AbortSignal,
): Promise<AdminCategory> {
  return getCategoryById(client, id, signal);
}

export async function createAdminCategory(
  client: AxiosInstance,
  body: AdminCategoryInput,
  signal?: AbortSignal,
): Promise<AdminCategory> {
  const res = await client.post<ApiEnvelope<AdminCategory>>(
    CATEGORY_ENDPOINTS.collection,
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
    CATEGORY_ENDPOINTS.item(id),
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
  await client.delete(CATEGORY_ENDPOINTS.item(id), { signal });
}
