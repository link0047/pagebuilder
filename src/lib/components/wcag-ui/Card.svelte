<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes, HTMLAttributes } from "svelte/elements";

  type Tag = "div" | "button" | "a";
  type ButtonType = "button" | "submit" | "reset";
  type Variant = "filled" | "outlined" | "elevated";
  type Shape = "squared" | "rounded" | "curved";
  type Elevation = 0 | 1 | 2 | 3 | 4 | 5;
  type Layout = "media-top" | "media-bottom" | "horizontal";
  type HeadlineTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "span" | "div"

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children"> & Pick<HTMLAnchorAttributes, "target" | "rel" | "download" | "hreflang"> & {
    /** With `tag="button"`. */
    disabled?: boolean;
    children?: Snippet;
    header?: Snippet;
    media?: Snippet;
    content?: Snippet;
    actions?: Snippet;
    headline?: string;
    subhead?: string;
    supportingText?: string;
    shape?: Shape;
    variant?: Variant;
    elevation?: Elevation;
    layout?: Layout;
    tag?: Tag;
    hoverable?: boolean;
    disableHover?: boolean;
    headlineTag?: HeadlineTag;
    href?: string;
    type?: ButtonType;
    selected?: boolean;
  };

  let {
    class: className,
    children,
    header,
    media,
    content,
    actions,
    headline,
    subhead,
    supportingText,
    shape = "rounded",
    variant = "outlined",
    elevation,
    layout,
    tag = "div",
    hoverable = false,
    disableHover = false,
    headlineTag,
    href,
    type,
    selected,
    ...restProps
  }: Props = $props();

  function getValidElevation(elevation: Elevation | undefined, variant: Variant): Elevation {
    const defaultElevation = variant === "elevated" ? 1 : 0;
    return elevation ?? defaultElevation;
  }

  const computedElevation = $derived(getValidElevation(elevation, variant));
  const computedTag = $derived(href ? "a" : tag);
  const computedType = $derived(computedTag === "button" ? (type ?? "button") : undefined);

  // A <button> may only contain phrasing content, so its parts become spans.
  // Don't put links or buttons in a card whose tag is "button".
  const part = $derived(computedTag === "button" ? "span" : "div");
  const headingTag = $derived(computedTag === "button" ? "span" : (headlineTag ?? "span"));
</script>

<svelte:element
  this={computedTag}
  class={[
    "wcag-ui-card",
    computedTag !== "div" && !disableHover && "wcag-ui-card--interactive",
    hoverable && !disableHover && "wcag-ui-card--hoverable",
    variant !== "outlined" && `wcag-ui-card--${variant}`,
    computedElevation > 0 && `wcag-ui-card--elevation-${computedElevation}`,
    shape !== "rounded" && `wcag-ui-card--shape-${shape}`,
    layout && `wcag-ui-card--layout-${layout}`,
    className,
  ]}
  data-selected={computedTag === "button" ? selected : undefined}
  href={computedTag === "a" ? href : undefined}
  type={computedType}
  aria-pressed={computedTag === "button" ? selected : undefined}
  {...restProps}
