import type { AdminCategoryNode } from "../api/category.types";

/** Cây danh mục chỉ cho phép tối đa 3 cấp (1 = gốc, 2 = con, 3 = cháu). */
export const MAX_CATEGORY_DEPTH = 3;

export type FlatCategoryRow = {
  readonly node: AdminCategoryNode;
  readonly depth: number;
  readonly hasChildren: boolean;
  readonly parentName: string | null;
};

/**
 * Trải phẳng cây danh mục theo thứ tự duyệt trước (pre-order) kèm `depth` để hiển thị thụt lề.
 */
export function flattenCategoryTree(
  nodes: ReadonlyArray<AdminCategoryNode>,
): FlatCategoryRow[] {
  const rows: FlatCategoryRow[] = [];

  function visit(
    list: ReadonlyArray<AdminCategoryNode>,
    level: number,
    parentName: string | null,
  ) {
    for (const node of list) {
      const depth = node.depth >= 1 ? node.depth : level;
      rows.push({
        node,
        depth,
        hasChildren: node.children.length > 0,
        parentName,
      });
      if (node.children.length > 0) {
        visit(node.children, depth + 1, node.name);
      }
    }
  }

  visit(nodes, 1, null);
  return rows;
}

/**
 * Thu thập id của `targetId` và toàn bộ con cháu của nó trong cây (để chặn chọn vòng lặp khi đổi cha).
 */
export function collectSelfAndDescendantIds(
  nodes: ReadonlyArray<AdminCategoryNode>,
  targetId: string,
): Set<string> {
  const excluded = new Set<string>();

  function collectSubtree(node: AdminCategoryNode) {
    excluded.add(node.id);
    for (const child of node.children) {
      collectSubtree(child);
    }
  }

  function findTarget(list: ReadonlyArray<AdminCategoryNode>): boolean {
    for (const node of list) {
      if (node.id === targetId) {
        collectSubtree(node);
        return true;
      }
      if (node.children.length > 0 && findTarget(node.children)) {
        return true;
      }
    }
    return false;
  }

  findTarget(nodes);
  return excluded;
}

/**
 * Dựng danh sách lựa chọn danh mục cha:
 * - Chỉ giữ nút có `depth < 3` (cấp 3 không thể có con).
 * - Khi sửa (`editingId`), loại chính nó và toàn bộ con cháu của nó.
 */
export function getAvailableParentOptions(
  nodes: ReadonlyArray<AdminCategoryNode>,
  editingId?: string | null,
): FlatCategoryRow[] {
  const excludedIds = editingId
    ? collectSelfAndDescendantIds(nodes, editingId)
    : null;

  return flattenCategoryTree(nodes).filter((row) => {
    if (row.depth >= MAX_CATEGORY_DEPTH) return false;
    if (excludedIds && excludedIds.has(row.node.id)) return false;
    return true;
  });
}

/** Nhãn hiển thị trong select danh mục cha: cấp 1 giữ nguyên tên, cấp 2 thụt lề nhẹ. */
export function formatParentOptionLabel(row: FlatCategoryRow): string {
  if (row.depth <= 1) return row.node.name;
  return `${"— ".repeat(row.depth - 1)}${row.node.name}`;
}
