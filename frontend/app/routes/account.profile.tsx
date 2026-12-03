import { useState } from "react";
import { data, Form, Link, useNavigation } from "react-router";
import type { Route } from "./+types/account.profile";
import { requireUser } from "~/lib/auth.server";
import { actionErrorMessage, isEndpointMissing } from "~/lib/action-error.server";
import { AccountShell, PageHeading } from "~/components/store/AccountShell";
import { StatusNotice } from "~/components/store/StatusNotice";
import { UnderlineField } from "~/components/store/UnderlineField";
import * as addressApi from "~/features/address/api/address.api";
import type { Address } from "~/features/address/api/address.types";
import { fullAddress } from "~/features/address/lib/format";
import * as cartApi from "~/features/cart/api/cart.api";
import * as profileApi from "~/features/profile/api/profile.api";
import type { Gender, Profile } from "~/features/profile/api/profile.types";
import {
  changePasswordSchema,
  MIN_BIRTH_YEAR,
  todayIso,
  updateProfileSchema,
  validateAvatar,
  PASSWORD_MIN,
} from "~/features/profile/validation/profile.schema";
import { validationErrors } from "~/features/auth/validation/auth.schema";

export function meta(_: Route.MetaArgs) {
  return [{ title: "Hồ sơ & Bảo mật — ProjectSale" }];
}

type Intent = "profile" | "password" | "avatar";
type ActionData = { intent: Intent; ok?: boolean; error?: string; fieldErrors: Record<string, string> };

