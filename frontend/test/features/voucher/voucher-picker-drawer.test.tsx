import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CartActionResponse, CartDetail } from "~/features/cart/api/cart.types";
import { CartSummary } from "~/features/cart/components/CartSummary";
import type {
  VoucherEligibilityResult,
  VoucherLoaderResponse,
} from "~/features/voucher/api/voucher.types";

const SAMPLE_CART: CartDetail = {
  id: "cart-1",
  cart_token: null,
  currency: "VND",
  items: [
    {
      item_id: "item-1",
      product_id: "prod-1",
      product_slug: "gong-kinh-tron",
      product_name: "Gọng kính tròn",
      brand_name: "Atelier Mira",
      thumbnail_url: "/landing/a.webp",
      variant_id: "var-1",
      sku: "SKU-1",
      color: "Đen",
      size: "48–20",
      material: "Acetate",
      lens_option: "Chỉ gọng",
      variant_label: "Đen / 48–20 / Chỉ gọng",
      quantity: 2,
      unit_price: 1440000,
      line_total: 2880000,
      available_stock: 10,
      issue: null,
      issue_message: null,
    },
  ],
  item_count: 1,
  total_quantity: 2,
  subtotal: 2880000,
  discount_amount: 0,
  estimated_total: 2880000,
  applied_promotion: null,
  promotion_notice: null,
  has_issues: false,
  can_checkout: true,
  updated_at: "2026-12-01T10:35:00Z",
};

const ELIGIBILITY_RESULT: VoucherEligibilityResult = {
  subtotal: 2880000,
  applied_code: null,
  eligible: [
    {
      id: "eeeeeeee-eeee-4eee-8eee-000000000001",
      code: "SALE10",
      name: "Giảm 10%",
      description: "Ưu đãi toàn sàn",
      type: "PERCENT",
      value: 10,
      max_discount: 200000,
      min_value: 500000,
      scope_type: "ALL",
      scope_label: "Toàn sàn",
      start_at: "2026-01-01T00:00:00Z",
      end_at: "2026-12-15T12:00:00Z",
      usage_remaining: 486,
      per_user_limit: 1,
      saved: false,
      eligible_subtotal: 2880000,
      estimated_discount: 200000,
      ineligible_reason: null,
      missing_amount: null,
    },
    {
      id: "eeeeeeee-eeee-4eee-8eee-000000000002",
      code: "WELCOME100",
      name: "Chào bạn mới",
      description: null,
      type: "AMOUNT",
      value: 100000,
      max_discount: null,
      min_value: 300000,
      scope_type: "ALL",
      scope_label: "Toàn sàn",
      start_at: "2026-01-01T00:00:00Z",
      end_at: "2026-12-20T12:00:00Z",
      usage_remaining: null,
      per_user_limit: null,
      saved: false,
      eligible_subtotal: 2880000,
      estimated_discount: 100000,
      ineligible_reason: null,
      missing_amount: null,
    },
  ],
  ineligible: [
    {
      id: "11111111-1111-4111-8111-000000000099",
      code: "LUX500",
      name: "Đơn lớn giảm 500k",
      description: null,
      type: "AMOUNT",
      value: 500000,
      max_discount: null,
      min_value: 4000000,
      scope_type: "ALL",
      scope_label: "Toàn sàn",
      start_at: "2026-01-01T00:00:00Z",
      end_at: "2026-12-25T12:00:00Z",
      usage_remaining: 50,
      per_user_limit: null,
      saved: false,
      eligible_subtotal: 2880000,
      estimated_discount: 0,
      ineligible_reason: "MIN_ORDER_NOT_MET",
      missing_amount: 1120000,
    },
    {
      id: "eeeeeeee-eeee-4eee-8eee-000000000003",
      code: "GONG15",
      name: "Giảm 15% gọng kính",
      description: null,
      type: "PERCENT",
      value: 15,
      max_discount: 300000,
      min_value: 1000000,
      scope_type: "CATEGORY",
      scope_label: "Gọng kính",
      start_at: "2026-01-01T00:00:00Z",
      end_at: "2026-12-25T12:00:00Z",
      usage_remaining: 200,
      per_user_limit: 1,
      saved: false,
      eligible_subtotal: 0,
      estimated_discount: 0,
      ineligible_reason: "SCOPE_NOT_MET",
      missing_amount: null,
    },
    {
      id: "22222222-2222-4222-8222-000000000099",
      code: "MEMONLY",
      name: "Thành viên",
      description: null,
      type: "AMOUNT",
      value: 150000,
      max_discount: null,
      min_value: 500000,
      scope_type: "ALL",
      scope_label: "Toàn sàn",
      start_at: "2026-01-01T00:00:00Z",
      end_at: "2026-12-25T12:00:00Z",
      usage_remaining: 100,
      per_user_limit: 1,
      saved: false,
      eligible_subtotal: 2880000,
      estimated_discount: 0,
      ineligible_reason: "LOGIN_REQUIRED",
      missing_amount: null,
    },
  ],
};

