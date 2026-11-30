import { data, redirect } from "react-router";
import { isApiError } from "~/core/api";
import { validationErrors } from "~/features/auth/validation/auth.schema";
import {
  actionErrorMessage,
  isEndpointMissing,
} from "~/lib/action-error.server";
import type { ServerApiContext } from "~/lib/http.server";
import * as brandApi from "../api/brand.api";
import type { BrandNotice } from "../lib/brand-meta";
import { brandIdSchema, brandInputSchema } from "../validation/brand.schema";

export type BrandIntent = "create" | "update" | "delete";

export type BrandActionData = {
  intent?: BrandIntent;
  targetId?: string;
  error?: string;
  fieldErrors: Record<string, string>;
};

function formatBrandActionError(error: unknown): {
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

function buildAdminBrandsRedirect(request: Request, notice: BrandNotice): string {
  const currentUrl = new URL(request.url);
  const nextParams = new URLSearchParams();
  for (const key of ["q", "status", "sort", "page", "size"] as const) {
    const value = currentUrl.searchParams.get(key);
    if (value) nextParams.set(key, value);
  }
  nextParams.set("notice", notice);
  return `/admin/brands?${nextParams.toString()}`;
}

export async function handleBrandAction(
  request: Request,
  auth: ServerApiContext,
) {
  const form = await request.formData();

  const finish = async (body: BrandActionData, status: number) => {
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
  const intent: BrandIntent = rawIntent;

  if (intent === "delete") {
    const parsedId = brandIdSchema.safeParse(String(form.get("id") ?? ""));
    if (!parsedId.success) {
      return finish(
        {
          intent: "delete",
          error: "Mã thương hiệu không hợp lệ.",
          fieldErrors: {},
        },
        400,
      );
    }

    try {
      await brandApi.deleteBrand(auth.client, parsedId.data, request.signal);
    } catch (error) {
      const { status, message } = formatBrandActionError(error);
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
      buildAdminBrandsRedirect(request, "deleted"),
      setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
    );
  }

  let targetId: string | undefined;
  if (intent === "update") {
    const parsedId = brandIdSchema.safeParse(String(form.get("id") ?? ""));
    if (!parsedId.success) {
      return finish(
        {
          intent: "update",
          error: "Mã thương hiệu không hợp lệ.",
          fieldErrors: {},
        },
        400,
      );
    }
    targetId = parsedId.data;
  }

  const parsed = brandInputSchema.safeParse({
    name: String(form.get("name") ?? ""),
    logo_url: String(form.get("logo_url") ?? ""),
    info: String(form.get("info") ?? ""),
    meta_title: String(form.get("meta_title") ?? ""),
    meta_description: String(form.get("meta_description") ?? ""),
    status: String(form.get("status") ?? "ACTIVE"),
  });

  if (!parsed.success) {
    return finish(
      {
        intent,
        targetId,
        error: "Vui lòng kiểm tra lại thông tin thương hiệu.",
        fieldErrors: validationErrors(parsed.error),
      },
      400,
    );
  }

  try {
    if (intent === "create") {
      await brandApi.createBrand(auth.client, parsed.data, request.signal);
    } else {
      await brandApi.updateBrand(
        auth.client,
        targetId!,
        parsed.data,
        request.signal,
      );
    }
  } catch (error) {
    const { status, message } = formatBrandActionError(error);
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
    buildAdminBrandsRedirect(
      request,
      intent === "create" ? "created" : "updated",
    ),
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}