async function loadProfile(
  auth: Awaited<ReturnType<typeof requireUser>>,
  signal: AbortSignal,
): Promise<{ profile: Profile; unavailable: boolean }> {
  try {
    return { profile: await profileApi.getProfile(auth.client, signal), unavailable: false };
  } catch (error) {
    if (!isEndpointMissing(error)) throw error;
    return {
      unavailable: true,
      profile: {
        id: auth.user.id, email: auth.user.email, full_name: auth.user.full_name, phone: auth.user.phone,
        date_of_birth: null, gender: null, avatar_url: null,
      },
    };
  }
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const auth = await requireUser(request, context);
  const [{ profile, unavailable }, addresses, savedCount] = await Promise.all([
    loadProfile(auth, request.signal),
    addressApi.listAddresses(auth.client, request.signal).catch((): Address[] => []),
    cartApi
      .getSavedItems(auth.client, request.signal)
      .then((items) => items.length)
      .catch(() => 0),
  ]);
  const defaultAddress = addresses.find((a) => a.is_default) ?? addresses[0] ?? null;
  const setCookie = await auth.commit();
  return data(
    { profile, unavailable, defaultAddress, savedCount },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export async function action({ request, context }: Route.ActionArgs) {
  const auth = await requireUser(request, context);
  const form = await request.formData();
  const intent = String(form.get("intent")) as Intent;
  const respond = async (body: ActionData, status = 200) => {
    const setCookie = await auth.commit();
    return data(body, { status, headers: setCookie ? { "Set-Cookie": setCookie } : undefined });
  };

  try {
    if (intent === "profile") {
      const gender = String(form.get("gender") ?? "");
      const parsed = updateProfileSchema.safeParse({
        full_name: form.get("full_name") ?? "",
        phone: form.get("phone") ?? "",
        date_of_birth: form.get("date_of_birth") ?? "",
        gender: gender === "" ? null : gender,
      });
      if (!parsed.success) return respond({ intent, fieldErrors: validationErrors(parsed.error) }, 400);
      await profileApi.updateProfile(auth.client, parsed.data, request.signal);
      return respond({ intent, ok: true, fieldErrors: {} });
    }
    if (intent === "password") {
      const parsed = changePasswordSchema.safeParse({
        current_password: form.get("current_password") ?? "",
        new_password: form.get("new_password") ?? "",
        confirm_password: form.get("confirm_password") ?? "",
      });
      if (!parsed.success) return respond({ intent, fieldErrors: validationErrors(parsed.error) }, 400);
      await profileApi.changePassword(auth.client, { current_password: parsed.data.current_password, new_password: parsed.data.new_password }, request.signal);
      return respond({ intent, ok: true, fieldErrors: {} });
    }
    if (intent === "avatar") {
      const file = form.get("avatar");
      if (!(file instanceof File) || file.size === 0) return respond({ intent, fieldErrors: { avatar: "Vui lòng chọn ảnh." } }, 400);
      const problem = validateAvatar(file);
      if (problem) return respond({ intent, fieldErrors: { avatar: problem } }, 400);
      await profileApi.uploadAvatar(auth.client, file, request.signal);
      return respond({ intent, ok: true, fieldErrors: {} });
    }
    return respond({ intent, error: "Yêu cầu không hợp lệ.", fieldErrors: {} }, 400);
  } catch (error) {
    const { status, message } = actionErrorMessage(error);
    // 409: số điện thoại đã thuộc tài khoản khác → báo ngay tại ô nhập.
    if (intent === "profile" && status === 409) return respond({ intent, fieldErrors: { phone: message } }, status);
    return respond({ intent, error: message, fieldErrors: {} }, status);
  }
}

const GENDERS: { value: Gender; label: string }[] = [
  { value: "MALE", label: "Nam" },
  { value: "FEMALE", label: "Nữ" },
  { value: "OTHER", label: "Khác" },
];

const SUCCESS_MESSAGES: Record<Intent, string> = {
  profile: "Đã lưu hồ sơ",
  password: "Đã đổi mật khẩu",
  avatar: "Đã cập nhật ảnh đại diện",
};

function initials(name: string | null, email: string) {
  const source = name?.trim() || email;
  return source.split(/\s+/).slice(-2).map((p) => p[0]?.toUpperCase()).join("") || "?";
}

function ProfileSummary({ email, defaultAddress, savedCount }: { email: string; defaultAddress: Address | null; savedCount: number }) {
  return (
    <section className="prof-summary" aria-label="Tóm tắt tài khoản" data-testid="profile-summary">
      <div className="prof-summary__item">
        <h3>Trạng thái xác thực</h3>
        <p>{email} · Tài khoản đang hoạt động bình thường.</p>
      </div>
      <div className="prof-summary__item">
        <h3>Địa chỉ mặc định</h3>
        <p>{defaultAddress ? fullAddress(defaultAddress) : "Chưa có địa chỉ giao hàng — thêm để thanh toán nhanh hơn."}</p>
        <Link to="/account/addresses">Quản lý sổ địa chỉ →</Link>
      </div>
      <div className="prof-summary__item">
        <h3>Hoạt động mua sắm</h3>
        <p>0 đơn hàng gần đây · {savedCount} mẫu kính đang lưu xem sau.</p>
        <Link to="/account">Về tổng quan tài khoản →</Link>
      </div>
    </section>
  );
}

export default function EditProfile({ loaderData, actionData }: Route.ComponentProps) {
  const { profile, unavailable, defaultAddress, savedCount } = loaderData;
  const navigation = useNavigation();
  const busyIntent = navigation.state === "submitting" ? String(navigation.formData?.get("intent")) : null;
  const result = actionData as ActionData | undefined;
  const errorsFor = (intent: Intent) => (result?.intent === intent ? result.fieldErrors : {});
  const bannerFor = (intent: Intent) => (result?.intent === intent ? result : undefined);
  const profileBanner = bannerFor("profile");
  const passwordBanner = bannerFor("password");
  const avatarBanner = bannerFor("avatar");
  const [dismissedResult, setDismissedResult] = useState<ActionData | null>(null);
  const successNotice = result?.ok && result !== dismissedResult ? SUCCESS_MESSAGES[result.intent] : null;
  const avatarError = errorsFor("avatar").avatar ?? avatarBanner?.error;
  const displayName = profile.full_name?.trim() || profile.email;

  return (
    <AccountShell active="settings">
      <PageHeading back={{ to: "/account", label: "Về tổng quan" }} title="Hồ sơ & Bảo mật" lead="Cập nhật thông tin liên hệ hiển thị trên đơn hàng và quản lý mật khẩu đăng nhập." />
      {unavailable ? <p className="sp-alert sp-alert--error" role="status">Chưa tải được đầy đủ hồ sơ (ngày sinh, giới tính, ảnh). Bạn vẫn có thể xem thông tin cơ bản.</p> : null}
      {successNotice && result ? <StatusNotice message={successNotice} onDismiss={() => setDismissedResult(result)} /> : null}

      <Form method="post" encType="multipart/form-data" className="prof-ava-band" aria-label="Ảnh đại diện">
        <input type="hidden" name="intent" value="avatar" />
        <div className="prof-ava-band__left">
          <div className="prof-ava-big">{profile.avatar_url ? <img src={profile.avatar_url} alt="Ảnh đại diện" /> : initials(profile.full_name, profile.email)}</div>
          <div className="acct-kv">
            <strong>{displayName}</strong>
            <span>{profile.email} · JPG, PNG hoặc WEBP (tối đa 2 MB)</span>
            {avatarError ? <p className="sp-field__msg sp-field__msg--error" role="alert">{avatarError}</p> : null}
          </div>
        </div>
        <div className="acct-acts">
          <input className="prof-ava-band__file" type="file" name="avatar" accept="image/jpeg,image/png,image/webp" aria-label="Chọn ảnh đại diện" aria-invalid={Boolean(avatarError)} />
          <button className="sp-btn sp-btn--sm" type="submit" disabled={busyIntent === "avatar"}>{busyIntent === "avatar" ? "Đang tải…" : "Đổi ảnh"}</button>
        </div>
      </Form>

      <div className="prof-grid" data-testid="profile-grid">
        <section className="prof-col" aria-labelledby="personal-heading" data-testid="profile-col-personal">
          <Form method="post" className="prof-form" aria-busy={busyIntent === "profile"}>
            <input type="hidden" name="intent" value="profile" />
            <div className="acct-block__head"><h2 id="personal-heading">Thông tin cá nhân</h2></div>
            {profileBanner?.error ? <p className="sp-alert sp-alert--error" role="alert">{profileBanner.error}</p> : null}
            <div className="sp-form-grid">
              <UnderlineField label="Họ và tên" name="full_name" required defaultValue={profile.full_name ?? ""} autoComplete="name" hint="Tên hiển thị trên đơn hàng" error={errorsFor("profile").full_name} />
              <UnderlineField label="Email" name="email" type="email" defaultValue={profile.email} disabled hint="Email tài khoản cố định" />
              <UnderlineField label="Số điện thoại" name="phone" type="tel" defaultValue={profile.phone ?? ""} autoComplete="tel" hint="Dùng để xác nhận giao hàng" error={errorsFor("profile").phone} />
              <UnderlineField label="Ngày sinh" name="date_of_birth" type="date" defaultValue={profile.date_of_birth ?? ""} min={`${MIN_BIRTH_YEAR}-01-01`} max={todayIso()} autoComplete="bday" hint="Ưu đãi sinh nhật thành viên" error={errorsFor("profile").date_of_birth} />
            </div>
            <fieldset className="sp-field sp-fieldset">
              <legend>Giới tính</legend>
              <div className="sp-chips">
                {GENDERS.map((g) => (
                  <label key={g.value} className="sp-chip"><input type="radio" name="gender" value={g.value} defaultChecked={profile.gender === g.value} /><span>{g.label}</span></label>
                ))}
              </div>
            </fieldset>
            <div className="prof-foot">
              <small>Thay đổi áp dụng ngay cho các đơn hàng kế tiếp.</small>
              <button className="sp-btn" type="submit" data-testid="profile-submit" disabled={busyIntent === "profile"}>{busyIntent === "profile" ? "Đang lưu…" : "Lưu thay đổi"}</button>
            </div>
          </Form>
        </section>

        <section className="prof-col prof-col--right" id="password" aria-labelledby="password-heading" data-testid="profile-col-password">
          <Form method="post" key={passwordBanner?.ok ? "done" : "form"} className="prof-form" aria-busy={busyIntent === "password"}>
            <input type="hidden" name="intent" value="password" />
            <div className="acct-block__head"><h2 id="password-heading">Đổi mật khẩu</h2></div>
            {passwordBanner?.error ? <p className="sp-alert sp-alert--error" role="alert">{passwordBanner.error}</p> : null}
            <div className="prof-pw-fields">
              <UnderlineField label="Mật khẩu hiện tại" name="current_password" type="password" required autoComplete="current-password" hint="Nhập mật khẩu đang sử dụng" error={errorsFor("password").current_password} />
              <UnderlineField label="Mật khẩu mới" name="new_password" type="password" required autoComplete="new-password" placeholder="Nhập mật khẩu mới" hint={`Tối thiểu ${PASSWORD_MIN} ký tự, gồm chữ thường và chữ số`} error={errorsFor("password").new_password} />
              <UnderlineField label="Xác nhận mật khẩu mới" name="confirm_password" type="password" required autoComplete="new-password" hint="Trùng khớp với mật khẩu mới ở trên" error={errorsFor("password").confirm_password} />
            </div>
            <div className="prof-foot">
              <small>Khuyến nghị đổi mật khẩu định kỳ để bảo vệ tài khoản.</small>
              <button className="sp-btn sp-btn--ghost" type="submit" data-testid="password-submit" disabled={busyIntent === "password"}>{busyIntent === "password" ? "Đang lưu…" : "Đổi mật khẩu"}</button>
            </div>
          </Form>
        </section>
      </div>

      <ProfileSummary email={profile.email} defaultAddress={defaultAddress} savedCount={savedCount} />
    </AccountShell>
  );
}
