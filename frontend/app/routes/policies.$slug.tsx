import { data, Link } from "react-router";
import type { Route } from "./+types/policies.$slug";
import {
  ALL_POLICY_PAGES,
  findPolicy,
  STORE_CONTACT,
  type PolicyPage,
} from "~/components/storefront/storefront-content";
import { resolveRequestOrigin } from "~/features/storefront-brands/lib/storefront-brand-query";

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData?.policy) {
    return [
      { title: "Không tìm thấy chính sách — ProjectSale" },
      { name: "robots", content: "noindex, follow" },
    ];
  }

  const { policy, origin } = loaderData;
  const title = `${policy.title} — ProjectSale`;
  const description =
    policy.description ??
    `${policy.title} chính thức tại ProjectSale Eyewear. Minh bạch quyền lợi, hỗ trợ nhanh chóng toàn quốc.`;
  const canonical = `${origin}/policies/${encodeURIComponent(policy.slug)}`;

  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
  ];
}

export function loader({ params, request }: Route.LoaderArgs) {
  const policy = findPolicy(params.slug);
  if (!policy) throw data(null, { status: 404 });
  const origin = resolveRequestOrigin(request);
  return {
    policy,
    index: ALL_POLICY_PAGES.indexOf(policy) + 1,
    origin,
  };
}

type PolicyShellProps = {
  kicker: string;
  title: string;
  notice: string;
  sections?: PolicyPage["sections"];
  links: readonly PolicyPage[];
};

function PolicyShell({
  kicker,
  title,
  notice,
  sections = [],
  links,
}: PolicyShellProps) {
  return (
    <section className="policy-page" aria-labelledby="policy-heading">
      <div className="policy-page__layout">
        <div className="policy-main">
          <p className="policy-main__kicker">{kicker}</p>
          <h1 id="policy-heading">{title}</h1>
          <p className="policy-main__notice">
            {notice} Cần hỗ trợ ngay, vui lòng liên hệ{" "}
            <a href={`mailto:${STORE_CONTACT.email}`}>{STORE_CONTACT.email}</a>{" "}
            hoặc hotline{" "}
            <a href={`tel:${STORE_CONTACT.phone.tel}`}>
              {STORE_CONTACT.phone.display}
            </a>
            .
          </p>
          {sections.length > 0 ? (
            <div className="policy-main__sections">
              {sections.map((section) => (
                <article key={section.heading} className="policy-section">
                  <h2>{section.heading}</h2>
                  <p>{section.body}</p>
                </article>
              ))}
            </div>
          ) : null}
        </div>
        <nav className="policy-nav" aria-label="Chính sách khác">
          <p>Chính sách &amp; Dịch vụ</p>
          <ul>
            {links.map((item) => (
              <li key={item.slug}>
                <Link to={`/policies/${item.slug}`}>{item.title}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}

export default function Policy({ loaderData }: Route.ComponentProps) {
  const { policy, index } = loaderData;

  return (
    <PolicyShell
      kicker={`${policy.kicker ?? "Chính sách"} · ${String(index).padStart(2, "0")}`}
      title={policy.title}
      notice={policy.description ?? "Thông tin chi tiết đang được cập nhật."}
      sections={policy.sections}
      links={ALL_POLICY_PAGES.filter((item) => item.slug !== policy.slug)}
    />
  );
}

export function ErrorBoundary() {
  return (
    <PolicyShell
      kicker="Chính sách · 404"
      title="Không tìm thấy chính sách"
      notice="Chính sách bạn tìm không tồn tại hoặc đã được đổi địa chỉ."
      links={ALL_POLICY_PAGES}
    />
  );
}
