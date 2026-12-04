import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { AvatarUploadForm } from "~/features/profile/components/AvatarUploadForm";

type FormProps = Parameters<typeof AvatarUploadForm>[0];

const BASE_PROPS: FormProps = {
  avatarUrl: null,
  initials: "NN",
  displayName: "Nguyễn Nhật Nam",
  email: "nam@example.vn",
  busy: false,
};

function renderForm(overrides: Partial<FormProps> = {}) {
  const router = createMemoryRouter(
    [{ path: "/", element: <AvatarUploadForm {...BASE_PROPS} {...overrides} /> }],
    { initialEntries: ["/"] },
  );
  render(<RouterProvider router={router} />);
  return within(screen.getByRole("form", { name: "Ảnh đại diện" }));
}

afterEach(() => cleanup());

describe("AvatarUploadForm", () => {
  it("renders a Vietnamese picker label tied to a visually-hidden file input with the original accept list", () => {
    const form = renderForm();
    const input = form.getByLabelText("Chọn ảnh");

    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveAttribute("name", "avatar");
    expect(input).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
    expect(input).toHaveClass("prof-ava-band__file");
    expect(input).toHaveAttribute("aria-describedby", "avatar-file-name");
    expect(form.getByTestId("avatar-pick").tagName).toBe("LABEL");
    expect(form.getByTestId("avatar-pick")).toHaveAttribute("for", input.id);
    expect(form.getByTestId("avatar-file-name")).toHaveTextContent("Chưa chọn ảnh");
    expect(form.getByRole("button", { name: "Đổi ảnh" })).toBeEnabled();
    expect(form.getByText("NN")).toBeInTheDocument();
  });

  it("shows the chosen file name and a preview, and resets when the selection is cleared", async () => {
    const form = renderForm();
    const input = form.getByLabelText("Chọn ảnh");
    const file = new File([new Uint8Array([137, 80, 78, 71])], "chan-dung.png", { type: "image/png" });

    fireEvent.change(input, { target: { files: [file] } });
    expect(form.getByTestId("avatar-file-name")).toHaveTextContent("chan-dung.png");
    await waitFor(() => expect(form.getByRole("img", { name: "Xem trước ảnh đại diện" })).toBeInTheDocument());

    fireEvent.change(input, { target: { files: [] } });
    expect(form.getByTestId("avatar-file-name")).toHaveTextContent("Chưa chọn ảnh");
    expect(form.queryByRole("img", { name: "Xem trước ảnh đại diện" })).toBeNull();
  });

  it("disables the picker and submit while uploading and marks the input invalid on errors", () => {
    const form = renderForm({ busy: true, error: "Ảnh vượt quá 2 MB." });
    const input = form.getByLabelText("Chọn ảnh");

    expect(input).toBeDisabled();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(form.getByRole("button", { name: "Đang tải…" })).toBeDisabled();
    expect(form.getByRole("alert")).toHaveTextContent("Ảnh vượt quá 2 MB.");
  });

  it("keeps showing the saved avatar when nothing is selected", () => {
    const form = renderForm({ avatarUrl: "/uploads/avatar.webp" });
    expect(form.getByRole("img", { name: "Ảnh đại diện" })).toHaveAttribute("src", "/uploads/avatar.webp");
  });
});
