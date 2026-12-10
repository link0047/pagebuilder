import type { PageTreeNode } from "#lib/components/page-tree.types.ts";

// Builds saved before FeaturedCategories moved to `headings` store one title as props.title plus titleSize,
// titleColor and titleWeight. The component still renders that shape, but the panel edits `headings`, so it would
// open with an empty list while the preview showed a title. Loading a build turns the old props into one heading.
// Only the fields that were set are copied, so the heading renders exactly as the old title did.

// The px values the old size tokens render at (BlockSection's TITLE_SIZES, in px).
const SIZE_PX: Record<string, string> = {
  sm: "20px",
  md: "24px",
  lg: "28px",
  xl: "32px",
  "2xl": "40px",
};

const LEGACY_PROPS = ["title", "titleSize", "titleColor", "titleWeight"] as const;

export function migrateLegacyHeading(node: PageTreeNode): void {
  if (node.type !== "component" || node.name !== "FeaturedCategories") return;

  const props = (node.props ??= {}) as Record<string, unknown>;
  if (props.headings !== undefined) return;
  if (!LEGACY_PROPS.some((key) => props[key] !== undefined)) return;

  // An empty or missing title meant no heading at all
  const text = typeof props.title === "string" ? props.title : "";
  const size = typeof props.titleSize === "string" ? props.titleSize : undefined;

  props.headings = text
    ? [{
        text,
        ...(size ? { size: SIZE_PX[size] ?? size } : {}),
        ...(typeof props.titleWeight === "string" ? { weight: props.titleWeight } : {}),
        ...(typeof props.titleColor === "string" ? { color: props.titleColor } : {}),
      }]
    : [];

  for (const key of LEGACY_PROPS) delete props[key];
}
