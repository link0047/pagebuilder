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

  // Everything BlockSection takes (headings, layout, background, hero...) passes straight through to it.
  export type Props = Omit<BlockSectionProps, "children"> & {
    children?: Snippet;
    variant?: CategoryNavVariant;
    shape?: CategoryNavShape;
    size?: CategoryNavSize;
    arrangement?: CategoryNavArrangement;
    /** Grid only: columns at wide container widths. Defaults to `--spn-ui-category-nav-columns`. */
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

  /* ── Helpers ── */
  // An unknown or missing value (an old or hand-edited build) counts as unset and takes the default
  function pick<T extends string>(allowed: readonly T[], value: unknown, fallback: T): T {
    return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
  }
</script>

<script lang="ts">
  let {
    children,
    variant,
    shape,
    size,
    arrangement,
    maxColumns,
    parentHref,
    parentLabel,
    ariaLabel = "Browse categories",
    style: styleProp,
    ...restProps
  }: Props = $props();

  const look = $derived({
    variant: pick(VARIANTS, variant, "filled"),
    shape: pick(SHAPES, shape, "pill"),
    size: pick(SIZES, size, "md"),
    arrangement: pick(ARRANGEMENTS, arrangement, "row"),
  });

  const up = $derived(parentHref?.trim() || undefined);
  const upLabel = $derived(parentLabel?.trim() || "Up to the parent category");
  const columns = $derived(Number.isFinite(maxColumns) && Number(maxColumns) > 0 ? Math.round(Number(maxColumns)) : undefined);

  // The container query for the grid needs this on the section, so a caller's style is merged in, not replaced
  const style = $derived(["container-type: inline-size", styleProp].filter(Boolean).join("; "));
</script>

<BlockSection {style} {...restProps}>
  <nav
    class={[
      "spn-ui-category-nav",
      `spn-ui-category-nav--${look.variant}`,
      `spn-ui-category-nav--${look.shape}`,
      `spn-ui-category-nav--${look.size}`,
      `spn-ui-category-nav--${look.arrangement}`,
    ]}
    aria-label={ariaLabel}
    style:--spn-ui-category-nav-columns={columns}
  >
    <ul class="spn-ui-category-nav__list">
      {#if up && look.arrangement === "row"}
        <li class="spn-ui-category-nav__li">
          <a class="spn-ui-category-nav__up" href={up} aria-label={upLabel}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M9 14 4 9l5-5M20 20v-7a4 4 0 0 0-4-4H4" />
            </svg>
          </a>
        </li>
      {/if}
      {@render children?.()}
    </ul>
  </nav>
</BlockSection>

<style>
  /* The items are their own components, so their rules are written here as :global and travel with the nav. */

  /* ── Variables ── */
  :root {
    /* Colors. A brand's site sets these to match its own look. */
    --spn-ui-category-nav-text: #212121;
    --spn-ui-category-nav-surface: #f2f2f2;
    --spn-ui-category-nav-surface-hover: #e4e4e4;
    --spn-ui-category-nav-border: #212121;
    --spn-ui-category-nav-image-bg: #e5e6e7;
    --spn-ui-category-nav-focus: #0062d1;

    /* Layout */
    --spn-ui-category-nav-gap: .5rem;
    --spn-ui-category-nav-grid-gap: 1rem;
    --spn-ui-category-nav-columns: 5;
    --spn-ui-category-nav-fade-length: 3rem;
  }

  /* How far the end of a scrolling row is faded. Registered so a scroll can animate it. */
  @property --spn-ui-category-nav-fade {
    syntax: "<length>";
    inherits: false;
    initial-value: 0px;
  }

  /* ── Base ── */
  .spn-ui-category-nav {
    /* Medium. The size and variant classes below reassign these. */
    --spn-ui-category-nav-thumb: 2.5rem;
    --spn-ui-category-nav-font-size: .9375rem;
    --spn-ui-category-nav-radius: 999px;
    position: relative;
    color: var(--spn-ui-category-nav-text);
  }

  :global(.spn-ui-category-nav__list) {
    display: flex;
    gap: var(--spn-ui-category-nav-gap);
    margin: 0;
    padding: 2px;
    list-style: none;
  }

  :global(.spn-ui-category-nav__li) {
    display: flex;
    min-width: 0;
    margin: 0;
    padding: 0;
  }

  /* ── Elements ── */
  :global(.spn-ui-category-nav__item),
  :global(.spn-ui-category-nav__up) {
    display: flex;
    align-items: center;
    gap: .75rem;
    box-sizing: border-box;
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

  :global(.spn-ui-category-nav__item:focus-visible),
  :global(.spn-ui-category-nav__up:focus-visible) {
    outline: 2px solid var(--spn-ui-category-nav-focus);
    outline-offset: 2px;
  }

  /* The up button is a square the height of a chip, with an arrow */
  :global(.spn-ui-category-nav__up) {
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
  .spn-ui-category-nav--sm {
    --spn-ui-category-nav-thumb: 2rem;
    --spn-ui-category-nav-font-size: .8125rem;
  }

  .spn-ui-category-nav--lg {
    --spn-ui-category-nav-thumb: 3rem;
    --spn-ui-category-nav-font-size: 1.0625rem;
  }

  /* A plain item has no chip around it, so its image is bigger */
  .spn-ui-category-nav--plain {
    --spn-ui-category-nav-thumb: 3.75rem;
    --spn-ui-category-nav-font-size: 1rem;
  }

  .spn-ui-category-nav--plain.spn-ui-category-nav--sm {
    --spn-ui-category-nav-thumb: 2.75rem;
    --spn-ui-category-nav-font-size: .875rem;
  }

  .spn-ui-category-nav--plain.spn-ui-category-nav--lg {
    --spn-ui-category-nav-thumb: 5rem;
    --spn-ui-category-nav-font-size: 1.125rem;
  }

  /* ── Shapes (the chip) ── */
  .spn-ui-category-nav--rounded { --spn-ui-category-nav-radius: .375rem; }
  .spn-ui-category-nav--squared { --spn-ui-category-nav-radius: 0; }

  /* ── Variants ── */
  .spn-ui-category-nav--filled :global(.spn-ui-category-nav__item),
  .spn-ui-category-nav--outlined :global(.spn-ui-category-nav__item) {
    padding: .5rem 1rem .5rem .5rem;
    min-height: calc(var(--spn-ui-category-nav-thumb) + 1rem);
  }

  /* No image: the label alone is padded evenly */
  .spn-ui-category-nav--filled :global(.spn-ui-category-nav__item:not(:has(.spn-ui-category-nav__image))),
  .spn-ui-category-nav--outlined :global(.spn-ui-category-nav__item:not(:has(.spn-ui-category-nav__image))) {
    padding-inline: 1rem;
  }

  .spn-ui-category-nav--filled :global(.spn-ui-category-nav__item) {
    background-color: var(--spn-ui-category-nav-surface);
  }

  .spn-ui-category-nav--filled :global(a.spn-ui-category-nav__item:hover) {
    background-color: var(--spn-ui-category-nav-surface-hover);
  }

  .spn-ui-category-nav--outlined :global(.spn-ui-category-nav__item) {
    border: 1px solid var(--spn-ui-category-nav-border);
  }

  .spn-ui-category-nav--outlined :global(a.spn-ui-category-nav__item:hover) {
    background-color: var(--spn-ui-category-nav-surface);
  }

  .spn-ui-category-nav--plain :global(a.spn-ui-category-nav__item:hover .spn-ui-category-nav__label) {
    text-decoration: underline;
  }

  /* ── Arrangements ── */
  /* Row: one line, scrolls sideways. A chip never wraps its name. */
  .spn-ui-category-nav--row :global(.spn-ui-category-nav__list) {
    flex-wrap: nowrap;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }

  .spn-ui-category-nav--row :global(.spn-ui-category-nav__list)::-webkit-scrollbar {
    display: none;
  }

  .spn-ui-category-nav--row :global(.spn-ui-category-nav__li) {
    flex: none;
  }

  .spn-ui-category-nav--row :global(.spn-ui-category-nav__label) {
    white-space: nowrap;
  }

  /* The end of a row that overflows fades out, as a hint that it scrolls. The fade is gone once the end is reached,
     and there is none when everything fits. A browser without scroll-driven animations just has no fade. */
  @supports (animation-timeline: scroll()) {
    .spn-ui-category-nav--row :global(.spn-ui-category-nav__list) {
      mask-image: linear-gradient(to right, #000 calc(100% - var(--spn-ui-category-nav-fade)), transparent);
      animation: spn-ui-category-nav-fade linear both;
      animation-timeline: scroll(self inline);
      animation-range: calc(100% - var(--spn-ui-category-nav-fade-length)) 100%;
    }

    @keyframes -global-spn-ui-category-nav-fade {
      from { --spn-ui-category-nav-fade: var(--spn-ui-category-nav-fade-length); }
      to { --spn-ui-category-nav-fade: 0px; }
    }
  }

  /* Grid: two columns on a narrow container, the set number on a wide one. Names wrap. */
  .spn-ui-category-nav--grid :global(.spn-ui-category-nav__list) {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spn-ui-category-nav-gap);
  }

  .spn-ui-category-nav--grid :global(.spn-ui-category-nav__li) {
    display: block;
  }

  /* ── Layouts ── */
  /* Wide: 768 matches FeaturedCategories. The gap is reassigned on the element. */
  @container (min-width: 768px) {
    .spn-ui-category-nav--grid :global(.spn-ui-category-nav__list) {
      --spn-ui-category-nav-gap: var(--spn-ui-category-nav-grid-gap);
      grid-template-columns: repeat(var(--spn-ui-category-nav-columns), 1fr);
    }
  }

  @supports not (container-type: inline-size) {
    @media (min-width: 768px) {
      .spn-ui-category-nav--grid :global(.spn-ui-category-nav__list) {
        --spn-ui-category-nav-gap: var(--spn-ui-category-nav-grid-gap);
        grid-template-columns: repeat(var(--spn-ui-category-nav-columns), 1fr);
      }
    }
  }
</style>
