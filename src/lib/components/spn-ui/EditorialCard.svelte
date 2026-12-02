<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { BREAKPOINTS } from "#lib/constants/breakpoints.js";
  import Image from "#lib/components/wcag-ui/Image.svelte";

  type OverlayPlacement =
    | "top-left"    | "top-center"    | "top-right"
    | "inline-left" | "center"        | "inline-right"
    | "bottom-left" | "bottom-center" | "bottom-right";

  type ResponsivePlacement = {
    mobile?: OverlayPlacement;
    tablet?: OverlayPlacement;
    desktop?: OverlayPlacement;
  };

  type ResponsivePadding = {
    mobile?: string;
    tablet?: string;
    desktop?: string;
  };

  type OverlayConfig = {
    placement?: OverlayPlacement | ResponsivePlacement;
    padding?: string | ResponsivePadding;
  };

  type ImageSources = {
    mobile?: string;
    tablet?: string;
    desktop?: string;
  };

  type TextAlignment = "left" | "center" | "right";
  type Shape = "squared" | "rounded" | "curved";

  /** Corner radius for each shape. "rounded" is 1rem, what the card had before it had a shape. */
  const SHAPE_RADIUS: Record<Shape, string> = { squared: ".25rem", rounded: "1rem", curved: "1.5rem" };
  type AlignmentResult = { align: string; justify: string };

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "hidden"> & {
    children?: Snippet;
    headline?: string;
    subhead?: string;
    supportingText?: string;
    images?: ImageSources;
    editoralcardActions?: Snippet;
    overlay?: OverlayConfig;
    href?: string;
    alt?: string;
    textAlignment?: TextAlignment;
    shape?: Shape;
    backgroundColor?: string;
    textColor?: string;
    hidden?: { desktop: boolean; tablet: boolean; mobile: boolean };
    spanColumn?: { desktop: string; tablet: string; mobile: string };
    spanRow?: { desktop: string; tablet: string; mobile: string };
  };

  let {
    children,
    headline,
    subhead,
    supportingText,
    images,
    editoralcardActions,
    overlay,
    href,
    alt = "",
    textAlignment = "center",
    shape = "rounded",
    backgroundColor = "#fff",
    textColor = "#212121",
    hidden = { desktop: false, tablet: false, mobile: false },
    spanColumn = { desktop: "span 3", tablet: "span 4", mobile: "span 6" },
    spanRow = { desktop: "span 1", tablet: "span 1", mobile: "span 1" },
    ...restProps
  }: Props = $props();

  function normalizePlacement(
    placement: OverlayPlacement | ResponsivePlacement | undefined
  ): Required<ResponsivePlacement> {
    if (!placement) return { mobile: "top-left", tablet: "top-left", desktop: "top-left" };
    if (typeof placement === "string") return { mobile: placement, tablet: placement, desktop: placement };

    const mobile = placement.mobile || "top-left";
    const tablet = placement.tablet || mobile;
    const desktop = placement.desktop || tablet;

    return { mobile, tablet, desktop };
  }

  function placementToAlign(placement: OverlayPlacement): AlignmentResult {
    const map: Record<OverlayPlacement, AlignmentResult> = {
      "top-left":      { align: "flex-start", justify: "flex-start" },
      "top-center":    { align: "flex-start", justify: "center" },
      "top-right":     { align: "flex-start", justify: "flex-end" },
      "inline-left":   { align: "center",     justify: "flex-start" },
      "center":        { align: "center",     justify: "center" },
      "inline-right":  { align: "center",     justify: "flex-end" },
      "bottom-left":   { align: "flex-end",   justify: "flex-start" },
      "bottom-center": { align: "flex-end",   justify: "center" },
      "bottom-right":  { align: "flex-end",   justify: "flex-end" },
    };
    return map[placement] ?? { align: "flex-start", justify: "flex-start" };
  }

  const resolvedImages = $derived.by(() => {
    const mobile = images?.mobile ?? "";
    const tablet = images?.tablet || mobile;
    const desktop = images?.desktop || tablet;
    return { mobile, tablet, desktop };
  });

  const resolvedSpanColumn = $derived.by(() => {
    const mobile = spanColumn?.mobile ?? "span 6";
    const tablet = spanColumn?.tablet || mobile;
    const desktop = spanColumn?.desktop || tablet;
    return { mobile, tablet, desktop };
  });

  const resolvedSpanRow = $derived.by(() => {
    const mobile = spanRow?.mobile ?? "span 1";
    const tablet = spanRow?.tablet || mobile;
    const desktop = spanRow?.desktop || tablet;
    return { mobile, tablet, desktop };
  });

  const overlayPlacement = $derived(normalizePlacement(overlay?.placement));

  const resolvedOverlayPadding = $derived.by(() => {
    const p = overlay?.padding;
    if (!p) return { mobile: "0.5rem", tablet: "0.5rem", desktop: "0.5rem" };
    if (typeof p === "string") return { mobile: p, tablet: p, desktop: p };
    const mobile = p.mobile ?? "0.5rem";
    const tablet = p.tablet || mobile;
    const desktop = p.desktop || tablet;
    return { mobile, tablet, desktop };
  });

  const tag = $derived(href ? "a" : "div");
  // A value the editor doesn't offer falls back to rounded, the look before shapes
  const radius = $derived(SHAPE_RADIUS[shape] ?? SHAPE_RADIUS.rounded);
