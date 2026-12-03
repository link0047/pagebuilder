<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  /* ── Types ── */
  export type Layout = "overlay" | "split-start" | "split-end";

  export type Placement =
    | "top-left"    | "top-center"    | "top-right"
    | "inline-left" | "center"        | "inline-right"
    | "bottom-left" | "bottom-center" | "bottom-right";

  export type TextAlign = "left" | "center" | "right";
  export type ContentPosition = "relative" | "absolute";

  type Edge = "start" | "center" | "end";
  type PlacementAlign = { vertical: Edge; horizontal: Edge };

  /** One <source> in the hero's <picture>. List them widest media first. */
  export type HeroSource = {
    srcset: string;
    media?: string;
    width?: number;
    height?: number;
  };

  export type Props = HTMLAttributes<HTMLDivElement> & {
    children?: Snippet;
    /** The <img> fallback, used when no <source> matches. */
    src: string;
    /** 1x/2x candidates for the <img>, e.g. "hero.jpg 1x, hero@2x.jpg 2x". */
    srcset?: string;
    sources?: HeroSource[];
    alt?: string;
    /**
     * Names the link when `href` is set and `alt` is empty. A link that holds only a
     * decorative image has no accessible name otherwise.
     */
    linkLabel?: string;
    /** Makes the image a link. The content sits outside it, so links in the content never nest. */
    href?: string;
    layout?: Layout;
    /** Width of the content panel in the split layouts; the image takes the rest. Default "50%". */
    splitWidth?: string;
    /** Where the children sit inside the content box. Default "center". */
    placement?: Placement;
    textAlign?: TextAlign;
    padding?: string;
    gap?: string;
    /**
     * "absolute" covers its box exactly but takes the content out of the hero's height, so
     * the image alone sizes the hero. "relative" lets tall content grow the hero.
     * Default: "absolute" for overlay, "relative" for the split layouts.
     */
    contentPosition?: ContentPosition;
    width?: number;
    height?: number;
    loading?: "eager" | "lazy";
    fetchpriority?: "high" | "low" | "auto";
  };

  /* ── Constants ── */
  // Vertical is the content column's main axis (justify-content); horizontal is its cross axis (align-items).
  const PLACEMENT_ALIGN = {
    "top-left":      { vertical: "start",  horizontal: "start" },
    "top-center":    { vertical: "start",  horizontal: "center" },
    "top-right":     { vertical: "start",  horizontal: "end" },
    "inline-left":   { vertical: "center", horizontal: "start" },
    "center":        { vertical: "center", horizontal: "center" },
    "inline-right":  { vertical: "center", horizontal: "end" },
    "bottom-left":   { vertical: "end",    horizontal: "start" },
    "bottom-center": { vertical: "end",    horizontal: "center" },
    "bottom-right":  { vertical: "end",    horizontal: "end" },
  } satisfies Record<Placement, PlacementAlign>;

  export const PLACEMENTS = Object.keys(PLACEMENT_ALIGN) as Placement[];

  /* ── Helpers ── */
  export function isPlacement(value: unknown): value is Placement {
    return typeof value === "string" && Object.hasOwn(PLACEMENT_ALIGN, value);
  }

  export function placementToAlign(placement: Placement): PlacementAlign {
    return PLACEMENT_ALIGN[placement];
  }
</script>

<script lang="ts">
  import Image from "./Image.svelte";

  let {
    children,
    src,
    srcset,
    sources = [],
    alt = "",
    linkLabel,
    href,
    layout = "overlay",
    splitWidth,
    placement = "center",
    textAlign,
    padding,
    gap,
    contentPosition,
    width = 1400,
    height = 460,
    loading = "eager",
    fetchpriority = "auto",
    class: className,
    ...restProps
  }: Props = $props();

  const tag = $derived(href ? "a" : "div");
  // Unknown placements (CMS data isn't type-checked) fall back to the default
  const align = $derived(placementToAlign(isPlacement(placement) ? placement : "center"));
  const position = $derived(contentPosition ?? (layout === "overlay" ? "absolute" : "relative"));
