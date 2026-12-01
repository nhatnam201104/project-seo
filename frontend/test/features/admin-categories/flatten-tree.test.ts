import { describe, expect, it } from "vitest";
import type { AdminCategoryNode } from "~/features/admin-categories/api/category.types";
import {
  collectSelfAndDescendantIds,
  flattenCategoryTree,
  formatParentOptionLabel,
  getAvailableParentOptions,
} from "~/features/admin-categories/lib/flatten-tree";

function makeNode(
  id: string,
  name: string,
  depth: number,
  parentId: string | null = null,
  children: AdminCategoryNode[] = [],
): AdminCategoryNode {
  return {
    id,
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    image_url: null,
    parent_id: parentId,
    path: `/${id}/`,
    meta_title: null,
    meta_description: null,
    status: "ACTIVE",
    depth,
    product_count: 0,
    created_at: "2026-11-29T00:00:00Z",
    updated_at: null,
    children,
  };
}

const sampleTree: AdminCategoryNode[] = [
  makeNode("root-1", "Kính cận", 1, null, [
    makeNode("child-1", "Gọng titan", 2, "root-1", [
      makeNode("grand-1", "Gọng titan tròn", 3, "child-1"),
    ]),
    makeNode("child-2", "Gọng nhựa", 2, "root-1"),
  ]),
  makeNode("root-2", "Kính râm", 1, null, [
    makeNode("child-3", "Kính râm phân cực", 2, "root-2"),
  ]),
];

describe("flattenCategoryTree", () => {
  it("trải phẳng cây theo thứ tự pre-order kèm depth, hasChildren và parentName", () => {
    const rows = flattenCategoryTree(sampleTree);
    expect(
      rows.map((row) => ({
        id: row.node.id,
        depth: row.depth,
        hasChildren: row.hasChildren,
        parentName: row.parentName,
      })),
    ).toEqual([
      { id: "root-1", depth: 1, hasChildren: true, parentName: null },
      { id: "child-1", depth: 2, hasChildren: true, parentName: "Kính cận" },
      { id: "grand-1", depth: 3, hasChildren: false, parentName: "Gọng titan" },
      { id: "child-2", depth: 2, hasChildren: false, parentName: "Kính cận" },
      { id: "root-2", depth: 1, hasChildren: true, parentName: null },
      { id: "child-3", depth: 2, hasChildren: false, parentName: "Kính râm" },
    ]);
  });

  it("trả về mảng rỗng khi cây trống", () => {
    expect(flattenCategoryTree([])).toEqual([]);
  });
});

describe("collectSelfAndDescendantIds", () => {
  it("thu thập chính nút đó cùng toàn bộ con và cháu", () => {
    expect([...collectSelfAndDescendantIds(sampleTree, "root-1")].sort()).toEqual([
      "child-1",
      "child-2",
      "grand-1",
      "root-1",
    ]);
    expect([...collectSelfAndDescendantIds(sampleTree, "child-1")].sort()).toEqual([
      "child-1",
      "grand-1",
    ]);
    expect([...collectSelfAndDescendantIds(sampleTree, "unknown")]).toEqual([]);
  });
});

describe("getAvailableParentOptions", () => {
  it("khi tạo mới chỉ giữ các danh mục có depth < 3 (loại cấp 3)", () => {
    const options = getAvailableParentOptions(sampleTree);
    expect(options.map((o) => o.node.id)).toEqual([
      "root-1",
      "child-1",
      "child-2",
      "root-2",
      "child-3",
    ]);
    expect(options.some((o) => o.depth >= 3)).toBe(false);
  });

  it("khi sửa loại chính nó, toàn bộ con cháu và các nút cấp 3", () => {
    const forRoot1 = getAvailableParentOptions(sampleTree, "root-1");
    expect(forRoot1.map((o) => o.node.id)).toEqual(["root-2", "child-3"]);

    const forChild1 = getAvailableParentOptions(sampleTree, "child-1");
    expect(forChild1.map((o) => o.node.id)).toEqual([
      "root-1",
      "child-2",
      "root-2",
      "child-3",
    ]);
  });

  it("format nhãn select giữ nguyên tên cấp 1 và thụt lề cấp 2", () => {
    const options = getAvailableParentOptions(sampleTree);
    expect(formatParentOptionLabel(options[0]!)).toBe("Kính cận");
    expect(formatParentOptionLabel(options[1]!)).toBe("— Gọng titan");
  });
});