</script>

<div
  class="spn-ui-editorial-card"
  class:spn-ui-editorial-card--textAlignment-left={textAlignment === "left"}
  class:spn-ui-editorial-card--textAlignment-right={textAlignment === "right"}
  style:--spn-ui-editoralcard-column-m={resolvedSpanColumn.mobile}
  style:--spn-ui-editoralcard-column-t={resolvedSpanColumn.tablet}
  style:--spn-ui-editoralcard-column-d={resolvedSpanColumn.desktop}
  style:--spn-ui-editoralcard-row-m={resolvedSpanRow.mobile}
  style:--spn-ui-editoralcard-row-t={resolvedSpanRow.tablet}
  style:--spn-ui-editoralcard-row-d={resolvedSpanRow.desktop}
  style:--spn-ui-editoralcard-radius={radius}
  style:--spn-ui-editoralcard-background={backgroundColor}
  style:--spn-ui-editoralcard-color={textColor}
  style:--spn-ui-editoralcard-display-m={hidden.mobile ? "none" : "block"}
  style:--spn-ui-editoralcard-display-t={hidden.tablet ? "none" : "block"}
  style:--spn-ui-editoralcard-display-d={hidden.desktop ? "none" : "block"}
  style:--spn-ui-editorialcard-overlay-align-m={placementToAlign(overlayPlacement.mobile).align}
  style:--spn-ui-editorialcard-overlay-justify-m={placementToAlign(overlayPlacement.mobile).justify}
  style:--spn-ui-editorialcard-overlay-align-t={placementToAlign(overlayPlacement.tablet).align}
  style:--spn-ui-editorialcard-overlay-justify-t={placementToAlign(overlayPlacement.tablet).justify}
  style:--spn-ui-editorialcard-overlay-align-d={placementToAlign(overlayPlacement.desktop).align}
  style:--spn-ui-editorialcard-overlay-justify-d={placementToAlign(overlayPlacement.desktop).justify}
  style:--spn-ui-editorialcard-overlay-padding-m={resolvedOverlayPadding.mobile}
  style:--spn-ui-editorialcard-overlay-padding-t={resolvedOverlayPadding.tablet}
  style:--spn-ui-editorialcard-overlay-padding-d={resolvedOverlayPadding.desktop}
  {...restProps}
