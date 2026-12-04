import { expect, test } from "@playwright/test";

const adminEmail = process.env.E2E_ADMIN_EMAIL;
const adminPassword = process.env.E2E_ADMIN_PASSWORD;
const memberEmail = process.env.E2E_ACCOUNT_EMAIL;
const memberPassword = process.env.E2E_ACCOUNT_PASSWORD;

test.describe("Voucher system E2E (issue #87)", () => {
  test("TT-1: Admin creates scoped percentage voucher, member saves to wallet, applies in cart drawer, auto-removes below min", async ({
    browser,
  }) => {
    test.skip(
      !adminEmail || !adminPassword || !memberEmail || !memberPassword,
      "Cần E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD, E2E_ACCOUNT_EMAIL và E2E_ACCOUNT_PASSWORD để chạy E2E.",
    );

    const code = `TITAN${Date.now().toString().slice(-6)}`;
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();

    await adminPage.goto("/login");
    await adminPage.getByLabel("Email", { exact: true }).fill(adminEmail!);
    await adminPage.getByLabel("Mật khẩu", { exact: true }).fill(adminPassword!);
    await adminPage.getByRole("button", { name: "LOGIN", exact: true }).click();
    await expect(adminPage).not.toHaveURL(/\/login/);

    await adminPage.goto("/admin/promotions");
    await expect(
      adminPage.getByRole("heading", { level: 1, name: "Khuyến mãi & Voucher" }),
    ).toBeVisible();

    await adminPage.getByRole("button", { name: "Tạo mã" }).click();
    const drawer = adminPage.getByRole("dialog", { name: "Tạo voucher mới" });
    await drawer.getByLabel(/Mã voucher/).fill(code);
    await drawer.getByLabel(/Tên chiến dịch/).fill(`E2E ${code}`);
    await drawer.getByLabel(/Loại giảm/).selectOption("PERCENT");
    await drawer.getByLabel(/Giá trị giảm/).fill("15");
    await drawer.getByLabel(/Giảm tối đa/).fill("200000");
    await drawer.getByLabel(/Đơn tối thiểu/).fill("1500000");
    await drawer.getByLabel(/Bắt đầu/).fill("2026-01-01T00:00");
    await drawer.getByLabel(/Kết thúc/).fill("2099-12-31T23:59");
    await drawer.getByLabel(/Phạm vi áp dụng/).selectOption("CATEGORY");
    await drawer.getByLabel("Gọng kính").check();
    await drawer.getByRole("button", { name: "Lưu mã" }).click();

    await expect(adminPage.getByTestId(`promotion-row-${code}`)).toBeVisible();
    await adminContext.close();

    const memberContext = await browser.newContext();
    const memberPage = await memberContext.newPage();
    await memberPage.goto("/login");
    await memberPage.getByLabel("Email", { exact: true }).fill(memberEmail!);
    await memberPage.getByLabel("Mật khẩu", { exact: true }).fill(memberPassword!);
    await memberPage.getByRole("button", { name: "LOGIN", exact: true }).click();
    await expect(memberPage).not.toHaveURL(/\/login/);

    await memberPage.goto("/account?tab=vouchers");
    const discoverCard = memberPage.getByTestId(`discover-voucher-${code}`);
    await expect(discoverCard).toBeVisible();
    await discoverCard.getByRole("button", { name: `Lưu mã ${code}` }).click();
    await expect(memberPage.getByTestId(`wallet-voucher-${code}`)).toBeVisible();

    await memberPage.goto("/products/gong-kinh-tron-acetate-titanium");
    const stepper = memberPage.getByRole("group", { name: "Số lượng" });
    await stepper.getByRole("button", { name: "Tăng số lượng" }).click();
    await memberPage.getByRole("button", { name: "Thêm vào giỏ hàng" }).click();

    await memberPage.goto("/cart");
    await memberPage.getByTestId("open-voucher-picker").click();
    const picker = memberPage.getByTestId("voucher-picker-drawer");
    await expect(picker).toBeVisible();
    await picker.getByRole("button", { name: `Áp dụng mã ${code}` }).click();
    await expect(picker).toBeHidden();
    await expect(memberPage.getByText(code)).toBeVisible();

    await memberPage.getByRole("button", { name: "Giảm số lượng" }).first().click();
    await expect(memberPage.getByText(new RegExp(`Mã ${code} đã được tự động gỡ`))).toBeVisible();
    await memberContext.close();
  });

  test("TT-2: PRIVATE voucher VIP200 is hidden from discover/picker yet works via manual entry in /cart", async ({
    page,
  }) => {
    test.skip(
      !memberEmail || !memberPassword,
      "Cần E2E_ACCOUNT_EMAIL và E2E_ACCOUNT_PASSWORD để chạy E2E.",
    );

    await page.goto("/products/gong-kinh-tron-acetate-titanium");
    await page.getByRole("button", { name: "Thêm vào giỏ hàng" }).click();

    await page.goto("/cart");
    await page.getByTestId("open-voucher-picker").click();
    const picker = page.getByTestId("voucher-picker-drawer");
    await expect(picker).toBeVisible();
    await expect(picker.getByTestId("voucher-card-VIP200")).toHaveCount(0);

    await picker.getByLabel("Nhập mã bí mật").fill("VIP200");
    await picker.getByRole("button", { name: "Áp dụng" }).last().click();
    await expect(picker).toBeHidden();
    await expect(page.getByText("VIP200")).toBeVisible();
  });
});
