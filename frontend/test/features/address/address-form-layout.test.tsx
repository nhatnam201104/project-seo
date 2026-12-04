import { cleanup, render, screen, within } from "@testing-library/react";
import type { ComponentProps, ReactElement } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.API_BASE_URL = "http://localhost:8081/api/v1";
  process.env.SESSION_SECRET = "test-session-secret-at-least-32-characters";
});

vi.mock("~/features/address/api/vn-units", () => ({
  fetchProvinces: vi.fn(async () => [{ code: 79, name: "Thành phố Hồ Chí Minh" }]),
  fetchDistricts: vi.fn(async () => [{ code: 760, name: "Quận 1" }]),
  fetchWards: vi.fn(async () => [{ code: 26734, name: "Phường Bến Nghé" }]),
}));

import NewAddress from "~/routes/account.addresses.new";
import EditAddress from "~/routes/account.addresses.$id";
import type { Address } from "~/features/address/api/address.types";

const ADDRESS: Address = {
  id: "a-1",
  receiver_name: "Nguyễn Nhật Nam",
  receiver_phone: "0901234567",
  line: "128 Nguyễn Huệ",
  ward: "Phường Bến Nghé",
  district: "Quận 1",
  city: "Thành phố Hồ Chí Minh",
  is_default: true,
};

function renderRoute(element: ReactElement) {
  const router = createMemoryRouter(
    [
      {
        id: "root",
        path: "/",
        loader: () => ({ user: null, navCategories: [] }),
        HydrateFallback: () => null,
        children: [{ path: "account/addresses/x", element }],
      },
    ],
    { initialEntries: ["/account/addresses/x"] },
  );
  render(<RouterProvider router={router} />);
}

afterEach(() => cleanup());

const cases = [
  {
    title: "Thêm địa chỉ",
    submit: "Lưu địa chỉ",
    element: <NewAddress {...({ actionData: undefined } as unknown as ComponentProps<typeof NewAddress>)} />,
  },
  {
    title: "Sửa địa chỉ",
    submit: "Lưu thay đổi",
    element: (
      <EditAddress
        {...({ loaderData: { address: ADDRESS }, actionData: undefined } as unknown as ComponentProps<typeof EditAddress>)}
      />
    ),
  },
];

describe("address create/edit layout", () => {
  it.each(cases)("$title: Vietnamese title, two form columns, footer row and no inline spacer", async ({ title, submit, element }) => {
    renderRoute(element);

    expect(await screen.findByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    const form = screen.getByTestId("address-form");
    expect(form).toHaveClass("addr-form");
    expect(form).not.toHaveClass("sp-form");

    const receiver = within(form).getByTestId("address-col-receiver");
    const location = within(form).getByTestId("address-col-location");
    expect(within(receiver).getByRole("heading", { level: 2, name: "Người nhận" })).toBeInTheDocument();
    expect(within(location).getByRole("heading", { level: 2, name: "Địa chỉ" })).toBeInTheDocument();
    expect(within(receiver).getByLabelText(/Tên người nhận/)).toBeInTheDocument();
    expect(within(location).getByLabelText(/Số nhà, tên đường/)).toBeInTheDocument();

    const foot = within(form).getByTestId("address-form-foot");
    expect(within(foot).getByRole("checkbox", { name: "Đặt làm địa chỉ mặc định" })).toBeInTheDocument();
    expect(within(foot).getByRole("link", { name: "Hủy" })).toHaveAttribute("href", "/account/addresses");
    expect(within(foot).getByRole("button", { name: submit })).toBeInTheDocument();

    const main = form.closest(".sp-account__main")!;
    expect(main.lastElementChild).toBe(form);
    expect(main.querySelectorAll("[style]")).toHaveLength(0);
  });
});
