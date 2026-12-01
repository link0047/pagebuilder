// One line about what changed between two versions of a page, for the version history list:
// "Changed Hero text and 3 more". It looks at which sections were added, removed, replaced, reordered or edited and,
// for an edited section, which of its settings. It compares position by position, so it is a hint and not a full diff,
// but it never claims a change that did not happen.

type TreeNode = { name?: string; meta?: { label?: string }; children?: TreeNode[]; [key: string]: unknown };
type Root = { settings?: unknown; heading?: unknown; children?: TreeNode[] };

/** JSON with sorted keys. The saved copy comes back from Postgres in its own key order, so plain stringify would call every object changed. */
function stable(value: unknown): string {
  return JSON.stringify(value, (_key, inner) =>
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : inner,
  );
}

function words(text: string): string {
  return text.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").toLowerCase();
}

function label(node: TreeNode): string {
  const custom = node.meta?.label?.trim();
  if (custom) return custom;
  const readable = words(String(node.name ?? "section"));
  return readable.charAt(0).toUpperCase() + readable.slice(1);
}

// A setting called just "text" or "size" says little alone, so it is named with the one before it: "headings text".
const GENERIC = new Set(["text", "size", "color", "weight", "url", "href", "alt", "value", "label", "enabled", "mobile", "tablet", "desktop"]);

function pathLabel(path: string[]): string {
  const named = path.filter((part) => !/^\d+$/.test(part) && part !== "props" && part !== "data" && part !== "meta");
  const last = named[named.length - 1] ?? "settings";
  const previous = named[named.length - 2];
  return words(GENERIC.has(last) && previous ? `${previous} ${last}` : last);
}

/** The paths (as lists of keys) where two values differ, down to the first level that is not an object. */
function changedPaths(a: unknown, b: unknown, path: string[] = [], out: string[][] = []): string[][] {
  const objects = a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b);
  if (objects) {
    const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
    for (const key of keys) changedPaths((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], [...path, key], out);
  } else if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    a.forEach((item, index) => changedPaths(item, b[index], [...path, String(index)], out));
  } else if (stable(a) !== stable(b)) {
    out.push(path);
  }
  return out;
}

function withoutChildren(node: TreeNode): Record<string, unknown> {
  const { children: _children, ...rest } = node;
  return rest;
}

function describeEdit(a: TreeNode, b: TreeNode): string {
  const names = [...new Set(changedPaths(withoutChildren(a), withoutChildren(b)).map(pathLabel))];
  if (names.length === 1) return `Changed ${label(b)} ${names[0]}`;
  if (names.length <= 3) return `Changed ${label(b)} (${names.join(", ")})`;
  return `Changed ${label(b)} (${names.length} settings)`;
}

function walk(before: TreeNode[], after: TreeNode[], out: string[], where: string | null): void {
  // The same sections in another order: one line, not a change to each.
  if (before.length === after.length && before.length > 1) {
    const a = before.map(stable);
    const b = after.map(stable);
    if (a.join() !== b.join() && [...a].sort().join() === [...b].sort().join()) {
      out.push(where ? `Reordered items in ${where}` : "Reordered sections");
      return;
    }
  }

  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    const a = before[i];
    const b = after[i];
    if (!a && b) out.push(`Added ${label(b)}`);
    else if (a && !b) out.push(`Removed ${label(a)}`);
    else if (a && b) {
      if (a.name !== b.name) out.push(`Replaced ${label(a)}`);
      else {
        if (stable(withoutChildren(a)) !== stable(withoutChildren(b))) out.push(describeEdit(a, b));
        walk(a.children ?? [], b.children ?? [], out, label(b));
      }
    }
  }
}

/** The summary, or null when there is nothing to compare with or nothing differs. */
export function summarizeChange(before: unknown, after: unknown): string | null {
  if (!before || !after) return null;
  const a = before as Root;
  const b = after as Root;
  const changes: string[] = [];
  if (stable(a.heading ?? null) !== stable(b.heading ?? null)) changes.push("Changed the page heading");
  if (stable(a.settings ?? null) !== stable(b.settings ?? null)) changes.push("Changed the page settings");
  walk(a.children ?? [], b.children ?? [], changes, null);
  if (changes.length === 0) return null;
  const rest = changes.length - 1;
  return rest > 0 ? `${changes[0]} and ${rest} more` : changes[0];
}