</script>

<div
  {...restProps}
  class={[
    "wcag-ui-hero",
    `wcag-ui-hero--${layout}`,
    `wcag-ui-hero--v-${align.vertical}`,
    `wcag-ui-hero--h-${align.horizontal}`,
    textAlign && `wcag-ui-hero--text-${textAlign}`,
    `wcag-ui-hero--content-${position}`,
    className,
  ]}
  style:--wcag-ui-hero-split-width={splitWidth}
  style:--wcag-ui-hero-content-padding={padding}
  style:--wcag-ui-hero-content-gap={gap}
>
  <svelte:element
    this={tag}
    class="wcag-ui-hero__visual"
    href={href || undefined}
    aria-label={href ? linkLabel : undefined}
  >
    <picture class="wcag-ui-hero__media">
      {#each sources as source}
        <source
          media={source.media}
          srcset={source.srcset}
          width={source.width}
          height={source.height}
        />
      {/each}
      <Image {src} {srcset} {width} {height} {alt} {loading} {fetchpriority} />
    </picture>
  </svelte:element>

  {#if children}
    <div class="wcag-ui-hero__content">
      {@render children()}
    </div>
  {/if}
</div>

<style>
  /* ── Variables ── */
  .wcag-ui-hero {
    --wcag-ui-hero-font-family: var(--wcag-ui-font-family, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif);
    --wcag-ui-hero-border-radius: 0.75rem;
    /* Width of the content panel in the split layouts */
    --wcag-ui-hero-split-width: 50%;

    /* Content */
    --wcag-ui-hero-content-padding: 1rem;
    --wcag-ui-hero-content-gap: 0.5rem;
    /* A scrim for text over the image in the overlay layout */
    --wcag-ui-hero-content-bg-color: transparent;
    --wcag-ui-hero-content-justify: center;
    --wcag-ui-hero-content-align: center;
    --wcag-ui-hero-content-text-align: left;

    /* Focus ring, for the linked image */
    --wcag-ui-hero-outline-color: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-hero-outline-width: 2px;
  }

  /* ── Base ── */
  .wcag-ui-hero {
    position: relative;
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    overflow: hidden;
    border-radius: var(--wcag-ui-hero-border-radius);
    font-family: var(--wcag-ui-hero-font-family);
  }

  /* ── Elements ── */
  .wcag-ui-hero__visual {
    grid-area: visual;
    display: block;
    min-width: 0;
    overflow: hidden;
  }

  .wcag-ui-hero__media {
    display: block;
    width: 100%;
    height: 100%;
  }

  /*
    The image's own proportions size the box: height is auto. A percentage height on a replaced element inside an
    auto-height grid row is resolved before the row's height is known, and on a phone it can be worked out from the
    width and height attributes (1400 x 460 unless the caller says otherwise) instead of the picture itself, which
    crops it to a strip.
  */
  .wcag-ui-hero__media :global(img) {
    display: block;
    width: 100%;
    height: auto;
    object-fit: cover;
  }

  /* Fills its box: the whole image in an overlay, its own column in a split */
  .wcag-ui-hero__content {
    grid-area: content;
    position: relative;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: var(--wcag-ui-hero-content-justify);
    align-items: var(--wcag-ui-hero-content-align);
    gap: var(--wcag-ui-hero-content-gap);
    width: 100%;
    height: 100%;
    min-width: 0;
    padding: var(--wcag-ui-hero-content-padding);
    background-color: var(--wcag-ui-hero-content-bg-color);
    text-align: var(--wcag-ui-hero-content-text-align);
  }

  /* ── Layouts ── */
  /* Below the tablet breakpoint the splits stack, image first */
  .wcag-ui-hero--split-start,
  .wcag-ui-hero--split-end {
    grid-template-areas:
      "visual"
      "content";
  }

  /* Image and content share one cell */
  .wcag-ui-hero--overlay {
    grid-template-areas: "stack";
  }

  .wcag-ui-hero--overlay .wcag-ui-hero__visual,
  .wcag-ui-hero--overlay .wcag-ui-hero__content {
    grid-area: stack;
  }

  /* Over its grid area, not the whole hero, because the hero is the grid container */
  .wcag-ui-hero--content-absolute .wcag-ui-hero__content {
    position: absolute;
    inset: 0;
  }

  /* The content box covers the image, so it must not swallow clicks meant for a linked image.
     Only the children themselves take pointer events. */
  .wcag-ui-hero--overlay .wcag-ui-hero__content {
    pointer-events: none;
  }

  .wcag-ui-hero--overlay .wcag-ui-hero__content > :global(*) {
    pointer-events: auto;
  }

  /* ── Placement ── */
  .wcag-ui-hero--v-start  { --wcag-ui-hero-content-justify: start; }
  .wcag-ui-hero--v-center { --wcag-ui-hero-content-justify: center; }
  .wcag-ui-hero--v-end    { --wcag-ui-hero-content-justify: end; }

  .wcag-ui-hero--h-start  { --wcag-ui-hero-content-align: start; }
  .wcag-ui-hero--h-center { --wcag-ui-hero-content-align: center; }
  .wcag-ui-hero--h-end    { --wcag-ui-hero-content-align: end; }

  .wcag-ui-hero--text-left   { --wcag-ui-hero-content-text-align: left; }
  .wcag-ui-hero--text-center { --wcag-ui-hero-content-text-align: center; }
  .wcag-ui-hero--text-right  { --wcag-ui-hero-content-text-align: right; }

  /* ── Child alignment ── */
  /* Any direct child can opt out of the placement: data-wcag-ui-hero-align="start|center|end" */
  .wcag-ui-hero__content > :global([data-wcag-ui-hero-align="start"]) {
    align-self: start;
    text-align: start;
  }

  .wcag-ui-hero__content > :global([data-wcag-ui-hero-align="center"]) {
    align-self: center;
    text-align: center;
  }

  .wcag-ui-hero__content > :global([data-wcag-ui-hero-align="end"]) {
    align-self: end;
    text-align: end;
  }

  /* ── States ── */
  /* Inside the box: the hero clips (overflow: hidden), so an outer ring would be cut off */
  .wcag-ui-hero__visual:focus-visible {
    outline: var(--wcag-ui-hero-outline-width) solid var(--wcag-ui-hero-outline-color);
    outline-offset: calc(var(--wcag-ui-hero-outline-width) * -1);
  }

  /* ── Responsive ── */
  /* 668 mirrors BREAKPOINTS.tablet; CSS can't read the JS constant, so keep them in sync. */
  @media (min-width: 668px) {
    .wcag-ui-hero--split-start {
      grid-template-columns: minmax(0, 1fr) var(--wcag-ui-hero-split-width);
      grid-template-areas: "visual content";
    }

    .wcag-ui-hero--split-end {
      grid-template-columns: var(--wcag-ui-hero-split-width) minmax(0, 1fr);
      grid-template-areas: "content visual";
    }

    /* Side by side, a taller content column makes the image fill the row. min-height does that, and height: 100%
       would not (see the image rule above). It is only here, and not on the stacked and overlay layouts, because
       there the image sizes the box and a percentage min-height has nothing to fill. In mobile Safari, on a host page
       whose ancestors have a height, it resolved against the wrong box and the image came out huge. */
    .wcag-ui-hero--split-start .wcag-ui-hero__media :global(img),
    .wcag-ui-hero--split-end .wcag-ui-hero__media :global(img) {
      min-height: 100%;
    }
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .wcag-ui-hero__visual:focus-visible {
      outline-color: Highlight;
    }
  }
</style>
