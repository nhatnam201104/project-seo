import { data, redirect } from "react-router";
import { isApiError } from "~/core/api";
import { validationErrors } from "~/features/auth/validation/auth.schema";
import {
  actionErrorMessage,
  isEndpointMissing,
} from "~/lib/action-error.server";
import type { ServerApiContext } from "~/lib/http.server";
import * as categoryApi from "../api/category.api";
import {
  categoryIdSchema,
  categoryInputSchema,
} from "../validation/category.schema";

export type CategoryIntent = "create" | "update" | "delete";

export type CategoryActionData = {
  intent?: CategoryIntent;
  targetId?: string;
  error?: string;
  fieldErrors: Record<string, string>;
};

function formatCategoryActionError(error: unknown): {
  status: number;
  message: string;
} {
  const base = actionErrorMessage(error);
  const detail =
    isApiError(error) &&
    !isEndpointMissing(error) &&
    typeof error.detailMessage === "string"
      ? error.detailMessage.trim()
      : "";
  return {
    status: base.status,
    message: detail ? `${base.message}: ${detail}` : base.message,
  };
}

/**
 * Xử lý action SSR cho `/admin/categories` theo field ẩn `intent` = create | update | delete.
 * Luôn commit cookie phiên (nếu access token vừa được xoay vòng) trên cả nhánh thành công và lỗi.
 */
export async function handleCategoryAction(
  request: Request,
  auth: ServerApiContext,
) {
  const form = await request.formData();

  const finish = async (body: CategoryActionData, status: number) => {
    const setCookie = await auth.commit();
    return data(body, {
      status,
      headers: setCookie ? { "Set-Cookie": setCookie } : undefined,
    });
  };

  const rawIntent = String(form.get("intent") ?? "");
  if (
    rawIntent !== "create" &&
    rawIntent !== "update" &&
    rawIntent !== "delete"
  ) {
    return finish({ error: "Thao tác không hợp lệ.", fieldErrors: {} }, 400);
  }
  const intent: CategoryIntent = rawIntent;

  if (intent === "delete") {
    const parsedId = categoryIdSchema.safeParse(String(form.get("id") ?? ""));
    if (!parsedId.success) {
      return finish(
        {
          intent: "delete",
          error: "Mã danh mục không hợp lệ.",
          fieldErrors: {},
        },
        400,
      );
    }

    try {
      await categoryApi.deleteAdminCategory(
        auth.client,
        parsedId.data,
        request.signal,
      );
    } catch (error) {
      const { status, message } = formatCategoryActionError(error);
      return finish(
        {
          intent: "delete",
          targetId: parsedId.data,
          error: message,
          fieldErrors: {},
        },
        status,
      );
    }

    const setCookie = await auth.commit();
    return redirect(
      "/admin/categories?notice=deleted",
      setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
    );
  }

  let targetId: string | undefined;
  if (intent === "update") {
    const parsedId = categoryIdSchema.safeParse(String(form.get("id") ?? ""));
    if (!parsedId.success) {
      return finish(
        {
          intent: "update",
          error: "Mã danh mục không hợp lệ.",
          fieldErrors: {},
        },
        400,
      );
    }
    targetId = parsedId.data;
  }

  const parsed = categoryInputSchema.safeParse({
    name: String(form.get("name") ?? ""),
    parent_id: String(form.get("parent_id") ?? ""),
    image_url: String(form.get("image_url") ?? ""),
    meta_title: String(form.get("meta_title") ?? ""),
    meta_description: String(form.get("meta_description") ?? ""),
    sort_order: String(form.get("sort_order") ?? ""),
    status: String(form.get("status") ?? ""),
  });

  if (!parsed.success) {
    return finish(
      {
        intent,
        targetId,
        error: "Vui lòng kiểm tra lại thông tin danh mục.",
        fieldErrors: validationErrors(parsed.error),
      },
      400,
    );
  }

  try {
    if (intent === "create") {
      await categoryApi.createAdminCategory(
        auth.client,
        parsed.data,
        request.signal,
      );
    } else {
      await categoryApi.updateAdminCategory(
        auth.client,
        targetId!,
        parsed.data,
        request.signal,
      );
    }
  } catch (error) {
    const { status, message } = formatCategoryActionError(error);
    return finish(
      {
        intent,
        targetId,
        error: message,
        fieldErrors: {},
      },
      status,
    );
  }

  const setCookie = await auth.commit();
  return redirect(
    `/admin/categories?notice=${intent === "create" ? "created" : "updated"}`,
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}
