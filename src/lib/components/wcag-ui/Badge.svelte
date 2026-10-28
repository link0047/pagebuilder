<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import type { ChoiceColor, ChoiceSize } from "./choice.types";

  type Placement = "top-end" | "top-start" | "bottom-end" | "bottom-start";
  type Overlap = "rectangular" | "circle";
  type Variant = "counter" | "online" | "status";
  type Appearance = "filled" | "outlined";
  type Status = "verified" | "online" | "away" | "busy" | "offline";

  export type Props = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
    /**
     * `counter`: a count or short text, on a corner or on its own. `online`: a presence dot on the
     * bottom corner of an avatar. `status`: a small marker from `status`, such as a verified check.
     */
    variant?: Variant;
    /** For `variant="status"`. */
    status?: Status;
    /** The count or text. Numbers above `max` show as `max+`. */
    value?: number | string;
    /** The largest number shown as is. */
    max?: number;
    /** A small dot with no content: online, offline, "has updates". */
    dot?: boolean;
    /** Show a count of 0. By default it hides. */
    showZero?: boolean;
    /** Hide the badge without removing the element it sits on. */
    invisible?: boolean;
    /** Each variant has its own default: `info` for a counter, `success` for online, and the status's color. */
    color?: ChoiceColor;
    size?: ChoiceSize;
    appearance?: Appearance;
    /** Where it floats on the element it wraps. `bottom-end` for `online`, `top-end` otherwise. */
    placement?: Placement;
    /** `circle` pulls the badge in onto the curve of a round avatar or button. The default for `online`. */
    overlap?: Overlap;
    /**
     * What the badge means, in words: "5 unread messages", "Online". It is read instead of the
     * visible text. A dot with no label is decorative and hidden from assistive technology.
     */
    label?: string;
    /** Announce changes to the value. Off by default, because a count that updates often is noisy. */
    live?: boolean;
    /** Icon content, such as a verified check. */
    icon?: Snippet;
    /** The element the badge floats on. Without it the badge is a plain inline pill. */
    children?: Snippet<[{ labelId: string }]>;
  };

  const generatedId = $props.id();

  let {
    variant = "counter",
    status = "verified",
    value,
    max = 99,
    dot: dotProp = false,
    showZero = false,
    invisible = false,
    color: colorProp,
    size = "sm",
    appearance = "filled",
    placement: placementProp,
    overlap: overlapProp,
    label,
    live = false,
    icon,
    children,
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const id = $derived(idProp ?? generatedId);
  const labelId = $derived(`${id}-label`);

  const STATUS_COLORS: Record<Status, ChoiceColor> = {
    verified: "info",
    online: "success",
    away: "warning",
    busy: "danger",
    offline: "secondary",
  };

  const verified = $derived(variant === "status" && status === "verified");
  // Online and status markers are dots; a verified check is an icon.
  const dot = $derived(dotProp || variant === "online" || (variant === "status" && !verified));
  const indicator = $derived(variant !== "counter");
  const color = $derived(
    colorProp ?? (variant === "online" ? "success" : variant === "status" ? STATUS_COLORS[status] : "info")
  );
  const placement = $derived(placementProp ?? (variant === "online" ? "bottom-end" : "top-end"));
  const overlap = $derived(overlapProp ?? (variant === "online" ? "circle" : "rectangular"));

  const text = $derived.by(() => {
    if (indicator || dot || value === undefined || value === null || value === "") return "";
    if (typeof value === "number") return value > max ? `${max}+` : String(value);
    return value;
  });

  const hasContent = $derived(dot || verified || !!icon || text !== "");
  const empty = $derived(variant === "counter" && typeof value === "number" && value === 0 && !showZero && !dot && !icon);
  const visible = $derived(hasContent && !empty && !invisible);

  // A single character or an icon makes a circle, not a pill.
  const round = $derived(dot || verified || !!icon || [...text].length <= 1);
  // A dot with no words means nothing to a screen reader, and would only add noise.
  const decorative = $derived(!label && dot && !restProps["aria-label"] && !restProps["aria-labelledby"]);
</script>

{#snippet badge()}
  <span
    {...restProps}
    {id}
    class={[
      "wcag-ui-badge",
      `wcag-ui-badge--variant-${variant}`,
      appearance === "outlined" && "wcag-ui-badge--outlined",
      color !== "info" && `wcag-ui-badge--${color}`,
      variant === "status" && status === "offline" && !colorProp && "wcag-ui-badge--offline",
      size !== "sm" && `wcag-ui-badge--size-${size}`,
      dot && "wcag-ui-badge--dot",
      verified && "wcag-ui-badge--verified",
      indicator && "wcag-ui-badge--indicator",
      round && "wcag-ui-badge--round",
      children && "wcag-ui-badge--anchored",
      children && `wcag-ui-badge--${placement}`,
      children && overlap === "circle" && "wcag-ui-badge--overlap-circle",
      className,
    ]}
    role={live ? "status" : undefined}
    aria-hidden={decorative ? "true" : undefined}
  >
    {#if label}
      <span id={labelId} class="wcag-ui-badge__label">{label}</span>
    {/if}
    {#if dot}
      <!-- The dot is the whole badge. -->
    {:else if icon}
      <span class="wcag-ui-badge__icon" aria-hidden="true">{@render icon()}</span>
    {:else if verified}
      <svg class="wcag-ui-badge__verified" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
        <path fill-rule="evenodd" d="M23 12l-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.69L23 12zm-12.91 4.72l-3.8-3.81 1.48-1.48 2.32 2.33 5.85-5.87 1.48 1.48-7.33 7.35z" />
      </svg>
    {:else}
      <span class="wcag-ui-badge__content" aria-hidden={label ? "true" : undefined}>{text}</span>
    {/if}
  </span>
{/snippet}

{#if children}
  <span class="wcag-ui-badge-anchor">
    {@render children({ labelId })}
    {#if visible}
      {@render badge()}
    {/if}
  </span>
{:else if visible}
  {@render badge()}
{/if}

<style>
  /*
   * Sizing
   * Public variables (set on the badge or any ancestor to override the `size` prop):
   *   --wcag-ui-badge-height
   *   --wcag-ui-badge-dot-size
   *   --wcag-ui-badge-font-size
   *   --wcag-ui-badge-padding-inline
   * They have no defaults here, so they only apply when someone sets them.
   */

  /* ── Variables ── */
  :root {
    --wcag-ui-badge-bg-color: #0062d1;
    --wcag-ui-badge-color: #fff;
    /* The ring around the badge keeps it readable where it overlaps an avatar or a button. */
    --wcag-ui-badge-border-color: #fff;
    --wcag-ui-badge-border-width: 2px;
    --wcag-ui-badge-font-weight: 600;
    --wcag-ui-badge-font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    --wcag-ui-badge-z-index: 1;
    --wcag-ui-badge-transition-duration: 0.2s;
    --wcag-ui-badge-transition-timing: cubic-bezier(0.4, 0, 0.2, 1);
  }

  /* ── Base ── */
  .wcag-ui-badge-anchor {
    position: relative;
    display: inline-flex;
    flex-shrink: 0;
    vertical-align: middle;
    /* Flips the badge's offset in right-to-left layouts. */
    --wcag-ui-badge-direction: 1;
  }

  .wcag-ui-badge-anchor:dir(rtl) {
    --wcag-ui-badge-direction: -1;
  }

  .wcag-ui-badge {
    /* A public variable wins if a parent sets it; otherwise the size class, then the `sm` default. */
    --_height: var(--wcag-ui-badge-height, var(--_size-height, 1.25rem));
    --_dot-size: var(--wcag-ui-badge-dot-size, var(--_size-dot, 0.75rem)); /* sm: 12px */
    --_font-size: var(--wcag-ui-badge-font-size, var(--_size-font, 0.6875rem));
    --_padding-inline: var(--wcag-ui-badge-padding-inline, var(--_size-padding, 0.375rem));

    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: var(--_height);
    height: var(--_height);
    padding-inline: var(--_padding-inline);
    border: var(--wcag-ui-badge-border-width) solid var(--wcag-ui-badge-border-color);
    border-radius: 9999px;
    background-color: var(--wcag-ui-badge-bg-color);
    color: var(--wcag-ui-badge-color);
    font-family: var(--wcag-ui-badge-font-family);
    font-size: var(--_font-size);
    font-weight: var(--wcag-ui-badge-font-weight);
    line-height: 1;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    animation: wcag-ui-badge-pop var(--wcag-ui-badge-transition-duration) var(--wcag-ui-badge-transition-timing);
  }

  /* ── Elements ── */
  .wcag-ui-badge__label {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border-width: 0;
  }

  .wcag-ui-badge__icon {
    display: inline-flex;
    width: 0.75em;
    height: 0.75em;
    font-size: calc(var(--_height) * 0.7);
  }

  .wcag-ui-badge__icon :global(svg) {
    width: 100%;
    height: 100%;
    fill: currentColor;
  }

  /* ── Variants ── */
  /* On its own a marker has nothing to separate it from, so it has no ring. */
  .wcag-ui-badge--indicator:not(.wcag-ui-badge--anchored) {
    border-width: 0;
  }

  /* The verified mark is the starburst itself, not a pill with a check in it. */
  .wcag-ui-badge--verified {
    width: calc(var(--_height) * 0.8);
    min-width: 0;
    height: calc(var(--_height) * 0.8);
    padding: 0;
    border-color: transparent;
    background-color: transparent;
  }

  .wcag-ui-badge--verified.wcag-ui-badge--anchored {
    border-width: 0;
  }

  .wcag-ui-badge__verified {
    width: 100%;
    height: 100%;
    fill: var(--wcag-ui-badge-bg-color);
  }

  .wcag-ui-badge--outlined {
    border-color: var(--wcag-ui-badge-bg-color);
    background-color: var(--wcag-ui-badge-border-color);
    color: var(--wcag-ui-badge-outlined-color, var(--wcag-ui-badge-bg-color));
  }

  .wcag-ui-badge--round {
    width: var(--_height);
    padding-inline: 0;
  }

  .wcag-ui-badge--dot {
    width: var(--_dot-size);
    min-width: 0;
    height: var(--_dot-size);
    padding: 0;
  }

  /* ── Colors ── */
  /* Offline is a quiet gray that still reads against white (3:1). */
  .wcag-ui-badge--secondary.wcag-ui-badge--offline {
    --wcag-ui-badge-bg-color: #8a8b8e;
  }

  .wcag-ui-badge--default {
    --wcag-ui-badge-bg-color: var(--wcag-ui-neutral-color, #333335);
  }

  .wcag-ui-badge--primary {
    --wcag-ui-badge-bg-color: #2a508f;
  }

  .wcag-ui-badge--secondary {
    --wcag-ui-badge-bg-color: #e5e6e7;
    --wcag-ui-badge-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-badge-outlined-color: var(--wcag-ui-neutral-color, #333335);
  }

  .wcag-ui-badge--success {
    --wcag-ui-badge-bg-color: #008a00;
    --wcag-ui-badge-outlined-color: #006b00;
  }

  .wcag-ui-badge--warning {
    --wcag-ui-badge-bg-color: #ffb224;
    --wcag-ui-badge-color: #4c2100;
    --wcag-ui-badge-outlined-color: #4c2100;
  }

  .wcag-ui-badge--danger {
    --wcag-ui-badge-bg-color: var(--wcag-ui-error-color, #cb2a2f);
  }

  /* ── Sizes ── */
  /* Dot sizes step by 4px: xs 8, sm 12, md 16, lg 20, xl 24. `sm` is the fallback on .wcag-ui-badge. */
  .wcag-ui-badge--size-xs {
    --_size-height: 1rem;
    --_size-dot: 0.5rem; /* 8px */
    --_size-font: 0.625rem;
    --_size-padding: 0.25rem;
  }

  .wcag-ui-badge--size-md {
    --_size-height: 1.5rem;
    --_size-dot: 1rem; /* 16px */
    --_size-font: 0.75rem;
    --_size-padding: 0.5rem;
  }

  .wcag-ui-badge--size-lg {
    --_size-height: 1.75rem;
    --_size-dot: 1.25rem; /* 20px */
    --_size-font: 0.8125rem;
    --_size-padding: 0.5rem;
  }

  .wcag-ui-badge--size-xl {
    --_size-height: 2rem;
    --_size-dot: 1.5rem; /* 24px */
    --_size-font: 0.875rem;
    --_size-padding: 0.625rem;
  }

  /* ── Placement ── */
  .wcag-ui-badge--anchored {
    position: absolute;
    z-index: var(--wcag-ui-badge-z-index);
    /* Half the badge hangs past the corner. */
    translate: calc(var(--wcag-ui-badge-direction, 1) * var(--_x)) var(--_y);
  }

  .wcag-ui-badge--top-end {
    --_x: 50%;
    --_y: -50%;
    inset-block-start: 0;
    inset-inline-end: 0;
  }

  .wcag-ui-badge--top-start {
    --_x: -50%;
    --_y: -50%;
    inset-block-start: 0;
    inset-inline-start: 0;
  }

  .wcag-ui-badge--bottom-end {
    --_x: 50%;
    --_y: 50%;
    inset-block-end: 0;
    inset-inline-end: 0;
  }

  .wcag-ui-badge--bottom-start {
    --_x: -50%;
    --_y: 50%;
    inset-block-end: 0;
    inset-inline-start: 0;
  }

  .wcag-ui-badge--overlap-circle.wcag-ui-badge--top-end,
  .wcag-ui-badge--overlap-circle.wcag-ui-badge--top-start {
    inset-block-start: 14%;
  }

  .wcag-ui-badge--overlap-circle.wcag-ui-badge--bottom-end,
  .wcag-ui-badge--overlap-circle.wcag-ui-badge--bottom-start {
    inset-block-end: 14%;
  }

  .wcag-ui-badge--overlap-circle.wcag-ui-badge--top-end,
  .wcag-ui-badge--overlap-circle.wcag-ui-badge--bottom-end {
    inset-inline-end: 14%;
  }

  .wcag-ui-badge--overlap-circle.wcag-ui-badge--top-start,
  .wcag-ui-badge--overlap-circle.wcag-ui-badge--bottom-start {
    inset-inline-start: 14%;
  }

  /* ── Accessibility ── */
  @keyframes wcag-ui-badge-pop {
    from {
      scale: 0.6;
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-badge {
      animation: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-badge {
      forced-color-adjust: none;
      border-color: Canvas;
      background-color: CanvasText;
      color: Canvas;
    }

    /* The ring is what separates it from the element underneath. */
    .wcag-ui-badge--verified {
      border-width: 0;
      background-color: transparent;
    }

    .wcag-ui-badge__verified {
      fill: CanvasText;
    }

    .wcag-ui-badge--outlined {
      border-color: CanvasText;
      background-color: Canvas;
      color: CanvasText;
    }
  }
</style>
