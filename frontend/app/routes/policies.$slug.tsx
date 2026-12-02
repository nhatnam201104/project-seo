import { data, Link } from "react-router";
import type { Route } from "./+types/policies.$slug";
import {
  ALL_POLICY_PAGES,
  findPolicy,
  POLICY_PAGES,
  STORE_CONTACT,
  type PolicyPage,
} from "~/components/storefront/storefront-content";
import { resolveRequestOrigin } from "~/features/storefront-brands/lib/storefront-brand-query";

export function meta({ loaderData }: Route.MetaArgs) {
  const policy = loaderData?.policy;
  if (!policy) {
    return [
      { title: "Không tìm thấy chính sách — ProjectSale" },
      { name: "robots", content: "noindex, follow" },
    ];
  }
  const title = `${policy.title} — ProjectSale`;
  const description = policy.metaDescription;
  const origin = loaderData?.origin ?? "";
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
  summary?: string;
  sections?: PolicyPage["sections"];
  notice?: string;
  links: readonly PolicyPage[];
};

function PolicyShell({
  kicker,
  title,
  summary,
  sections = [],
  notice,
  links,
}: PolicyShellProps) {
  return (
    <section className="policy-page" aria-labelledby="policy-heading">
      <div className="policy-page__layout">
        <div className="policy-main">
          <p className="policy-main__kicker">{kicker}</p>
          <h1 id="policy-heading">{title}</h1>
          {summary ? <p className="policy-main__summary">{summary}</p> : null}
          {sections.length > 0 ? (
            <div className="policy-main__sections">
              {sections.map((section) => (
                <article key={section.heading} className="policy-section">
                  <h2>{section.heading}</h2>
                  {section.paragraphs.map((text) => (
                    <p key={text}>{text}</p>
                  ))}
                  {section.bullets && section.bullets.length > 0 ? (
                    <ul>
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  ) : null}
                </article>
              ))}
            </div>
          ) : null}
          <p className="policy-main__notice">
            {notice ? `${notice} ` : null}
            Cần hỗ trợ ngay, vui lòng liên hệ{" "}
            <a href={`mailto:${STORE_CONTACT.email}`}>{STORE_CONTACT.email}</a>{" "}
            hoặc hotline{" "}
            <a href={`tel:${STORE_CONTACT.phone.tel}`}>
              {STORE_CONTACT.phone.display}
            </a>
            .
          </p>
        </div>
        <nav className="policy-nav" aria-label="Chính sách khác">
          <p>CHÍNH SÁCH & DỊCH VỤ</p>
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
  const labelPrefix = policy.group === "service" ? "DỊCH VỤ" : "CHÍNH SÁCH";

  return (
    <PolicyShell
      kicker={`${labelPrefix} / ${String(index).padStart(2, "0")}`}
      title={policy.title}
      summary={policy.summary}
      sections={policy.sections}
      links={ALL_POLICY_PAGES.filter((item) => item.slug !== policy.slug)}
    />
  );
}

export function ErrorBoundary() {
  return (
    <PolicyShell
      kicker="CHÍNH SÁCH / 404"
      title="Không tìm thấy chính sách"
      notice="Chính sách bạn tìm không tồn tại hoặc đã được đổi địa chỉ."
      links={POLICY_PAGES}
    />
  );
}
