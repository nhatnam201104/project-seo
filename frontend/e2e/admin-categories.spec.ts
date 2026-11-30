import { expect, test, type Page } from "@playwright/test";

const adminEmail = process.env.E2E_ADMIN_EMAIL;
const adminPassword = process.env.E2E_ADMIN_PASSWORD;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Nhịp nghỉ ngắn (<= 600ms) chỉ dành cho video quay lại dễ quan sát từng thao tác,
 * tuyệt đối không dùng để chờ đồng bộ trạng thái UI.
 */
async function pauseForVideo(page: Page) {
  await page.waitForTimeout(500);
}

test.describe("Admin categories CRUD (issue #24)", () => {
  test("đăng nhập admin, tạo gốc/con, sửa con, bị chặn xóa gốc còn con, rồi xóa sạch", async ({
    page,
  }) => {
    test.skip(
      !adminEmail || !adminPassword,
      "Cần thiết lập E2E_ADMIN_EMAIL và E2E_ADMIN_PASSWORD để chạy e2e trên local stack.",
    );

    const stamp = Date.now();
    const rootName = `Kính cận E2E ${stamp}`;
    const childName = `Gọng titan E2E ${stamp}`;
    const updatedChildName = `Gọng titan E2E ${stamp} ẩn`;

    const rowPattern = (name: string) => new RegExp(escapeRegExp(name));

    // 1. Đăng nhập qua trang login
    await page.goto("/login");
    await page.getByLabel("Email", { exact: true }).fill(adminEmail!);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(adminPassword!);
    await page.getByRole("button", { name: "LOGIN", exact: true }).click();
    await expect(page).not.toHaveURL(/\/login/);
    await pauseForVideo(page);

    // 2. Vào /admin/categories
    await page.goto("/admin/categories");
    await expect(
      page.getByRole("heading", { name: "Quản lý danh mục", exact: true }),
    ).toBeVisible();
    await pauseForVideo(page);

    // 3. Tạo danh mục gốc "Kính cận E2E <timestamp>"
    await page.getByRole("button", { name: /Thêm danh mục/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Tên danh mục", { exact: true }).fill(rootName);
    await dialog.getByLabel("Thứ tự hiển thị", { exact: true }).fill("10");
    await dialog
      .getByLabel("Trạng thái", { exact: true })
      .selectOption({ label: "Đang hiển thị" });
    await dialog.getByRole("button", { name: "Tạo danh mục", exact: true }).click();

    await expect(dialog).toBeHidden();
    const rootRow = page.getByRole("row", { name: rowPattern(rootName) });
    await expect(rootRow).toBeVisible();
    await pauseForVideo(page);

    // 4. Tạo danh mục con dưới gốc
    await page.getByRole("button", { name: /Thêm danh mục/ }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Tên danh mục", { exact: true }).fill(childName);
    await dialog
      .getByLabel("Danh mục cha", { exact: true })
      .selectOption({ label: rootName });
    await dialog.getByLabel("Thứ tự hiển thị", { exact: true }).fill("1");
    await dialog
      .getByLabel("Trạng thái", { exact: true })
      .selectOption({ label: "Đang hiển thị" });
    await dialog.getByRole("button", { name: "Tạo danh mục", exact: true }).click();

    await expect(dialog).toBeHidden();
    const childRow = page.getByRole("row", { name: rowPattern(childName) });
    await expect(childRow).toBeVisible();
    await pauseForVideo(page);

    // 5. Sửa con: đổi tên, thứ tự, trạng thái "Đã ẩn"
    await childRow.getByRole("button", { name: "Sửa", exact: true }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Tên danh mục", { exact: true }).fill(updatedChildName);
    await dialog.getByLabel("Thứ tự hiển thị", { exact: true }).fill("5");
    await dialog
      .getByLabel("Trạng thái", { exact: true })
      .selectOption({ label: "Đang ẩn" });
    await dialog.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();

    await expect(dialog).toBeHidden();
    const updatedChildRow = page.getByRole("row", {
      name: rowPattern(updatedChildName),
    });
    await expect(updatedChildRow).toBeVisible();
    await expect(updatedChildRow).toContainText("Đang ẩn");
    await expect(updatedChildRow).toContainText("5");
    await pauseForVideo(page);

    // 6. Thử xóa gốc, phải thấy lỗi "còn danh mục con" từ backend (409)
    await rootRow.getByRole("button", { name: "Xóa", exact: true }).click();
    const confirmRegion = page.getByRole("region", {
      name: "Xác nhận xóa danh mục",
      exact: true,
    });
    await expect(confirmRegion).toBeVisible();
    await confirmRegion
      .getByRole("button", { name: "Xác nhận xóa", exact: true })
      .click();

    await expect(page.getByRole("alert")).toContainText(/còn danh mục con/i);
    await pauseForVideo(page);

    // 7. Xóa con trước, rồi xóa gốc
    await updatedChildRow.getByRole("button", { name: "Xóa", exact: true }).click();
    await expect(confirmRegion).toBeVisible();
    await confirmRegion
      .getByRole("button", { name: "Xác nhận xóa", exact: true })
      .click();
    await expect(updatedChildRow).toHaveCount(0);
    await pauseForVideo(page);

    await rootRow.getByRole("button", { name: "Xóa", exact: true }).click();
    await expect(confirmRegion).toBeVisible();
    await confirmRegion
      .getByRole("button", { name: "Xác nhận xóa", exact: true })
      .click();
    await expect(rootRow).toHaveCount(0);
    await pauseForVideo(page);

    // 8. Kiểm tra bảng không còn 2 dòng đã tạo
    await expect(page.getByRole("row", { name: rowPattern(rootName) })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("row", { name: rowPattern(updatedChildName) }),
    ).toHaveCount(0);
  });
});
