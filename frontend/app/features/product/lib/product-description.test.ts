import { describe, expect, it } from "vitest";
import {
  descriptionAsPlainText,
  parseDescription,
  splitDescription,
} from "./product-description";

const TWO_PARAGRAPHS_WITH_LIST = `Đoạn mở đầu đủ dài.

Đoạn thứ hai.
- Điểm nổi bật thứ nhất
- Điểm nổi bật thứ hai`;

describe("parseDescription", () => {
  it("returns nothing for a missing description", () => {
    expect(parseDescription(null)).toEqual([]);
    expect(parseDescription("")).toEqual([]);
    expect(parseDescription("  \n\n  ")).toEqual([]);
  });

  it("splits paragraphs on blank lines and keeps list lines together", () => {
    expect(parseDescription(TWO_PARAGRAPHS_WITH_LIST)).toEqual([
      { kind: "paragraph", text: "Đoạn mở đầu đủ dài." },
      { kind: "paragraph", text: "Đoạn thứ hai." },
      {
        kind: "list",
        items: ["Điểm nổi bật thứ nhất", "Điểm nổi bật thứ hai"],
      },
    ]);
  });

  it("joins soft line breaks inside a paragraph and tolerates CRLF", () => {
    expect(parseDescription("Dòng một\r\nDòng hai\r\n\r\nDòng ba")).toEqual([
      { kind: "paragraph", text: "Dòng một Dòng hai" },
      { kind: "paragraph", text: "Dòng ba" },
    ]);
  });

  it("ignores empty list items", () => {
    expect(parseDescription("- \n- Có nội dung")).toEqual([
      { kind: "list", items: ["Có nội dung"] },
    ]);
  });
});

describe("splitDescription", () => {
  it("exposes the first block as the lead and the rest as hidden content", () => {
    const parts = splitDescription(TWO_PARAGRAPHS_WITH_LIST);
    expect(parts.lead).toEqual({
      kind: "paragraph",
      text: "Đoạn mở đầu đủ dài.",
    });
    expect(parts.more).toHaveLength(2);
    expect(parts.expandable).toBe(true);
  });

  it("is not expandable for a short single paragraph", () => {
    const parts = splitDescription("Một đoạn ngắn.");
    expect(parts.expandable).toBe(false);
    expect(parts.more).toEqual([]);
  });

  it("stays expandable for a single long paragraph that will be clamped", () => {
    const parts = splitDescription("x".repeat(400));
    expect(parts.expandable).toBe(true);
    expect(parts.more).toEqual([]);
  });

  it("handles a missing description", () => {
    expect(splitDescription(null)).toEqual({
      lead: null,
      more: [],
      expandable: false,
    });
  });
});

describe("descriptionAsPlainText", () => {
  it("flattens paragraphs and list items into one line", () => {
    expect(descriptionAsPlainText(TWO_PARAGRAPHS_WITH_LIST)).toBe(
      "Đoạn mở đầu đủ dài. Đoạn thứ hai. Điểm nổi bật thứ nhất Điểm nổi bật thứ hai",
    );
    expect(descriptionAsPlainText(null)).toBe("");
  });
});