function renderCartSummary(options?: {
  cart?: CartDetail;
  vouchersLoader?: () => Promise<VoucherLoaderResponse> | VoucherLoaderResponse;
  onApplyPromotion?: (code: string) => Promise<CartActionResponse>;
}) {
  const onApplyPromotion =
    options?.onApplyPromotion ??
    vi.fn(async () => ({ ok: true as const, cart: options?.cart ?? SAMPLE_CART }));

  const router = createMemoryRouter(
    [
      {
        path: "/cart",
        element: (
          <CartSummary
            cart={options?.cart ?? SAMPLE_CART}
            onApplyPromotion={onApplyPromotion}
            onRemovePromotion={vi.fn(async () => ({ ok: true as const, cart: SAMPLE_CART }))}
            onCheckout={vi.fn()}
          />
        ),
      },
      {
        path: "/api/vouchers",
        loader:
          options?.vouchersLoader ??
          (() => ({ ok: true as const, result: ELIGIBILITY_RESULT })),
      },
      {
        path: "/login",
        element: <div>Login Page</div>,
      },
    ],
    { initialEntries: ["/cart"] },
  );

  render(<RouterProvider router={router} />);
  return { router, onApplyPromotion };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("CartSummary & VoucherPickerDrawer", () => {
  it("opens drawer on click, shows loading state, renders best badge, savings, missing amount and login link", async () => {
    const user = userEvent.setup();
    let resolveLoader: ((value: VoucherLoaderResponse) => void) | null = null;
    const loaderSpy = vi.fn(
      () =>
        new Promise<VoucherLoaderResponse>((resolve) => {
          resolveLoader = resolve;
        }),
    );

    renderCartSummary({ vouchersLoader: loaderSpy });

    const trigger = screen.getByTestId("open-voucher-picker");
    expect(trigger).toHaveTextContent("Chọn mã ưu đãi");

    await user.click(trigger);

    const drawer = await screen.findByTestId("voucher-picker-drawer");
    expect(drawer).toHaveAttribute("role", "dialog");
    expect(drawer).toHaveAttribute("aria-modal", "true");
    expect(drawer).toHaveAttribute("aria-label", "Chọn mã ưu đãi");
    expect(within(drawer).getByRole("heading", { name: "Chọn voucher" })).toBeInTheDocument();

    const loadingEl = within(drawer).getByTestId("voucher-picker-loading");
    expect(loadingEl).toHaveAttribute("aria-busy", "true");
    expect(loaderSpy).toHaveBeenCalledTimes(1);

    resolveLoader!({ ok: true, result: ELIGIBILITY_RESULT });

    const eligibleSection = await within(drawer).findByTestId("voucher-eligible-section");
    expect(eligibleSection).toHaveTextContent("Có thể áp dụng (2)");

    const bestBadges = within(drawer).getAllByTestId("voucher-best-badge");
    expect(bestBadges).toHaveLength(1);
    expect(bestBadges[0]).toHaveTextContent("Tiết kiệm nhất");

    const saleCard = within(eligibleSection).getByTestId("voucher-card-SALE10");
    expect(within(saleCard).getByTestId("voucher-best-badge")).toBeInTheDocument();
    expect(saleCard).toHaveTextContent("Tiết kiệm 200.000 ₫");
    expect(saleCard).toHaveTextContent("HSD: 15/12");

    const welcomeCard = within(eligibleSection).getByTestId("voucher-card-WELCOME100");
    expect(within(welcomeCard).queryByTestId("voucher-best-badge")).not.toBeInTheDocument();

    const ineligibleSection = within(drawer).getByTestId("voucher-ineligible-section");
    expect(ineligibleSection).toHaveTextContent("Chưa đủ điều kiện (3)");
    expect(within(ineligibleSection).getByTestId("voucher-card-LUX500")).toHaveTextContent(
      "Mua thêm 1.120.000 ₫",
    );
    expect(within(ineligibleSection).getByTestId("voucher-card-GONG15")).toHaveTextContent(
      "Chưa có sản phẩm thuộc phạm vi áp dụng",
    );
    const loginLink = within(ineligibleSection).getByRole("link", {
      name: "Đăng nhập để dùng mã này",
    });
    expect(loginLink).toHaveAttribute("href", "/login?redirectTo=%2Fcart");
  });

  it("applies voucher in 1 tap, disables buttons while applying, closes on success and shows alert on error", async () => {
    const user = userEvent.setup();
    let resolveApply: ((value: CartActionResponse) => void) | null = null;
    const onApplyPromotion = vi.fn(
      () =>
        new Promise<CartActionResponse>((resolve) => {
          resolveApply = resolve;
        }),
    );

    renderCartSummary({ onApplyPromotion });
    await user.click(screen.getByTestId("open-voucher-picker"));
    const drawer = await screen.findByTestId("voucher-picker-drawer");
    await within(drawer).findByTestId("voucher-card-SALE10");

    await user.click(within(drawer).getByRole("button", { name: "Áp dụng mã SALE10" }));
    expect(onApplyPromotion).toHaveBeenCalledWith("SALE10");

    await waitFor(() => {
      expect(within(drawer).getByRole("button", { name: "Áp dụng mã SALE10" })).toBeDisabled();
      expect(within(drawer).getByRole("button", { name: "Áp dụng mã WELCOME100" })).toBeDisabled();
    });

    resolveApply!({
      ok: false,
      status: 422,
      error: "Mã giảm giá đã hết lượt sử dụng",
    });

    expect(await within(drawer).findByRole("alert")).toHaveTextContent(
      "Mã giảm giá đã hết lượt sử dụng",
    );
    expect(screen.getByTestId("voucher-picker-drawer")).toBeInTheDocument();

    onApplyPromotion.mockResolvedValueOnce({ ok: true, cart: SAMPLE_CART });
    const secretInput = within(drawer).getByLabelText("Nhập mã bí mật");
    await user.type(secretInput, "VIP200");
    const secretForm = secretInput.closest("form")!;
    await user.click(within(secretForm).getByRole("button", { name: "Áp dụng" }));

    expect(onApplyPromotion).toHaveBeenCalledWith("VIP200");
    await waitFor(() => {
      expect(screen.queryByTestId("voucher-picker-drawer")).not.toBeInTheDocument();
    });
  });

  it("shows applied button as Đang dùng disabled, closes on Escape and close button, and handles empty or error states", async () => {
    const user = userEvent.setup();
    const cartWithSale10: CartDetail = {
      ...SAMPLE_CART,
      discount_amount: 200000,
      estimated_total: 2680000,
      applied_promotion: {
        code: "SALE10",
        name: "Giảm 10%",
        type: "PERCENT",
        value: 10,
        min_value: 500000,
        discount_amount: 200000,
        max_discount: 200000,
        scope_type: "ALL",
        eligible_subtotal: 2880000,
      },
    };

    renderCartSummary({ cart: cartWithSale10 });
    await user.click(screen.getByTestId("open-voucher-picker"));
    const drawer = await screen.findByTestId("voucher-picker-drawer");
    const saleCard = await within(drawer).findByTestId("voucher-card-SALE10");
    const appliedBtn = within(saleCard).getByRole("button", { name: /Đang dùng|Áp dụng mã SALE10/ });
    expect(appliedBtn).toBeDisabled();
    expect(appliedBtn).toHaveTextContent("Đang dùng");

    fireEvent.keyDown(drawer, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByTestId("voucher-picker-drawer")).not.toBeInTheDocument();
    });

    await user.click(screen.getByTestId("open-voucher-picker"));
    const reopened = await screen.findByTestId("voucher-picker-drawer");
    await user.click(within(reopened).getByRole("button", { name: "Đóng" }));
    await waitFor(() => {
      expect(screen.queryByTestId("voucher-picker-drawer")).not.toBeInTheDocument();
    });

    cleanup();
    renderCartSummary({
      vouchersLoader: () => ({
        ok: true,
        result: { subtotal: 0, applied_code: null, eligible: [], ineligible: [] },
      }),
    });
    await user.click(screen.getByTestId("open-voucher-picker"));
    const emptyDrawer = await screen.findByTestId("voucher-picker-drawer");
    expect(await within(emptyDrawer).findByTestId("voucher-picker-empty")).toHaveTextContent(
      "Chưa có voucher khả dụng",
    );

    cleanup();
    renderCartSummary({
      vouchersLoader: () => ({
        ok: false,
        status: 500,
        error: "Không thể tải danh sách voucher.",
      }),
    });
    await user.click(screen.getByTestId("open-voucher-picker"));
    const errDrawer = await screen.findByTestId("voucher-picker-drawer");
    expect(await within(errDrawer).findByRole("alert")).toHaveTextContent(
      "Không thể tải danh sách voucher.",
    );
  });
});
