import type { BrandId } from "#lib/types/builds.types.ts";
import type { PageHeading, RootNode } from "#lib/components/page-tree.types.ts";

// What a new page's heading says before the author changes it. Spirit shows its tagline. Spencer's is
// a placeholder: it is hidden, so it is only read by search engines and screen readers. Change the text here.
const DEFAULT_HEADINGS: Record<BrandId, PageHeading> = {
  spirit: { text: "World's #1 Halloween Costume Store", tag: "h1" },
  spencers: { text: "Spencer's: Gifts, Apparel & Novelties", tag: "h1", hidden: true },
};

export function defaultHeadingFor(brand: BrandId): PageHeading {
  return { ...DEFAULT_HEADINGS[brand] };
}

/** An empty page that opens with the brand's heading. */
export function blankRootFor(brand: BrandId): RootNode {
  return { name: "root", type: "root", children: [], heading: defaultHeadingFor(brand) };
}

/**
 * The heading a page should have after its brand changes, or undefined to leave it alone. A heading the author
 * wrote is never replaced: only a missing or empty one, or the old brand's own default text, is.
 * `allowAdd` is false for a saved build, which should not gain a heading it never had.
 */
export function headingAfterBrandChange(
  current: PageHeading | undefined,
  previous: BrandId | null,
  next: BrandId,
  allowAdd: boolean,
): PageHeading | undefined {
  const isPreviousDefault = previous !== null && current?.text === DEFAULT_HEADINGS[previous]?.text;
  const isEmpty = !current || !current.text;
  if (isPreviousDefault || (isEmpty && allowAdd)) return defaultHeadingFor(next);
  return undefined;
}
