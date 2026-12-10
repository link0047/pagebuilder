<script lang="ts" module>
  import type { Snippet } from "svelte";

  import BlockSection, { type Props as BlockSectionProps } from "./BlockSection.svelte";

  /* ── Types ── */
  /**
   * The surface behind each item. "plain" is a round image with its name beside it, nothing behind (the grid look).
   * "filled" and "outlined" put each item on a chip (the single row look).
   */
  export type CategoryNavVariant = "plain" | "filled" | "outlined";
  /** Corners of the chip. Only filled and outlined have one; a plain item has no surface to round. */
  export type CategoryNavShape = "pill" | "rounded" | "squared";
  export type CategoryNavSize = "sm" | "md" | "lg";
  /** "row" is one line that scrolls sideways. "grid" wraps onto as many lines as it needs. */
  export type CategoryNavArrangement = "row" | "grid";
  /** The colors of a brand: the chip, the image placeholder, the text, the focus ring and the arrows. Unset uses the page's own. */
  export type CategoryNavPalette = "spencers" | "spirit";

  // Everything BlockSection takes (headings, layout, background, hero...) passes straight through to it.
  export type Props = Omit<BlockSectionProps, "children"> & {
    children?: Snippet;
    variant?: CategoryNavVariant;
    shape?: CategoryNavShape;
    size?: CategoryNavSize;
    arrangement?: CategoryNavArrangement;
    palette?: CategoryNavPalette;
    /** Grid only: columns on each screen size (up to 12). Mobile 2, tablet 3 and desktop 5 until set. */
    columns?: { mobile?: number; tablet?: number; desktop?: number };
    /** @deprecated Use `columns.desktop`. Builds saved before columns were per screen size have this. */
    maxColumns?: number;
    /** Row only: where the up button at the start goes, usually the parent category. No link, no button. */
    parentHref?: string;
    /** What a screen reader says for the up button. */
    parentLabel?: string;
    /** Accessible name of the `<nav>` landmark. */
    ariaLabel?: string;
  };

  /* ── Constants ── */
  const VARIANTS: readonly CategoryNavVariant[] = ["plain", "filled", "outlined"];
  const SHAPES: readonly CategoryNavShape[] = ["pill", "rounded", "squared"];
  const SIZES: readonly CategoryNavSize[] = ["sm", "md", "lg"];
  const ARRANGEMENTS: readonly CategoryNavArrangement[] = ["row", "grid"];
  const PALETTES: readonly CategoryNavPalette[] = ["spencers", "spirit"];
  /** The most columns a grid takes. The definition's stepper stops at the same number. */
  const MAX_COLUMNS = 12;

  /* ── Helpers ── */
  // An unknown or missing value (an old or hand-edited build) counts as unset and takes the default
  // A whole number from 1 to 12, or undefined. A number typed into a field can be saved as text ("6"), and a
  // hand-edited build can hold anything, so this takes both and clamps.
  function toColumns(value: unknown): number | undefined {
    const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
    return typeof n === "number" && Number.isFinite(n) ? Math.min(MAX_COLUMNS, Math.max(1, Math.round(n))) : undefined;
  }

  function pick<T extends string>(allowed: readonly T[], value: unknown, fallback: T): T {
    return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
  }
</script>

<script lang="ts">
  import { onMount } from "svelte";

  let {
    children,
    variant,
    shape,
    size,
    arrangement,
    palette,
    columns,
    maxColumns,
    parentHref,
    parentLabel,
    ariaLabel = "Browse categories",
    ...restProps
  }: Props = $props();

  const look = $derived({
    variant: pick(VARIANTS, variant, "filled"),
    shape: pick(SHAPES, shape, "pill"),
    size: pick(SIZES, size, "md"),
    arrangement: pick(ARRANGEMENTS, arrangement, "row"),
  });

  // No palette (a build saved without one) writes no attribute, so the colors come from the page's own tokens
  const paletteName = $derived(PALETTES.find((name) => name === palette));

  const up = $derived(parentHref?.trim() || undefined);
  const upLabel = $derived(parentLabel?.trim() || "Up to the parent category");
  // Each screen size reads the one before it when it has no number of its own, so a nav that only has a desktop
  // number (or the old maxColumns) never asks for more columns than it has on a smaller screen.
  const grid = $derived.by(() => {
    const desktop = toColumns(columns?.desktop) ?? toColumns(maxColumns) ?? 5;
    const tablet = toColumns(columns?.tablet) ?? Math.min(3, desktop);
    const mobile = toColumns(columns?.mobile) ?? Math.min(2, tablet);
    return { mobile, tablet, desktop };
  });

  // The scrolling, arrows and fades are the web component's. Until it loads, the CSS below lays the row out.
  onMount(() => {
    import("#lib/components/web-components/spn-ui-category-nav.js");
  });
</script>

