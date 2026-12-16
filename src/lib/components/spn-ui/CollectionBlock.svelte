<script lang="ts">
  import { onMount } from "svelte";
  import { BREAKPOINTS } from "#lib/constants/breakpoints.js";
  import BlockSection, { type Props as BlockSectionProps } from "./BlockSection.svelte";

  // Numbers can arrive as text ("2.5", "16px") from builds saved by the older panel
  type Amount = number | string;

  type Breakpoint = { slidesPerView?: Amount; slidesPerGroup?: Amount; gap?: Amount };

  export type EqualHeight = "off" | "tallest" | "first" | "fixed";

  export type Props = BlockSectionProps & {
    ctaBackgroundColor?: string;
    ctaTextColor?: string;
    breakpoints?: { mobile?: Breakpoint; tablet?: Breakpoint; desktop?: Breakpoint };
    /** true and false are what older builds stored: true measured the cards in view. */
    equalHeight?: boolean | EqualHeight;
    /** "first": how many of the leading cards to measure. Unset follows the cards in view. */
    equalHeightCount?: Amount;
    /** "fixed": the height of every card, in px. */
    equalHeightFixed?: Amount;
    itemAspectRatio?: string;
    /** 1-based card to start on. */
    startingIndex?: Amount;
    /** Endless loop with cloned cards. Needs more cards than are visible. */
    loop?: boolean;
    /** Name read out by screen readers. Defaults to the first heading plus "carousel". */
    label?: string;
    arrows?: {
      show?: boolean;
      /** inline: beside the cards, overlay: over them, grouped: next to the dots */
      position?: "inline" | "overlay" | "grouped";
      vertical?: "top" | "center" | "bottom";
      /** Distance from the edge, in px */
      inset?: Amount;
      hoverReveal?: boolean;
      /** Keep arrows at the ends, dimmed, instead of hiding them */
      persistent?: boolean;
      /** Shape of the arrow buttons. "default" is a tall rectangle, or a circle when the arrows are grouped. */
      shape?: "default" | "circle" | "squared" | "squared-rounded";
    };
    dots?: {
      show?: boolean;
      style?: "dots" | "pill" | "fraction";
      /** With many cards, only a few dots are full size */
      shrink?: boolean;
      vertical?: "top" | "bottom";
      align?: "start" | "center" | "end";
      overlay?: boolean;
    };
    autoplay?: {
      enabled?: boolean;
      seconds?: Amount;
      button?: boolean;
      pauseOnHover?: boolean;
      pauseOnFocus?: boolean;
      stopOnInteraction?: boolean;
      stopOnLastSlide?: boolean;
      reverse?: boolean;
    };
  };

  let {
    headings,
    headingGap,
    titleAlignment = "center",
    headingLevel = 2,
    title,
    // No default: the shim must tell "unset" from "md", or an unset size would
    // migrate as an explicit token.
    titleSize,
    titleColor,
    titleWeight,
    titleLink,
    backgroundColor = "#f6f5f1",
    layout,
    hero,
    imagePlacement = "above",
    ctaBackgroundColor,
    ctaTextColor,
    breakpoints = {
      mobile: { slidesPerView: 2.5, slidesPerGroup: 2 },
      tablet: { slidesPerView: 4, slidesPerGroup: 4 },
      desktop: { slidesPerView: 5, slidesPerGroup: 5 },
    },
    equalHeight = "off",
    equalHeightCount,
    equalHeightFixed,
    itemAspectRatio,
    startingIndex,
    loop = false,
    label,
    arrows = {},
    dots = {},
    autoplay = {},
    children,
    ...restProps
  }: Props = $props();

  const inlineStyle = $derived([
    ctaBackgroundColor && `--product-card-cta-bg-color: ${ctaBackgroundColor}`,
    ctaTextColor && `--product-card-cta-text-color: ${ctaTextColor}`,
  ].filter(Boolean).join("; "));

  /** A number from a number or a string like "16px". NaN when it is neither. */
  function toNumber(value: Amount | undefined | null): number {
    if (value === undefined || value === null || value === "") return NaN;
    return typeof value === "number" ? value : parseFloat(value);
  }

  function pick(value: Amount | undefined | null, fallback: number): number {
    const n = toNumber(value);
    return Number.isFinite(n) ? n : fallback;
  }

  const resolvedBreakpoints = $derived.by(() => {
    const bp = breakpoints ?? {};
    const defaults = { mobile: 2.5, tablet: 4, desktop: 5 } as const;

    // Space between cards: each size uses the one before it until it sets its own
    const mobileGap = pick(bp.mobile?.gap, 16);
    const tabletGap = pick(bp.tablet?.gap, mobileGap);
    const desktopGap = pick(bp.desktop?.gap, tabletGap);

    const resolve = (size: Breakpoint | undefined, fallback: number, gap: number) => {
      const slidesPerView = pick(size?.slidesPerView, fallback);
      return {
        slidesPerView,
        slidesPerGroup: Math.max(1, Math.floor(pick(size?.slidesPerGroup, slidesPerView))),
        gap: `${gap}px`,
      };
    };

    return {
      [BREAKPOINTS.mobile]: resolve(bp.mobile, defaults.mobile, mobileGap),
      [BREAKPOINTS.tablet]: resolve(bp.tablet, defaults.tablet, tabletGap),
      [BREAKPOINTS.desktop]: resolve(bp.desktop, defaults.desktop, desktopGap),
    };
  });

  // The same per-device values for the CSS below, which lays the cards out before the carousel script has run.
  // The script reads the breakpoints attribute, which CSS cannot, so they are also sent as variables.
  const preload = $derived({
    m: resolvedBreakpoints[BREAKPOINTS.mobile],
    t: resolvedBreakpoints[BREAKPOINTS.tablet],
    d: resolvedBreakpoints[BREAKPOINTS.desktop],
  });

  // Accessible name: the author's, or the first heading's text
  const carouselLabel = $derived.by(() => {
    if (label?.trim()) return label.trim();
    const first = headings?.[0]?.text?.trim();
    return first ? `${first} carousel` : "Collection carousel";
  });

  // The dots and the arrows share one row when the arrows are grouped, so the row's placement is sent to both
  const placement = $derived({
    vertical: dots.vertical ?? "bottom",
    horizontal: dots.align ?? "center",
    overlay: dots.overlay ?? false,
  });

  const controlsAttr = $derived.by(() => {
    if (arrows.show === false) return "false";
    const mode = arrows.position ?? "inline";
    return JSON.stringify({
      mode,
      vertical: arrows.vertical ?? "center",
      inset: `${pick(arrows.inset, 4)}px`,
      hoverReveal: arrows.hoverReveal ?? true,
      persistent: arrows.persistent ?? false,
      ...(mode === "grouped" ? { placement } : {}),
    });
  });

  // "default" writes no attribute, so the carousel picks its own look for the arrow position
  const buttonShapeAttr = $derived(arrows.shape && arrows.shape !== "default" ? arrows.shape : undefined);

  const paginationAttr = $derived(
    dots.show === false
      ? "false"
      : JSON.stringify({
          variant: dots.style ?? "dots",
          dynamicDots: dots.shrink ?? true,
          placement,
        })
  );

  const autoplayAttr = $derived(
    autoplay.enabled
      ? JSON.stringify({
          // The carousel won't go below half a second
          delay: Math.round(Math.max(0.5, pick(autoplay.seconds, 5)) * 1000),
          button: autoplay.button ?? true,
          pauseOnHover: autoplay.pauseOnHover ?? true,
          pauseOnFocus: autoplay.pauseOnFocus ?? true,
          stopOnInteraction: autoplay.stopOnInteraction ?? true,
          stopOnLastSlide: autoplay.stopOnLastSlide ?? false,
          reverse: autoplay.reverse ?? false,
        })
      : undefined
  );

  // equal-height and equal-height-samples for the carousel
  const equalHeightAttrs = $derived.by(() => {
    const legacy = equalHeight === true;
    const mode: EqualHeight = legacy ? "first" : equalHeight === false || !equalHeight ? "off" : equalHeight;
    const count = toNumber(equalHeightCount);

    if (mode === "tallest") return { height: "uniform", samples: "9999" };
    if (mode === "first") {
      // Older builds measured the cards in view, which is what an unset count still means for them
      const samples = Number.isFinite(count) ? count : legacy ? undefined : 3;
      return { height: "uniform", samples: samples === undefined ? undefined : String(Math.max(1, Math.floor(samples))) };
    }
    if (mode === "fixed") return { height: `${pick(equalHeightFixed, 400)}px`, samples: undefined };
    return { height: undefined, samples: undefined };
  });

  const startingAttr = $derived.by(() => {
    const n = Math.floor(toNumber(startingIndex));
    return Number.isFinite(n) && n > 1 ? String(n) : undefined;
  });

  onMount(async () => {
    await import("#lib/components/web-components/wcag-ui-carousel.js");
    await import("#lib/components/web-components/wcag-ui-carousel-item.js");
  });
