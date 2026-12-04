import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

const getAuthMock = vi.hoisted(() => vi.fn());
const createPublicServerApiMock = vi.hoisted(() => vi.fn());

vi.mock("~/lib/auth.server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("~/lib/auth.server")>();
  return {
    ...actual,
    getAuth: getAuthMock,
    requireUser: vi.fn(async () => getAuthMock()),
  };
});

vi.mock("~/lib/http.server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("~/lib/http.server")>();
  return {
    ...actual,
    createPublicServerApi: createPublicServerApiMock,
  };
});

import * as addressApi from "~/features/address/api/address.api";
import type { AuthUser } from "~/features/auth/api/auth.types";
import * as cartApi from "~/features/cart/api/cart.api";
import { CartProvider } from "~/features/cart/context/CartProvider";
import type { VoucherCard, WalletVoucher } from "~/features/voucher/api/voucher.types";
import AccountRoute, { loader as accountLoader } from "~/routes/account";
import {
  action as apiVouchersAction,
  loader as apiVouchersLoader,
} from "~/routes/api.vouchers";

type AccountProps = ComponentProps<typeof AccountRoute>;
type AccountLoaderData = AccountProps["loaderData"];

const SAMPLE_USER: AuthUser = {
  id: "u-1",
  email: "member@projectsale.vn",
  full_name: "Nguyễn Minh Anh",
  phone: "0901234567",
  role: "USER",
};

const SALE10_ID = "eeeeeeee-eeee-4eee-8eee-000000000001";
const WELCOME100_ID = "eeeeeeee-eeee-4eee-8eee-000000000002";

const WALLET_SALE10: WalletVoucher = {
  id: SALE10_ID,
  code: "SALE10",
  name: "Giảm 10% toàn sàn",
  description: null,
  type: "PERCENT",
  value: 10,
  max_discount: 200000,
  min_value: 500000,
  scope_type: "ALL",
  scope_label: "Toàn sàn",
  start_at: "2026-01-01T00:00:00Z",
  end_at: "2026-12-31T16:59:59Z",
  usage_remaining: 486,
  per_user_limit: 1,
  saved: true,
  saved_at: "2026-12-01T10:00:00Z",
  wallet_status: "USABLE",
  expiring_soon: false,
  user_used_count: 0,
  remaining_user_uses: 1,
};

const PUBLIC_VOUCHERS: VoucherCard[] = [
  {
    id: SALE10_ID,
    code: "SALE10",
    name: "Giảm 10% toàn sàn",
    description: null,
    type: "PERCENT",
    value: 10,
    max_discount: 200000,
    min_value: 500000,
    scope_type: "ALL",
    scope_label: "Toàn sàn",
    start_at: "2026-01-01T00:00:00Z",
    end_at: "2026-12-31T16:59:59Z",
    usage_remaining: 486,
    per_user_limit: 1,
    saved: true,
  },
  {
    id: WELCOME100_ID,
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
    end_at: "2026-12-31T16:59:59Z",
    usage_remaining: null,
    per_user_limit: null,
    saved: false,
  },
];

function createMockClient() {
  return {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  };
}

