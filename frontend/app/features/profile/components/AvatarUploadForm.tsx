import { useState, type ChangeEvent } from "react";
import { Form } from "react-router";

const AVATAR_ACCEPT = "image/jpeg,image/png,image/webp";

type Picked = { file: File; preview: string | null };

type Props = {
  avatarUrl: string | null;
  initials: string;
  displayName: string;
  email: string;
  error?: string;
  busy: boolean;
};

export function AvatarUploadForm({ avatarUrl, initials, displayName, email, error, busy }: Props) {
  const [picked, setPicked] = useState<Picked | null>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) {
      setPicked(null);
      return;
    }
    setPicked({ file, preview: null });
    const reader = new FileReader();
    reader.onload = () => {
      const preview = typeof reader.result === "string" ? reader.result : null;
      setPicked((current) => (current?.file === file ? { file, preview } : current));
    };
    reader.readAsDataURL(file);
  };

  const previewSrc = picked?.preview ?? avatarUrl;

  return (
    <Form method="post" encType="multipart/form-data" className="prof-ava-band" aria-label="Ảnh đại diện">
      <input type="hidden" name="intent" value="avatar" />
      <div className="prof-ava-band__left">
        <div className="prof-ava-big">
          {previewSrc ? <img src={previewSrc} alt={picked?.preview ? "Xem trước ảnh đại diện" : "Ảnh đại diện"} /> : initials}
        </div>
        <div className="acct-kv">
          <strong>{displayName}</strong>
          <span>{email} · JPG, PNG hoặc WEBP (tối đa 2 MB)</span>
          {error ? <p className="sp-field__msg sp-field__msg--error" role="alert">{error}</p> : null}
        </div>
      </div>
      <div className="acct-acts prof-ava-band__acts">
        <input
          id="avatar-file"
          className="prof-ava-band__file"
          type="file"
          name="avatar"
          accept={AVATAR_ACCEPT}
          aria-invalid={Boolean(error)}
          aria-describedby="avatar-file-name"
          disabled={busy}
          onChange={handleChange}
          data-testid="avatar-file-input"
        />
        <label htmlFor="avatar-file" className="sp-btn sp-btn--sm sp-btn--ghost prof-ava-band__pick" data-testid="avatar-pick">
          Chọn ảnh
        </label>
        <span id="avatar-file-name" className="prof-ava-band__name" data-testid="avatar-file-name" title={picked?.file.name} aria-live="polite">
          {picked ? picked.file.name : "Chưa chọn ảnh"}
        </span>
        <button className="sp-btn sp-btn--sm" type="submit" disabled={busy}>{busy ? "Đang tải…" : "Đổi ảnh"}</button>
      </div>
    </Form>
  );
}
