import { data, redirect } from "react-router";
import type { ZodError } from "zod";
import { isApiError } from "~/core/api";
import {
  actionErrorMessage,
  isEndpointMissing,
} from "~/lib/action-error.server";
import type { ServerApiContext } from "~/lib/http.server";
import * as productApi from "../api/product.api";
import type { ProductNotice } from "../lib/product-meta";
import {
  productIdSchema,
  productInputSchema,
} from "../validation/product.schema";

export type ProductIntent = "create" | "update" | "delete";

export type ProductActionData = {
  intent?: ProductIntent;
  targetId?: string;
  error?: string;
  fieldErrors: Record<string, string>;
};

function collectValidationErrors(error: ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!errors[key]) {
      errors[key] = issue.message;
    }
  }
  return errors;
}

function formatProductActionError(error: unknown): {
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

function buildAdminProductsRedirect(
  request: Request,
  notice: ProductNotice,
): string {
  const currentUrl = new URL(request.url);
  const nextParams = new URLSearchParams();
  for (const key of [
    "q",
    "status",
    "category",
    "brand",
    "sort",
    "page",
    "size",
  ] as const) {
    const value = currentUrl.searchParams.get(key);
    if (value) nextParams.set(key, value);
  }
  nextParams.set("notice", notice);
  return `/admin/products?${nextParams.toString()}`;
}

export async function handleProductAction(
  request: Request,
  auth: ServerApiContext,
) {
  const form = await request.formData();

  const finish = async (body: ProductActionData, status: number) => {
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
  const intent: ProductIntent = rawIntent;

  if (intent === "delete") {
    const parsedId = productIdSchema.safeParse(String(form.get("id") ?? ""));
    if (!parsedId.success) {
      return finish(
        {
          intent: "delete",
          error: "Mã sản phẩm không hợp lệ.",
          fieldErrors: {},
        },
        400,
      );
    }

    try {
      await productApi.deleteProduct(
        auth.client,
        parsedId.data,
        request.signal,
      );
    } catch (error) {
      const { status, message } = formatProductActionError(error);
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
      buildAdminProductsRedirect(request, "deleted"),
      setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
    );
  }

  let targetId: string | undefined;
  if (intent === "update") {
    const parsedId = productIdSchema.safeParse(String(form.get("id") ?? ""));
    if (!parsedId.success) {
      return finish(
        {
          intent: "update",
          error: "Mã sản phẩm không hợp lệ.",
          fieldErrors: {},
        },
        400,
      );
    }
    targetId = parsedId.data;
  }

  const rawPayload = form.get("payload");
  if (typeof rawPayload !== "string" || rawPayload.trim().length === 0) {
    return finish(
      {
        intent,
        targetId,
        error: "Dữ liệu sản phẩm không hợp lệ.",
        fieldErrors: {},
      },
      400,
    );
  }

  let decodedPayload: unknown;
  try {
    decodedPayload = JSON.parse(rawPayload);
  } catch {
    return finish(
      {
        intent,
        targetId,
        error: "Không thể đọc dữ liệu sản phẩm đã gửi.",
        fieldErrors: {},
      },
      400,
    );
  }

  const parsed = productInputSchema.safeParse(decodedPayload);
  if (!parsed.success) {
    return finish(
      {
        intent,
        targetId,
        error: "Vui lòng kiểm tra lại thông tin sản phẩm.",
        fieldErrors: collectValidationErrors(parsed.error),
      },
      400,
    );
  }

  try {
    if (intent === "create") {
      await productApi.createProduct(auth.client, parsed.data, request.signal);
    } else {
      await productApi.updateProduct(
        auth.client,
        targetId!,
        parsed.data,
        request.signal,
      );
    }
  } catch (error) {
    const { status, message } = formatProductActionError(error);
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
    buildAdminProductsRedirect(
      request,
      intent === "create" ? "created" : "updated",
    ),
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}