function renderAccountVouchers(options?: {
  initialEntry?: string;
  loaderData?: AccountLoaderData;
  apiVouchersAction?: (args: { request: Request }) => Promise<unknown> | unknown;
}) {
  const loaderData: AccountLoaderData = options?.loaderData ?? {
    me: SAMPLE_USER,
    defaultAddress: null,
    addressCount: 0,
    savedItems: [],
    wallet: [WALLET_SALE10],
    publicVouchers: PUBLIC_VOUCHERS,
    vouchersError: null,
  };

  const router = createMemoryRouter(
    [
      {
        id: "root",
        path: "/",
        loader: () => ({ user: SAMPLE_USER, navCategories: [] }),
        HydrateFallback: () => null,
        children: [
          {
            path: "account",
            element: (
              <CartProvider isAuthenticated initialSavedItems={[]}>
                <AccountRoute
                  {...({ loaderData } as unknown as AccountProps)}
                />
              </CartProvider>
            ),
          },
          {
            path: "api/vouchers",
            action:
              options?.apiVouchersAction ??
              (async ({ request }) => {
                const form = await request.formData();
                const intent = String(form.get("intent") ?? "");
                return {
                  ok: true,
                  intent: intent === "unsave" ? "unsave" : "save",
                  item: intent === "save" ? WALLET_SALE10 : null,
                };
              }),
          },
          {
            path: "cart",
            element: <div>Cart Page</div>,
          },
        ],
      },
    ],
    { initialEntries: [options?.initialEntry ?? "/account?tab=vouchers"] },
  );

  render(<RouterProvider router={router} />);
  return { router };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("BFF /api/vouchers & /account loader", () => {
  it("loads eligible vouchers for guest/member and forwards save/unsave for member while blocking guest", async () => {
    const publicClient = createMockClient();
    publicClient.get.mockResolvedValue({
      data: {
        error: null,
        data: { subtotal: 0, applied_code: null, eligible: [], ineligible: [] },
        pagination: null,
      },
    });
    createPublicServerApiMock.mockReturnValue(publicClient);
    getAuthMock.mockResolvedValue({
      isAuthenticated: false,
      user: null,
      client: publicClient,
      commit: vi.fn(async () => null),
    });

    const eligibleRes = (await apiVouchersLoader({
      request: new Request("http://localhost:3000/api/vouchers?view=eligible"),
      params: {},
      context: {} as never,
    } as never)) as unknown as { data: { ok: boolean; result: { subtotal: number } } };

    expect(eligibleRes.data.ok).toBe(true);
    expect(publicClient.get).toHaveBeenCalledWith("/vouchers/eligible", expect.anything());

    const guestSaveForm = new FormData();
    guestSaveForm.set("intent", "save");
    guestSaveForm.set("voucherId", SALE10_ID);
    const guestSaveRes = (await apiVouchersAction({
      request: new Request("http://localhost:3000/api/vouchers", {
        method: "POST",
        body: guestSaveForm,
      }),
      params: {},
      context: {} as never,
    } as never)) as unknown as { data: { ok: boolean; status: number; error: string }; init: { status: number } };

    expect(guestSaveRes.init.status).toBe(401);
    expect(guestSaveRes.data).toMatchObject({
      ok: false,
      status: 401,
      error: "Vui lòng đăng nhập để lưu voucher.",
    });

    const memberClient = createMockClient();
    memberClient.post.mockResolvedValue({
      data: { error: null, data: WALLET_SALE10, pagination: null },
    });
    memberClient.delete.mockResolvedValue({
      data: { error: null, data: null, pagination: null },
    });
    getAuthMock.mockResolvedValue({
      isAuthenticated: true,
      user: SAMPLE_USER,
      client: memberClient,
      commit: vi.fn(async () => null),
    });

    const saveForm = new FormData();
    saveForm.set("intent", "save");
    saveForm.set("voucherId", SALE10_ID);
    const saveRes = (await apiVouchersAction({
      request: new Request("http://localhost:3000/api/vouchers", {
        method: "POST",
        body: saveForm,
      }),
      params: {},
      context: {} as never,
    } as never)) as unknown as { data: { ok: boolean; intent: string; item: WalletVoucher } };

    expect(saveRes.data).toMatchObject({ ok: true, intent: "save", item: WALLET_SALE10 });
    expect(memberClient.post).toHaveBeenCalledWith(
      `/vouchers/${SALE10_ID}/save`,
      undefined,
      expect.anything(),
    );

    const unsaveForm = new FormData();
    unsaveForm.set("intent", "unsave");
    unsaveForm.set("voucherId", SALE10_ID);
    const unsaveRes = (await apiVouchersAction({
      request: new Request("http://localhost:3000/api/vouchers", {
        method: "POST",
        body: unsaveForm,
      }),
      params: {},
      context: {} as never,
    } as never)) as unknown as { data: { ok: boolean; intent: string; item: null } };

    expect(unsaveRes.data).toMatchObject({ ok: true, intent: "unsave", item: null });
    expect(memberClient.delete).toHaveBeenCalledWith(
      `/vouchers/${SALE10_ID}/save`,
      expect.anything(),
    );
  });

  it("loads wallet and publicVouchers in accountLoader and fails soft with vouchersError", async () => {
    const memberClient = createMockClient();
    getAuthMock.mockResolvedValue({
      isAuthenticated: true,
      user: SAMPLE_USER,
      client: memberClient,
      commit: vi.fn(async () => null),
    });
    vi.spyOn(addressApi, "listAddresses").mockResolvedValue([]);
    vi.spyOn(cartApi, "getSavedItems").mockResolvedValue([]);
    memberClient.get.mockImplementation(async (url: string) => {
      if (url === "/vouchers/wallet") {
        return { data: { error: null, data: [WALLET_SALE10], pagination: null } };
      }
      if (url === "/vouchers/public") {
        return { data: { error: null, data: PUBLIC_VOUCHERS, pagination: null } };
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    const okRes = (await accountLoader({
      request: new Request("http://localhost:3000/account?tab=vouchers"),
      params: {},
      context: {} as never,
    } as never)) as unknown as { data: AccountLoaderData };

    expect(okRes.data.wallet).toHaveLength(1);
    expect(okRes.data.publicVouchers).toHaveLength(2);
    expect(okRes.data.vouchersError).toBeNull();

    memberClient.get.mockRejectedValue({ status: 500, message: "Không tải được ví ưu đãi" });
    const failSoftRes = (await accountLoader({
      request: new Request("http://localhost:3000/account?tab=vouchers"),
      params: {},
      context: {} as never,
    } as never)) as unknown as { data: AccountLoaderData };

    expect(failSoftRes.data.wallet).toEqual([]);
    expect(failSoftRes.data.publicVouchers).toEqual([]);
    expect(failSoftRes.data.vouchersError).toBeTruthy();
  });
});

describe("/account?tab=vouchers UI", () => {
  it("renders nav link order, panel headings, wallet actions, copy, save/unsave and SSR HTML without flicker", async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const submitted: Array<Record<string, string>> = [];
    renderAccountVouchers({
      apiVouchersAction: async ({ request }) => {
        const form = await request.formData();
        const entry = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
        submitted.push(entry);
        return {
          ok: true,
          intent: entry.intent === "unsave" ? "unsave" : "save",
          item: null,
        };
      },
    });

    const nav = await screen.findByRole("navigation", { name: "Điều hướng tài khoản" });
    const navLinks = within(nav).getAllByRole("link");
    const linkLabels = navLinks.map((el) => el.textContent?.trim());
    const savedIndex = linkLabels.indexOf("Đã lưu");
    const vouchersIndex = linkLabels.indexOf("Ví voucher");
    const addressesIndex = linkLabels.indexOf("Địa chỉ giao hàng");
    expect(vouchersIndex).toBeGreaterThan(savedIndex);
    expect(addressesIndex).toBeGreaterThan(vouchersIndex);

    const voucherNavLink = within(nav).getByRole("link", { name: "Ví voucher" });
    expect(voucherNavLink).toHaveAttribute("href", "/account?tab=vouchers");
    expect(voucherNavLink).toHaveAttribute("aria-current", "page");

    const panel = screen.getByTestId("account-vouchers-panel");
    expect(within(panel).getByRole("heading", { name: "Ví voucher" })).toBeInTheDocument();
    expect(
      within(panel).getByText("Quản lý mã đã lưu và khám phá ưu đãi đang áp dụng."),
    ).toBeInTheDocument();

    const walletSection = within(panel).getByTestId("wallet-vouchers-section");
    expect(within(walletSection).getByText("Voucher của tôi (1)")).toBeInTheDocument();
    const walletCard = within(walletSection).getByTestId("wallet-voucher-SALE10");
    expect(walletCard).toHaveTextContent("Đơn từ 500k · Còn 1/1");

    const copyBtn = within(walletCard).getByRole("button", { name: "Sao chép mã SALE10" });
    await user.click(copyBtn);
    expect(writeTextMock).toHaveBeenCalledWith("SALE10");
    expect(await within(walletCard).findByText("Đã sao chép")).toBeInTheDocument();

    const useLink = within(walletCard).getByTestId("wallet-use-SALE10");
    expect(useLink).toHaveTextContent("Dùng ngay");
    expect(useLink).toHaveAttribute("href", "/cart");

    await user.click(within(walletCard).getByRole("button", { name: "Bỏ lưu SALE10" }));
    await waitFor(() =>
      expect(submitted).toContainEqual({
        intent: "unsave",
        voucherId: SALE10_ID,
      }),
    );

    const discoverSection = within(panel).getByTestId("discover-vouchers-section");
    expect(within(discoverSection).getByText("Khám phá ưu đãi công khai (2)")).toBeInTheDocument();
    const savedDiscoverCard = within(discoverSection).getByTestId("discover-voucher-SALE10");
    expect(within(savedDiscoverCard).getByRole("button", { name: /Đã lưu/ })).toBeDisabled();

    const unsavedDiscoverCard = within(discoverSection).getByTestId("discover-voucher-WELCOME100");
    await user.click(within(unsavedDiscoverCard).getByRole("button", { name: "Lưu mã WELCOME100" }));
    await waitFor(() =>
      expect(submitted).toContainEqual({
        intent: "save",
        voucherId: WELCOME100_ID,
      }),
    );

    cleanup();
    renderAccountVouchers({
      loaderData: {
        me: SAMPLE_USER,
        defaultAddress: null,
        addressCount: 0,
        savedItems: [],
        wallet: [],
        publicVouchers: [],
        vouchersError: "Không thể tải ví voucher lúc này.",
      },
    });
    expect(await screen.findByText("Bạn chưa lưu voucher nào.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Không thể tải ví voucher lúc này.");
  });

  it("renders wallet vouchers on initial SSR pass without client useEffect", () => {
    const loaderData: AccountLoaderData = {
      me: SAMPLE_USER,
      defaultAddress: null,
      addressCount: 0,
      savedItems: [],
      wallet: [WALLET_SALE10],
      publicVouchers: PUBLIC_VOUCHERS,
      vouchersError: null,
    };

    const router = createMemoryRouter(
      [
        {
          id: "root",
          path: "/",
          loader: () => ({ user: SAMPLE_USER, navCategories: [] }),
          children: [
            {
              path: "account",
              element: (
                <CartProvider isAuthenticated initialSavedItems={[]}>
                  <AccountRoute {...({ loaderData } as unknown as AccountProps)} />
                </CartProvider>
              ),
            },
          ],
        },
      ],
      { initialEntries: ["/account?tab=vouchers"] },
    );

    const html = renderToString(<RouterProvider router={router} />);
    expect(html).toContain("SALE10");
    expect(html).toContain("Voucher của tôi (1)");
  });
});