>
  {#if media}
    <svelte:element this={part} class="wcag-ui-card__media">{@render media()}</svelte:element>
  {/if}
  {#if header}
    <svelte:element this={part} class="wcag-ui-card__header">{@render header()}</svelte:element>
  {:else if headline || subhead}
    <svelte:element this={part} class="wcag-ui-card__header">
      {#if headline}
        <svelte:element this={headingTag} class="wcag-ui-card__headline">
          {headline}
        </svelte:element>
      {/if}
      {#if subhead}<span class="wcag-ui-card__subhead">{subhead}</span>{/if}
    </svelte:element>
  {/if}
  {#if content}
    <svelte:element this={part} class="wcag-ui-card__content">{@render content()}</svelte:element>
  {:else if supportingText}
    <svelte:element this={part} class="wcag-ui-card__content">
      <svelte:element this={computedTag === "button" ? "span" : "p"} class="wcag-ui-card__supporting-text">{supportingText}</svelte:element>
    </svelte:element>
  {/if}
  {#if actions}
    <svelte:element this={part} class="wcag-ui-card__actions">{@render actions()}</svelte:element>
  {/if}
  {@render children?.()}
</svelte:element>

<style>
  /* ── Variables ── */
  .wcag-ui-card {
    /* Base dimensions */
    --wcag-ui-card-padding-block: .5rem;
    --wcag-ui-card-padding-inline: .5rem;
    --wcag-ui-card-box-shadow: none;
    --wcag-ui-card-bg-color: #fff;

    /* Typography */
    --wcag-ui-card-font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    --wcag-ui-card-font-size: 1rem;
    --wcag-ui-card-font-weight: 500;
    --wcag-ui-card-color: #333;

    /* Border styles */
    --wcag-ui-card-border-width: 1px;
    --wcag-ui-card-border-style: solid;
    --wcag-ui-card-border-color: #cac4cf;
    --wcag-ui-card-border-radius: .5rem;

    /* Layout styles */
    --wcag-ui-card-grid-template-areas:
      "header"
      "media"
      "content"
      "actions";
    --wcag-ui-card-grid-template-rows: auto auto 1fr auto;
    --wcag-ui-card-grid-template-columns: minmax(0, 1fr);

    --wcag-ui-card-header-gap: .25rem;
    --wcag-ui-card-actions-justification: flex-end;
    --wcag-ui-card-actions-gap: .5rem;

    --wcag-ui-card-headline-font-size: 1rem;
    --wcag-ui-card-headline-font-weight: 600;
    --wcag-ui-card-headline-color: inherit;
    --wcag-ui-card-subhead-font-size: .875rem;
    --wcag-ui-card-subhead-font-weight: 400;
    --wcag-ui-card-subhead-color: #666;
    --wcag-ui-card-supporting-text-font-size: .875rem;
    --wcag-ui-card-supporting-text-font-weight: 400;
    --wcag-ui-card-supporting-text-color: #666;
  }

  /* ── Base ── */
  .wcag-ui-card {
    position: relative;
    box-sizing: border-box;
    display: grid;
    grid-template-areas: var(--wcag-ui-card-grid-template-areas);
    grid-template-rows: var(--wcag-ui-card-grid-template-rows);
    grid-template-columns: var(--wcag-ui-card-grid-template-columns);
    font-family: var(--wcag-ui-card-font-family);
    font-size: var(--wcag-ui-card-font-size);
    font-weight: var(--wcag-ui-card-font-weight);
    color: var(--wcag-ui-card-color);
    background: var(--wcag-ui-card-bg-color);
    padding-block: var(--wcag-ui-card-padding-block);
    padding-inline: var(--wcag-ui-card-padding-inline);
    border: var(--wcag-ui-card-border-width) var(--wcag-ui-card-border-style) var(--wcag-ui-card-border-color);
    border-radius: var(--wcag-ui-card-border-radius);
    box-shadow: var(--wcag-ui-card-box-shadow);
  }

  /* ── Elements ── */
  .wcag-ui-card__header {
    grid-area: header;
    display: flex;
    flex-direction: column;
    gap: var(--wcag-ui-card-header-gap);
  }

  .wcag-ui-card__media {
    grid-area: media;
  }

  .wcag-ui-card__content {
    grid-area: content;
  }

  .wcag-ui-card__actions {
    grid-area: actions;
    display: flex;
    flex-direction: row;
    justify-content: var(--wcag-ui-card-actions-justification);
    align-items: center;
    gap: var(--wcag-ui-card-actions-gap);
  }

  .wcag-ui-card__headline {
    display: block;
    font-size: var(--wcag-ui-card-headline-font-size);
    font-weight: var(--wcag-ui-card-headline-font-weight);
    color: var(--wcag-ui-card-headline-color);
  }

  .wcag-ui-card__subhead {
    font-size: var(--wcag-ui-card-subhead-font-size);
    font-weight: var(--wcag-ui-card-subhead-font-weight);
    color: var(--wcag-ui-card-subhead-color);
  }

  .wcag-ui-card__supporting-text {
    display: block;
    font-size: var(--wcag-ui-card-supporting-text-font-size);
    font-weight: var(--wcag-ui-card-supporting-text-font-weight);
    color: var(--wcag-ui-card-supporting-text-color);
  }

  /* ── Variants ── */
  .wcag-ui-card--filled {
    --wcag-ui-card-bg-color: #f5f5f5;
    border-color: transparent;
  }

  .wcag-ui-card--elevated {
    border-color: transparent;
  }

  .wcag-ui-card--elevation-1 {
    --wcag-ui-card-box-shadow: 0px 1px 2px 0px rgba(0, 0, 0, 0.3), 0px 1px 3px 1px rgba(0, 0, 0, 0.15);
  }

  .wcag-ui-card--elevation-2 {
    --wcag-ui-card-box-shadow: 0px 1px 2px 0px rgba(0, 0, 0, 0.3), 0px 2px 6px 2px rgba(0, 0, 0, 0.15);
  }

  .wcag-ui-card--elevation-3 {
    --wcag-ui-card-box-shadow: 0px 4px 8px 3px rgba(0, 0, 0, 0.15), 0px 1px 3px 0px rgba(0, 0, 0, 0.30);
  }

  .wcag-ui-card--elevation-4 {
    --wcag-ui-card-box-shadow: 0px 6px 10px 4px rgba(0, 0, 0, 0.15), 0px 2px 3px 0px rgba(0, 0, 0, 0.30);
  }

  .wcag-ui-card--elevation-5 {
    --wcag-ui-card-box-shadow: 0px 8px 12px 6px rgba(0, 0, 0, 0.15), 0px 4px 4px 0px rgba(0, 0, 0, 0.30);
  }

  /* ── Shapes ── */
  .wcag-ui-card--shape-squared {
    --wcag-ui-card-border-radius: 0;
  }

  .wcag-ui-card--shape-curved {
    --wcag-ui-card-border-radius: 1rem;
    --wcag-ui-card-padding-inline: .75rem;
  }

  /* ── Layouts ── */
  .wcag-ui-card--layout-media-top {
    --wcag-ui-card-grid-template-areas:
      "media"
      "header"
      "content"
      "actions";
  }

  .wcag-ui-card--layout-media-bottom {
    --wcag-ui-card-grid-template-areas:
      "header"
      "content"
      "actions"
      "media";
    --wcag-ui-card-grid-template-rows: auto 1fr auto auto;
  }

  .wcag-ui-card--layout-horizontal {
    --wcag-ui-card-grid-template-areas:
      "media header"
      "media content"
      "media actions";
    --wcag-ui-card-grid-template-rows: auto 1fr auto;
    --wcag-ui-card-grid-template-columns: auto minmax(0, 1fr);
  }

  /* ── States ── */
  .wcag-ui-card--hoverable,
  .wcag-ui-card--interactive {
    cursor: pointer;
    transition: box-shadow 200ms ease, transform 200ms ease;
  }

  button.wcag-ui-card--interactive {
    appearance: none;
    touch-action: manipulation;
    user-select: none;
  }

  .wcag-ui-card--interactive:focus-visible {
    outline: 3px solid var(--wcag-ui-focus-color, #007acc);
    outline-offset: 2px;
  }

  :is(.wcag-ui-card--interactive, .wcag-ui-card--hoverable):hover {
    --wcag-ui-card-box-shadow: 0px 4px 8px 3px rgba(0, 0, 0, 0.15), 0px 1px 3px 0px rgba(0, 0, 0, 0.30);
  }

  :is(.wcag-ui-card--interactive, .wcag-ui-card--hoverable):active {
    transform: translateY(1px);
  }

  .wcag-ui-card:is([aria-disabled="true"], :disabled) {
    opacity: 0.38;
    pointer-events: none;
  }

  .wcag-ui-card[data-selected="true"] {
    --wcag-ui-card-border-color: currentColor;
    --wcag-ui-card-border-width: 2px;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-card--interactive {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    /* The filled and elevated variants have no border of their own, only a fill or a shadow */
    .wcag-ui-card:is(.wcag-ui-card--filled, .wcag-ui-card--elevated) {
      border-color: CanvasText;
    }

    .wcag-ui-card--interactive:focus-visible {
      outline-color: Highlight;
    }
  }

  @media (prefers-contrast: more) {
    .wcag-ui-card {
      --wcag-ui-card-border-color: #000;
      --wcag-ui-card-border-width: 2px;
    }
  }
</style>