</script>

<BlockSection
  {headings}
  {headingGap}
  {titleAlignment}
  {headingLevel}
  {title}
  {titleSize}
  {titleColor}
  {titleWeight}
  {titleLink}
  {backgroundColor}
  {layout}
  {hero}
  {imagePlacement}
  style={inlineStyle}
  {...restProps}
>
  <div
    class="spn-ui-collection-block__content"
    style:--wcag-ui-carousel-item-aspect-ratio={itemAspectRatio}
    style:--spn-ui-collection-cards-m={preload.m.slidesPerView || 1}
    style:--spn-ui-collection-cards-t={preload.t.slidesPerView || 1}
    style:--spn-ui-collection-cards-d={preload.d.slidesPerView || 1}
    style:--spn-ui-collection-gap-m={preload.m.gap}
    style:--spn-ui-collection-gap-t={preload.t.gap}
    style:--spn-ui-collection-gap-d={preload.d.gap}
  >
    <wcag-ui-carousel
      label={carouselLabel}
      breakpoints={JSON.stringify(resolvedBreakpoints)}
      controls={controlsAttr}
      button-shape={buttonShapeAttr}
      pagination={paginationAttr}
      autoplay={autoplayAttr}
      loop={loop ? "" : undefined}
      starting-index={startingAttr}
      equal-height={equalHeightAttrs.height}
      equal-height-samples={equalHeightAttrs.samples}
    >
      {@render children?.()}
    </wcag-ui-carousel>
  </div>