>
  <svelte:element this={tag} class="spn-ui-editorial-card__link" href={href || undefined}>
    <div class="spn-ui-editorial-card__media-container">
      {#if children}
        <div class="spn-ui-editorial-card__overlay">
          {@render children()}
        </div>
      {/if}
      <picture class="spn-ui-editorial-card__media">
        <source
          media="(min-width: {BREAKPOINTS.desktop}px)"
          srcset={resolvedImages.desktop}
        />
        <source
          media="(min-width: {BREAKPOINTS.tablet}px)"
          srcset={resolvedImages.tablet}
        />
        <Image src={resolvedImages.mobile} {alt} width={280} height={280} />
      </picture>
    </div>

    {#if headline || subhead || supportingText}
      <div class="spn-ui-editorial-card__content">
        {#if headline && subhead}
          <hgroup class="spn-ui-editorial-card__heading-group">
            <h3 class="spn-ui-editorial-card__headline">{headline}</h3>
            <p class="spn-ui-editorial-card__subhead">{subhead}</p>
          </hgroup>
        {:else if headline}
          <h3 class="spn-ui-editorial-card__headline">{headline}</h3>
        {:else if subhead}
          <p class="spn-ui-editorial-card__subhead">{subhead}</p>
        {/if}
        {#if supportingText}
          <div class="spn-ui-editorial-card__supportingText">
            {supportingText}
          </div>
        {/if}
      </div>
    {/if}
  </svelte:element>

  {#if editoralcardActions}
    <div class="spn-ui-editorial-card__actions">
      {@render editoralcardActions()}
    </div>
  {/if}
</div>

<style>
  /* --- Variables --- */
  .spn-ui-editorial-card {
    --spn-ui-editoralcard-display-m: block;
    --spn-ui-editoralcard-display-t: block;
    --spn-ui-editoralcard-display-d: block;
    --spn-ui-editoralcard-background: #fff;
    --spn-ui-editoralcard-color: #212121;
    --spn-ui-editoralcard-radius: 1rem;
    --spn-ui-editoralcard-column-m: span 6;
    --spn-ui-editoralcard-column-t: span 4;
    --spn-ui-editoralcard-column-d: span 3;
    --spn-ui-editoralcard-row-m: span 1;
    --spn-ui-editoralcard-row-t: span 1;
    --spn-ui-editoralcard-row-d: span 1;
    --spn-ui-editoralcard-text-alignment: center;
    --spn-ui-editoralcard-font-family: system-ui, -apple-system,
      BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif,
      "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
    --spn-ui-editorialcard-overlay-align-m: flex-start;
    --spn-ui-editorialcard-overlay-justify-m: flex-start;
    --spn-ui-editorialcard-overlay-align-t: flex-start;
    --spn-ui-editorialcard-overlay-justify-t: flex-start;
    --spn-ui-editorialcard-overlay-align-d: flex-start;
    --spn-ui-editorialcard-overlay-justify-d: flex-start;
    --spn-ui-editorialcard-overlay-padding-m: 0.5rem;
    --spn-ui-editorialcard-overlay-padding-t: 0.5rem;
    --spn-ui-editorialcard-overlay-padding-d: 0.5rem;
    --spn-ui-editorialcard-overlay-bg: ;
  }

  /* --- Base --- */
  .spn-ui-editorial-card {
    position: relative;
    background-color: var(--spn-ui-editoralcard-background);
    font-family: var(--spn-ui-editoralcard-font-family);
    grid-column: var(--spn-ui-editoralcard-column-m);
    grid-row: var(--spn-ui-editoralcard-row-m);
    border-radius: var(--spn-ui-editoralcard-radius);
    overflow: hidden;
    height: fit-content;
    display: var(--spn-ui-editoralcard-display-m);
    text-align: var(--spn-ui-editoralcard-text-alignment);
  }

  .spn-ui-editorial-card__media-container {
    position: relative;
    overflow: hidden;
  }

  .spn-ui-editorial-card__overlay {
    position: absolute;
    inset: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    justify-content: var(--spn-ui-editorialcard-overlay-align-m);
    align-items: var(--spn-ui-editorialcard-overlay-justify-m);
    background-color: var(--spn-ui-editorialcard-overlay-bg);
    padding: var(--spn-ui-editorialcard-overlay-padding-m);
    box-sizing: border-box;
    pointer-events: none;
  }

  .spn-ui-editorial-card__overlay > :global(*) {
    pointer-events: auto;
  }

  .spn-ui-editorial-card__link,
  .spn-ui-editorial-card__link:visited {
    display: block;
    text-decoration: none;
    color: var(--spn-ui-editoralcard-color);
  }

  .spn-ui-editorial-card__link:hover,
  .spn-ui-editorial-card__link:focus-visible {
    text-decoration: underline;
    cursor: pointer;
  }

  .spn-ui-editorial-card__content {
    box-sizing: border-box;
    min-height: 3rem;
    display: flex;
    flex-flow: column nowrap;
    color: var(--spn-ui-editoralcard-color);
  }

  .spn-ui-editorial-card__content:not(:empty) {
    padding-block: 1rem;
    padding-inline: 1rem;
  }

  .spn-ui-editorial-card__headline {
    margin: 0;
    line-height: 1.4;
    font-size: 1.2rem;
  }

  .spn-ui-editorial-card__subhead {
    margin: 0;
    line-height: 1.2;
    font-weight: 500;
    font-size: 1.125rem;
  }

  .spn-ui-editorial-card__supportingText {
    font-size: 1rem;
    line-height: 1.2;
  }

  .spn-ui-editorial-card__actions {
    width: 100%;
  }

  .spn-ui-editorial-card__actions:empty {
    display: none;
  }

  /* --- Variant Modifiers --- */
  .spn-ui-editorial-card--textAlignment-left {
    --spn-ui-editoralcard-text-alignment: left;
  }

  .spn-ui-editorial-card--textAlignment-right {
    --spn-ui-editoralcard-text-alignment: right;
  }

  /* --- Responsive --- */
  @media (min-width: 668px) {
    .spn-ui-editorial-card {
      grid-column: var(--spn-ui-editoralcard-column-t);
      grid-row: var(--spn-ui-editoralcard-row-t);
      display: var(--spn-ui-editoralcard-display-t);
    }

    .spn-ui-editorial-card__overlay {
      justify-content: var(--spn-ui-editorialcard-overlay-align-t);
      align-items: var(--spn-ui-editorialcard-overlay-justify-t);
      padding: var(--spn-ui-editorialcard-overlay-padding-t);
    }
  }

  @media (min-width: 1025px) {
    .spn-ui-editorial-card {
      grid-column: var(--spn-ui-editoralcard-column-d);
      grid-row: var(--spn-ui-editoralcard-row-d);
      display: var(--spn-ui-editoralcard-display-d);
    }

    .spn-ui-editorial-card__overlay {
      justify-content: var(--spn-ui-editorialcard-overlay-align-d);
      align-items: var(--spn-ui-editorialcard-overlay-justify-d);
      padding: var(--spn-ui-editorialcard-overlay-padding-d);
    }
  }
</style>