<BlockSection {...restProps}>
  <nav aria-label={ariaLabel}>
    <spn-ui-category-nav
      variant={look.variant}
      shape={look.shape}
      size={look.size}
      arrangement={look.arrangement}
      palette={paletteName}
      style:--spn-ui-category-nav-columns-m={grid.mobile}
      style:--spn-ui-category-nav-columns-t={grid.tablet}
      style:--spn-ui-category-nav-columns-d={grid.desktop}
    >
      {#if up && look.arrangement === "row"}
        <spn-ui-category-nav-item role="listitem">
          <a class="spn-ui-category-nav__up" href={up} aria-label={upLabel}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M9 14 4 9l5-5M20 20v-7a4 4 0 0 0-4-4H4" />
            </svg>
          </a>
        </spn-ui-category-nav-item>
      {/if}
      {@render children?.()}
    </spn-ui-category-nav>
  </nav>
</BlockSection>

<style>
  /* The items are their own components and the row is a web component, so every rule here is :global. They
     travel with the nav into the exported page. The scrolling, arrows and fades are in the web component. */

  /* ── Variables ── */
  :root {
    /* Colors. These are Spencer's. A brand's own palette (below) or its site can set them. */
    --spn-ui-category-nav-text: #111;
    --spn-ui-category-nav-surface: #f4f3f1;
    --spn-ui-category-nav-surface-hover: #dedbd6;
    --spn-ui-category-nav-border: #111;
    --spn-ui-category-nav-image-bg: #dedbd6;
    --spn-ui-category-nav-focus: #111;

    /* Layout */
    --spn-ui-category-nav-gap: .5rem;
    --spn-ui-category-nav-grid-gap: 1rem;
    --spn-ui-category-nav-fade-length: 3rem;

    /* The scroll arrows: a white circle with a light border and a soft shadow, a tinted face on hover */
    --spn-ui-category-nav-arrow-size: 2.5rem;
    --spn-ui-category-nav-arrow-inset: .25rem;
    --spn-ui-category-nav-arrow-bg: #fff;
    --spn-ui-category-nav-arrow-hover-bg: #f4f3f1;
    --spn-ui-category-nav-arrow-border: #dedbd6;
    --spn-ui-category-nav-arrow-shadow: 0 1px 3px rgba(0, 0, 0, .12), 0 3px 10px rgba(0, 0, 0, .12);
  }

  /* ── Palettes ── */
  /* The same tokens, set on the nav, so a build keeps its brand's colors wherever it is pasted */
  :global(spn-ui-category-nav[palette="spencers"]) {
    --spn-ui-category-nav-text: #111;
    --spn-ui-category-nav-surface: #f4f3f1;
    --spn-ui-category-nav-surface-hover: #dedbd6;
    --spn-ui-category-nav-border: #111;
    --spn-ui-category-nav-image-bg: #dedbd6;
    --spn-ui-category-nav-focus: #111;
    --spn-ui-category-nav-arrow-hover-bg: #f4f3f1;
    --spn-ui-category-nav-arrow-border: #dedbd6;
  }

  :global(spn-ui-category-nav[palette="spirit"]) {
    --spn-ui-category-nav-text: #1a1410;
    --spn-ui-category-nav-surface: #f6f1ea;
    --spn-ui-category-nav-surface-hover: #e2d9cc;
    --spn-ui-category-nav-border: #1a1410;
    --spn-ui-category-nav-image-bg: #e2d9cc;
    --spn-ui-category-nav-focus: #1a1410;
    --spn-ui-category-nav-arrow-hover-bg: #f6f1ea;
    --spn-ui-category-nav-arrow-border: #e2d9cc;
  }

  /* ── Base ── */
  :global(spn-ui-category-nav) {
    /* Medium. The size, variant and shape rules below reassign these. */
    --spn-ui-category-nav-thumb: 2.5rem;
    --spn-ui-category-nav-font-size: .9375rem;
    --spn-ui-category-nav-radius: 999px;
    display: block;
    color: var(--spn-ui-category-nav-text);
  }

  /* Before the script has defined the elements (or without it) the row is still a row, and it still scrolls */
  :global(spn-ui-category-nav:not(:defined)) {
    display: flex;
    gap: var(--spn-ui-category-nav-gap);
    padding: 2px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  :global(spn-ui-category-nav:not(:defined)[arrangement="grid"]) {
    display: grid;
    grid-template-columns: repeat(var(--spn-ui-category-nav-columns-m, 2), minmax(0, 1fr));
    overflow: visible;
  }

  /* The same breakpoints as the hero and the collection block: tablet from 668px, desktop from 1025px */
  @media (min-width: 668px) {
    :global(spn-ui-category-nav:not(:defined)[arrangement="grid"]) {
      grid-template-columns: repeat(var(--spn-ui-category-nav-columns-t, 3), minmax(0, 1fr));
    }
  }

  @media (min-width: 1025px) {
    :global(spn-ui-category-nav:not(:defined)[arrangement="grid"]) {
      grid-template-columns: repeat(var(--spn-ui-category-nav-columns-d, 5), minmax(0, 1fr));
    }
  }

  :global(spn-ui-category-nav-item:not(:defined)) {
    display: flex;
    min-width: 0;
  }

  :global(spn-ui-category-nav:not(:defined)[arrangement="row"] spn-ui-category-nav-item) {
    flex: none;
  }

  /* ── Elements ── */
  :global(.spn-ui-category-nav__item),
  :global(.spn-ui-category-nav__up) {
    display: flex;
    align-items: center;
    gap: .75rem;
    box-sizing: border-box;
    flex: 1 1 auto;
    min-width: 0;
    color: inherit;
    font-family: inherit;
    font-size: var(--spn-ui-category-nav-font-size);
    font-weight: 500;
    line-height: 1.3;
    text-decoration: none;
    border-radius: var(--spn-ui-category-nav-radius);
  }

  :global(.spn-ui-category-nav__image) {
    flex: none;
    display: block;
    box-sizing: border-box;
    width: var(--spn-ui-category-nav-thumb);
    height: var(--spn-ui-category-nav-thumb);
    border-radius: 50%;
    object-fit: cover;
    background-color: var(--spn-ui-category-nav-image-bg);
  }

  :global(.spn-ui-category-nav__label) {
    min-width: 0;
  }

  /* Inside the box: the row clips, so a ring outside it would be cut off */
  :global(.spn-ui-category-nav__item:focus-visible),
  :global(.spn-ui-category-nav__up:focus-visible) {
    outline: 2px solid var(--spn-ui-category-nav-focus);
    outline-offset: 0;
  }

  /* The up button is a square the height of a chip, with an arrow */
  :global(.spn-ui-category-nav__up) {
    flex: none;
    justify-content: center;
    width: calc(var(--spn-ui-category-nav-thumb) + 1rem);
    height: calc(var(--spn-ui-category-nav-thumb) + 1rem);
    background-color: var(--spn-ui-category-nav-surface);
  }

  :global(.spn-ui-category-nav__up:hover) {
    background-color: var(--spn-ui-category-nav-surface-hover);
  }

  :global(.spn-ui-category-nav__up svg) {
    width: 1.5rem;
    height: 1.5rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* ── Sizes ── */
  :global(spn-ui-category-nav[size="sm"]) {
    --spn-ui-category-nav-thumb: 2rem;
    --spn-ui-category-nav-font-size: .8125rem;
  }

  :global(spn-ui-category-nav[size="lg"]) {
    --spn-ui-category-nav-thumb: 3rem;
    --spn-ui-category-nav-font-size: 1.0625rem;
  }

  /* A plain item has no chip around it, so its image is bigger */
  :global(spn-ui-category-nav[variant="plain"]) {
    --spn-ui-category-nav-thumb: 3.75rem;
    --spn-ui-category-nav-font-size: 1rem;
  }

  :global(spn-ui-category-nav[variant="plain"][size="sm"]) {
    --spn-ui-category-nav-thumb: 2.75rem;
    --spn-ui-category-nav-font-size: .875rem;
  }

  :global(spn-ui-category-nav[variant="plain"][size="lg"]) {
    --spn-ui-category-nav-thumb: 5rem;
    --spn-ui-category-nav-font-size: 1.125rem;
  }

  /* ── Shapes (the chip) ── */
  :global(spn-ui-category-nav[shape="rounded"]) { --spn-ui-category-nav-radius: .375rem; }
  :global(spn-ui-category-nav[shape="squared"]) { --spn-ui-category-nav-radius: 0; }

  /* ── Variants ── */
  :global(spn-ui-category-nav[variant="filled"] .spn-ui-category-nav__item),
  :global(spn-ui-category-nav[variant="outlined"] .spn-ui-category-nav__item) {
    padding: .5rem 1rem .5rem .5rem;
    min-height: calc(var(--spn-ui-category-nav-thumb) + 1rem);
  }

  /* No image: the label alone is padded evenly */
  :global(spn-ui-category-nav[variant="filled"] .spn-ui-category-nav__item:not(:has(.spn-ui-category-nav__image))),
  :global(spn-ui-category-nav[variant="outlined"] .spn-ui-category-nav__item:not(:has(.spn-ui-category-nav__image))) {
    padding-inline: 1rem;
  }

  :global(spn-ui-category-nav[variant="filled"] .spn-ui-category-nav__item) {
    background-color: var(--spn-ui-category-nav-surface);
  }

  :global(spn-ui-category-nav[variant="filled"] a.spn-ui-category-nav__item:hover) {
    background-color: var(--spn-ui-category-nav-surface-hover);
  }

  :global(spn-ui-category-nav[variant="outlined"] .spn-ui-category-nav__item) {
    border: 1px solid var(--spn-ui-category-nav-border);
  }

  :global(spn-ui-category-nav[variant="outlined"] a.spn-ui-category-nav__item:hover) {
    background-color: var(--spn-ui-category-nav-surface);
  }

  :global(spn-ui-category-nav[variant="plain"] a.spn-ui-category-nav__item:hover .spn-ui-category-nav__label) {
    text-decoration: underline;
  }

  /* ── Arrangements ── */
  /* Row: one line. A chip never wraps its name. */
  :global(spn-ui-category-nav[arrangement="row"] .spn-ui-category-nav__label) {
    white-space: nowrap;
  }
</style>