</BlockSection>

<style>
  .spn-ui-collection-block__content {
    box-sizing: border-box;
    padding-inline: 0.25rem;
  }

  /*
    Until the carousel script has run, the element is unknown and its cards would stack as plain inline content.
    This puts them in one row at the width the script will use, so nothing jumps when it takes over. The row scrolls,
    so the cards are still reachable if the script never loads. It stops matching the moment the element is defined.
    The arrows' side space is not counted here, so inline arrows make the real cards a little narrower.
    668 / 1025 mirror BREAKPOINTS.tablet / .desktop. CSS can't read the JS constant, so keep these in sync with
    #lib/constants/breakpoints.js.
  */
  wcag-ui-carousel:not(:defined) {
    --cards: var(--spn-ui-collection-cards-m);
    --gap: var(--spn-ui-collection-gap-m);

    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: calc((100% - (var(--cards) - 1) * var(--gap)) / var(--cards));
    column-gap: var(--gap);
    align-items: start;
    overflow-x: auto;
    scrollbar-width: none;
  }

  @media (min-width: 668px) {
    wcag-ui-carousel:not(:defined) {
      --cards: var(--spn-ui-collection-cards-t);
      --gap: var(--spn-ui-collection-gap-t);
    }
  }

  @media (min-width: 1025px) {
    wcag-ui-carousel:not(:defined) {
      --cards: var(--spn-ui-collection-cards-d);
      --gap: var(--spn-ui-collection-gap-d);
    }
  }
</style>
