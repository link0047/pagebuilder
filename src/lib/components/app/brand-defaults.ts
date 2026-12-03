import type { BrandId } from "#lib/types/builds.types.ts";

/** The corner shape a new card gets for each brand. Spencer's is squared, Spirit is rounded. */
export const CARD_SHAPE_BY_BRAND: Record<BrandId, "squared" | "rounded"> = {
  spencers: "squared",
  spirit: "rounded",
};

/** The chip shape a new category nav gets for each brand. Spirit is pill, Spencer's is rounded. */
export const CATEGORY_NAV_SHAPE_BY_BRAND: Record<BrandId, "pill" | "rounded"> = {
  spencers: "rounded",
  spirit: "pill",
};

/** The colors a new category nav gets for each brand: its chip, image placeholder, text, focus ring and arrows. */
export const CATEGORY_NAV_PALETTE_BY_BRAND: Record<BrandId, "spencers" | "spirit"> = {
  spencers: "spencers",
  spirit: "spirit",
};

/** Components whose Shape setting is the card shape. */
const CARD_NAMES: ReadonlySet<string> = new Set(["CollectionBlockCard", "CollectionBlockProductCard", "EditorialCard"]);

type NodeLike = {
  name?: string;
  props?: Record<string, any>;
  children?: unknown[];
};

/**
 * A copy of a new component, and of its starting children, with the brand's defaults filled in. Today that is
 * the card shape, and the chip shape and colors of a category nav. A shape or palette the definition already sets is left alone.
 *
 * The shape and palette are written into the new component, so it stays when the build's brand is changed later, and a
 * card saved before this existed (no shape) keeps drawing as it always did.
 */
export function withBrandDefaults<T extends NodeLike>(node: T, brand: BrandId): T {
  const props =
    node.name && CARD_NAMES.has(node.name) && node.props?.shape === undefined
      ? { ...node.props, shape: CARD_SHAPE_BY_BRAND[brand] }
      : node.name === "CategoryNav"
        ? {
            ...node.props,
            ...(node.props?.shape === undefined ? { shape: CATEGORY_NAV_SHAPE_BY_BRAND[brand] } : {}),
            ...(node.props?.palette === undefined ? { palette: CATEGORY_NAV_PALETTE_BY_BRAND[brand] } : {}),
          }
        : node.props;

  const children = node.children?.map((child) =>
    child && typeof child === "object" && "name" in child ? withBrandDefaults(child as NodeLike, brand) : child
  );

  return { ...node, ...(props ? { props } : {}), ...(children ? { children } : {}) };
}
