import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps, ReactElement } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

import EditProfile from "~/routes/account.profile";
import Addresses from "~/routes/account.addresses";
import type { AuthUser } from "~/features/auth/api/auth.types";
import type { Address } from "~/features/address/api/address.types";

type ProfileProps = ComponentProps<typeof EditProfile>;
type AddressesProps = ComponentProps<typeof Addresses>;

const LONG_EMAIL = "nguyen.nhat.nam.201104@projectsale.vn";

const USER: AuthUser = {
  id: "u-1",
  email: LONG_EMAIL,
  full_name: "Nguyễn Nhật Nam",
  phone: "0901234567",
  role: "USER",
};

const DEFAULT_ADDRESS: Address = {
  id: "a-1",
  receiver_name: "Nguyễn Nhật Nam",
  receiver_phone: "0901234567",
  line: "128 Nguyễn Huệ",
  ward: "Phường Bến Nghé",
  district: "Quận 1",
  city: "TP. Hồ Chí Minh",
  is_default: true,
};

const PROFILE_LOADER = {
  profile: {
    id: "u-1",
    email: LONG_EMAIL,
    full_name: "Nguyễn Nhật Nam",
    phone: "0901234567",
    date_of_birth: null,
    gender: null,
    avatar_url: null,
  },
  unavailable: false,
  defaultAddress: DEFAULT_ADDRESS,
  savedCount: 3,
};

function renderAt(path: string, routePath: string, element: ReactElement) {
  const router = createMemoryRouter(
    [
      {
        id: "root",
        path: "/",
        loader: () => ({ user: USER, navCategories: [] }),
        HydrateFallback: () => null,
        children: [{ path: routePath, element }],
      },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

function renderProfile(actionData?: unknown) {
  return renderAt(
    "/account/profile",
    "account/profile",
    <EditProfile {...({ loaderData: PROFILE_LOADER, actionData } as unknown as ProfileProps)} />,
  );
}

afterEach(() => {
  cleanup();
});

describe("/account/profile v4 layout", () => {
  it("uses a Vietnamese title, an avatar band, two form columns and the real-data summary strip", async () => {
    renderProfile();

    expect(await screen.findByRole("heading", { level: 1, name: "Hồ sơ & Bảo mật" })).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toContain("Edit profile.");

    const nav = screen.getByRole("navigation", { name: "Điều hướng tài khoản" });
    const railEmail = within(nav).getByTestId("account-rail-email");
    expect(railEmail).toHaveAttribute("title", LONG_EMAIL);
    expect(within(nav).getByText("Nguyễn Nhật Nam")).toHaveAttribute("title", "Nguyễn Nhật Nam");

    expect(screen.getByRole("form", { name: "Ảnh đại diện" })).toBeInTheDocument();
    const personal = screen.getByTestId("profile-col-personal");
    const password = screen.getByTestId("profile-col-password");
    expect(within(personal).getByRole("button", { name: "Lưu thay đổi" })).toBeInTheDocument();
    expect(within(password).getByRole("button", { name: "Đổi mật khẩu" })).toBeInTheDocument();
    expect(within(personal).getByRole("group", { name: "Giới tính" })).toBeInTheDocument();

    const summary = screen.getByTestId("profile-summary");
    expect(within(summary).getByText(/128 Nguyễn Huệ, Phường Bến Nghé/)).toBeInTheDocument();
    expect(within(summary).getByText(/3 mẫu kính đang lưu/)).toBeInTheDocument();
    expect(within(summary).getByRole("link", { name: "Quản lý sổ địa chỉ →" })).toHaveAttribute(
      "href",
      "/account/addresses",
    );
  });

  it("shows a red alert banner and aria-invalid field for real action errors", async () => {
    renderProfile({
      intent: "password",
      error: "Mật khẩu hiện tại không đúng",
      fieldErrors: {},
    });

    const banner = await screen.findByRole("alert");
    expect(banner).toHaveTextContent("Mật khẩu hiện tại không đúng");
    expect(banner).toHaveClass("sp-alert", "sp-alert--error");

    cleanup();
    renderProfile({ intent: "profile", fieldErrors: { phone: "Số điện thoại không hợp lệ" } });
    const phone = await screen.findByLabelText("Số điện thoại");
    expect(phone).toHaveAttribute("aria-invalid", "true");
    expect(phone.closest(".sp-field")).toHaveClass("sp-field--error");
    expect(screen.getByRole("alert")).toHaveTextContent("Số điện thoại không hợp lệ");
  });

  it("renders a dismissible inline success notice instead of an effect-driven toast", async () => {
    renderProfile({ intent: "profile", ok: true, fieldErrors: {} });

    const notice = await screen.findByTestId("account-status-notice");
    expect(notice).toHaveAttribute("role", "status");
    expect(notice).toHaveTextContent("Đã lưu hồ sơ");

    fireEvent.click(within(notice).getByRole("button", { name: "Đóng thông báo" }));
    expect(screen.queryByTestId("account-status-notice")).toBeNull();
  });
});

describe("/account/addresses v4 layout", () => {
  function renderAddresses(path: string) {
    return renderAt(
      path,
      "account/addresses",
      <Addresses
        {...({
          loaderData: { addresses: [DEFAULT_ADDRESS], unavailable: false },
          actionData: undefined,
        } as unknown as AddressesProps)}
      />,
    );
  }

  it("uses a Vietnamese title and keeps the default address first", async () => {
    renderAddresses("/account/addresses");
    expect(await screen.findByRole("heading", { level: 1, name: "Địa chỉ giao hàng" })).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toContain("Addresses.");
    const grid = screen.getByTestId("address-grid");
    expect(grid.querySelector(".sp-addr--default")).not.toBeNull();
  });

  it("derives the notice from ?notice= and removes it from the URL when dismissed", async () => {
    const router = renderAddresses("/account/addresses?notice=default");
    const notice = await screen.findByTestId("account-status-notice");
    expect(notice).toHaveTextContent("Đã đặt làm địa chỉ mặc định");

    fireEvent.click(within(notice).getByRole("button", { name: "Đóng thông báo" }));
    await waitFor(() => expect(router.state.location.search).toBe(""));
    expect(screen.queryByTestId("account-status-notice")).toBeNull();
  });

  it("ignores unknown notice codes", async () => {
    renderAddresses("/account/addresses?notice=hacked");
    await screen.findByRole("heading", { level: 1, name: "Địa chỉ giao hàng" });
    expect(screen.queryByTestId("account-status-notice")).toBeNull();
  });
});
