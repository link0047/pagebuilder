<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import type { HTMLAttributes, MouseEventHandler } from "svelte/elements";
  import type { ChoiceColor, ChoiceSize } from "./choice.types";
  import { getChipGroupState, type ChipItem, type ChipVariant } from "./chip-group-state.svelte";

  /** The corner radius. Pill is the default. */
  export type ChipShape = "square" | "rounded" | "curve" | "pill";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children" | "onclick"> & {
    children?: Snippet;
    /** Leading content: an avatar or an icon. */
    start?: Snippet;
    variant?: ChipVariant;
    color?: ChoiceColor;
    size?: ChoiceSize;
    shape?: ChipShape;
    /**
     * Makes the chip a toggle button. Bind it, or pass a boolean, and clicking flips it.
     * Inside a ChipGroup with a `selectionMode`, the group's `value` decides instead.
     */
    selected?: boolean;
    /** Identifies the chip in a ChipGroup's `value`. Defaults to a generated id. */
    value?: string;
    /** Shows a close button. The chip doesn't remove itself: `onclose` decides what closing means. */
    closable?: boolean;
    /** The close button's name is this, then the chip's text: "Remove Design". */
    closeLabel?: string;
    disabled?: boolean;
    /** A visual state for a chip being dragged. The dragging itself is up to you. */
    dragging?: boolean;
    /** Makes the chip a link. */
    href?: string;
    target?: string | null;
    rel?: string | null;
    /** Makes the chip a button. */
    onclick?: MouseEventHandler<HTMLElement>;
    onclose?: (event: Event) => void;
    ref?: HTMLElement | null;
  };

  const generatedId = $props.id();

  let {
    children,
    start,
    variant: variantProp,
    color: colorProp,
    size: sizeProp,
    shape = "pill",
    selected = $bindable(),
    value: valueProp,
    closable = false,
    closeLabel = "Remove",
    disabled = false,
    dragging = false,
    href,
    target,
    rel,
    onclick,
    onclose,
    ref = $bindable(null),
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const group = getChipGroupState();

  const id = $derived(idProp ?? generatedId);
  const contentId = $derived(`${id}-content`);
  const closeId = $derived(`${id}-close`);
  const value = $derived(valueProp ?? id);

  const variant = $derived(variantProp ?? group?.defaults.variant ?? "filled");
  const color = $derived(colorProp ?? group?.defaults.color ?? "default");
  const size = $derived(sizeProp ?? group?.defaults.size ?? "sm");

  // A chip is a toggle when its group selects, or when it was given a `selected` to flip.
  const groupSelects = $derived(!!group && group.selectionMode !== "none");
  const toggles = $derived(groupSelects || selected !== undefined);
  const isSelected = $derived(groupSelects ? group!.isSelected(value) : selected === true);

  const interactive = $derived(toggles || !!onclick || !!href);
  // A link stays a link and a toggle stays a button. Plain chips are not controls at all.
  const bodyTag = $derived(href ? "a" : interactive ? "button" : "span");

  let bodyRef = $state<HTMLElement | null>(null);
  let closeRef = $state<HTMLElement | null>(null);

  const item: ChipItem = {
    get id() {
      return id;
    },
    get value() {
      return value;
    },
    get root() {
      return ref;
    },
    get target() {
      return interactive ? bodyRef : closeRef;
    },
    get disabled() {
      return disabled;
    },
    get closable() {
      return closable;
    },
    close: (event) => onclose?.(event),
  };

  onMount(() => group?.register(item));

  // Inside a group only one chip is in the tab order; the arrow keys move between them.
  const tabindex = $derived(group ? (group.tabStopId === id ? 0 : -1) : undefined);

  function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLElement }) {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onclick?.(event);
    if (event.defaultPrevented) return;
    if (groupSelects) group!.toggle(value);
    else if (selected !== undefined) selected = !selected;
  }

  function handleClose(event: MouseEvent) {
    if (disabled) return;
    if (group) group.close(item, event);
    else onclose?.(event);
  }
</script>

<span
  bind:this={ref}
  {...restProps}
  {id}
  class={[
    "wcag-ui-chip",
    variant === "outlined" && "wcag-ui-chip--outlined",
    color !== "default" && `wcag-ui-chip--${color}`,
    size !== "sm" && `wcag-ui-chip--size-${size}`,
    shape !== "pill" && `wcag-ui-chip--shape-${shape}`,
    interactive && "wcag-ui-chip--interactive",
    isSelected && "wcag-ui-chip--selected",
    closable && "wcag-ui-chip--closable",
    start && "wcag-ui-chip--has-start",
    dragging && "wcag-ui-chip--dragging",
    disabled && "wcag-ui-chip--disabled",
    className,
  ]}
  role={group ? "listitem" : restProps.role}
  data-wcag-ui-chip
>
  <svelte:element
    this={bodyTag}
    bind:this={bodyRef}
    class="wcag-ui-chip__body"
    type={bodyTag === "button" ? "button" : undefined}
    disabled={bodyTag === "button" ? disabled : undefined}
    href={bodyTag === "a" && !disabled ? href : undefined}
    target={bodyTag === "a" ? target : undefined}
    rel={bodyTag === "a" ? rel : undefined}
    role={bodyTag === "a" && disabled ? "link" : undefined}
    aria-disabled={bodyTag === "a" && disabled ? "true" : undefined}
    aria-pressed={bodyTag === "button" && toggles ? isSelected : undefined}
    aria-current={bodyTag === "a" && isSelected ? "true" : undefined}
    {tabindex}
    onclick={interactive ? handleClick : undefined}
  >
    {#if start}
      <span class="wcag-ui-chip__start" aria-hidden="true">{@render start()}</span>
    {/if}
    <span id={contentId} class="wcag-ui-chip__content">{@render children?.()}</span>
  </svelte:element>
  {#if closable}
    <button
      bind:this={closeRef}
      id={closeId}
      class="wcag-ui-chip__action"
      type="button"
      {disabled}
      aria-label={closeLabel}
      aria-labelledby="{closeId} {contentId}"
      {tabindex}
      onclick={handleClose}
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41Z" />
      </svg>
    </button>
  {/if}
</span>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-chip-font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    --wcag-ui-chip-height: 2rem;
    --wcag-ui-chip-font-size: 0.8125rem;
    --wcag-ui-chip-padding-inline: 0.75rem;
    --wcag-ui-chip-border-width: 2px;
    --wcag-ui-chip-border-radius: 9999px;
    /* Per corner, for a chip that sits flush in the corner of something: set --wcag-ui-chip-radius-tl, -tr, -br or -bl.
       Each falls back to the border radius, so they are not declared here (a var() on :root would resolve to
       the pill radius before a shape class could change it). */
    --wcag-ui-chip-gap: 0.25rem;
    --wcag-ui-chip-start-size: 0.875rem;

    --wcag-ui-chip-bg-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-chip-color: #fff;
    /* The outlined variant takes its text color from the page by default,
       so it reads on both light and dark surfaces. */
    --wcag-ui-chip-outlined-color: currentColor;
    --wcag-ui-chip-outlined-border-color: #66676a;

    --wcag-ui-chip-action-color: currentColor;
    --wcag-ui-chip-action-hover-bg-color: color-mix(in srgb, currentColor 16%, transparent);

    --wcag-ui-chip-outline-color: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-chip-outline-width: 2px;
    --wcag-ui-chip-outline-offset: 2px;
    --wcag-ui-chip-drag-shadow: 0 6px 16px rgb(0 0 0 / 0.18);
    --wcag-ui-chip-disabled-opacity: 0.5;
    --wcag-ui-chip-transition-duration: 0.2s;
    --wcag-ui-chip-transition-timing: cubic-bezier(0.4, 0, 0.2, 1);
  }

  /* ── Base ── */
  .wcag-ui-chip {
    --_action-size: calc(var(--wcag-ui-chip-height) - 0.5rem);
    /* The fill and text of the chip as it is right now, for the states below to mix from. */
    --_fill: var(--wcag-ui-chip-bg-color);
    --_ink: var(--wcag-ui-chip-color);

    position: relative;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    height: var(--wcag-ui-chip-height);
    /* Both variants have a border (transparent when filled), so they are the
       same size and their text sits in the same place. */
    border: var(--wcag-ui-chip-border-width) solid transparent;
    border-radius:
      var(--wcag-ui-chip-radius-tl, var(--wcag-ui-chip-border-radius))
      var(--wcag-ui-chip-radius-tr, var(--wcag-ui-chip-border-radius))
      var(--wcag-ui-chip-radius-br, var(--wcag-ui-chip-border-radius))
      var(--wcag-ui-chip-radius-bl, var(--wcag-ui-chip-border-radius));
    background-color: var(--wcag-ui-chip-bg-color);
    color: var(--wcag-ui-chip-color);
    font-family: var(--wcag-ui-chip-font-family);
    font-size: var(--wcag-ui-chip-font-size);
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0.0178571429em;
    white-space: nowrap;
    -moz-osx-font-smoothing: grayscale;
    -webkit-font-smoothing: antialiased;
    transition:
      background-color var(--wcag-ui-chip-transition-duration) var(--wcag-ui-chip-transition-timing),
      box-shadow var(--wcag-ui-chip-transition-duration) var(--wcag-ui-chip-transition-timing);
  }

  /* ── Elements ── */
  .wcag-ui-chip__body {
    box-sizing: border-box;
    display: inline-flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
    gap: var(--wcag-ui-chip-gap);
    min-width: 0;
    height: 100%;
    margin: 0;
    padding: 0 var(--wcag-ui-chip-padding-inline);
    border: 0;
    border-radius: inherit;
    background: none;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    text-decoration: none;
    -webkit-appearance: none;
    appearance: none;
  }

  .wcag-ui-chip__content {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .wcag-ui-chip__start {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: var(--wcag-ui-chip-start-size);
    height: var(--wcag-ui-chip-start-size);
    overflow: hidden;
    border-radius: 50%;
  }

  .wcag-ui-chip__start :global(.wcag-ui-avatar),
  .wcag-ui-chip__start :global(img),
  .wcag-ui-chip__start :global(svg) {
    width: 100%;
    height: 100%;
  }

  .wcag-ui-chip__start :global(svg) {
    fill: currentColor;
  }

  .wcag-ui-chip__action {
    position: relative;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: var(--_action-size);
    height: var(--_action-size);
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background-color: transparent;
    color: var(--wcag-ui-chip-action-color);
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-appearance: none;
    appearance: none;
    transition: background-color var(--wcag-ui-chip-transition-duration) var(--wcag-ui-chip-transition-timing);
  }

  /* A larger hit area than the visible circle, so even the smallest chip
     has a target of at least 24px. */
  .wcag-ui-chip__action::after {
    content: "";
    position: absolute;
    inset: -0.25rem;
  }

  .wcag-ui-chip__action:disabled::after {
    pointer-events: none;
  }

  .wcag-ui-chip__action svg {
    width: calc(var(--_action-size) * 0.67);
    height: calc(var(--_action-size) * 0.67);
    fill: currentColor;
    pointer-events: none;
  }

  /* ── Variants ── */
  .wcag-ui-chip--outlined {
    --_fill: transparent;
    --_ink: var(--wcag-ui-chip-outlined-color);
    border-color: var(--wcag-ui-chip-outlined-border-color);
    background-color: transparent;
    color: var(--wcag-ui-chip-outlined-color);
  }

  /* ── Colors ── */
  /* The fill, its text, and the outlined variant's border and text. */
  .wcag-ui-chip--primary {
    --wcag-ui-chip-bg-color: #2a508f;
    --wcag-ui-chip-color: #fff;
    --wcag-ui-chip-outlined-color: #2a508f;
    --wcag-ui-chip-outlined-border-color: #2a508f;
  }

  .wcag-ui-chip--secondary {
    --wcag-ui-chip-bg-color: #e5e6e7;
    --wcag-ui-chip-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-chip-outlined-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-chip-outlined-border-color: #a8a8a8;
  }

  .wcag-ui-chip--success {
    --wcag-ui-chip-bg-color: #008a00;
    --wcag-ui-chip-color: #fff;
    --wcag-ui-chip-outlined-color: #006b00;
    --wcag-ui-chip-outlined-border-color: #008a00;
  }

  .wcag-ui-chip--warning {
    --wcag-ui-chip-bg-color: #ffb224;
    --wcag-ui-chip-color: #4c2100;
    --wcag-ui-chip-outlined-color: #4c2100;
    --wcag-ui-chip-outlined-border-color: #ffb224;
  }

  .wcag-ui-chip--danger {
    --wcag-ui-chip-bg-color: var(--wcag-ui-error-color, #cb2a2f);
    --wcag-ui-chip-color: #fff;
    --wcag-ui-chip-outlined-color: var(--wcag-ui-error-color, #cb2a2f);
    --wcag-ui-chip-outlined-border-color: var(--wcag-ui-error-color, #cb2a2f);
  }

  .wcag-ui-chip--info {
    --wcag-ui-chip-bg-color: #0062d1;
    --wcag-ui-chip-color: #fff;
    --wcag-ui-chip-outlined-color: #0062d1;
    --wcag-ui-chip-outlined-border-color: #0062d1;
  }

  /* ── Sizes ── */
  /* The default is the small size, as in the original chip. */
  .wcag-ui-chip--size-xs {
    --wcag-ui-chip-height: 1.5rem;
    --wcag-ui-chip-font-size: 0.75rem;
    --wcag-ui-chip-padding-inline: 0.5rem;
    --wcag-ui-chip-start-size: 0.875rem;
  }

  .wcag-ui-chip--size-md {
    --wcag-ui-chip-height: 2.5rem;
    --wcag-ui-chip-font-size: 0.875rem;
    --wcag-ui-chip-padding-inline: 1rem;
    --wcag-ui-chip-start-size: 1.25rem;
  }

  .wcag-ui-chip--size-lg {
    --wcag-ui-chip-height: 3rem;
    --wcag-ui-chip-font-size: 1rem;
    --wcag-ui-chip-padding-inline: 1.25rem;
    --wcag-ui-chip-start-size: 1.5rem;
  }

  .wcag-ui-chip--size-xl {
    --wcag-ui-chip-height: 3.5rem;
    --wcag-ui-chip-font-size: 1.125rem;
    --wcag-ui-chip-padding-inline: 1.5rem;
    --wcag-ui-chip-start-size: 1.75rem;
  }

  /* ── Shapes ── */
  /* Pill is the default, so it has no class. */
  .wcag-ui-chip--shape-square {
    --wcag-ui-chip-border-radius: 0;
  }

  .wcag-ui-chip--shape-rounded {
    --wcag-ui-chip-border-radius: 0.25rem;
  }

  .wcag-ui-chip--shape-curve {
    --wcag-ui-chip-border-radius: 0.5rem;
  }

  /* ── Layouts ── */
  /* Leading content sits closer to the pill's edge than text does. */
  .wcag-ui-chip--has-start .wcag-ui-chip__body {
    padding-inline-start: max(0.25rem, calc(var(--wcag-ui-chip-padding-inline) - 0.375rem));
  }

  /* With a close button, the button sits concentric with the pill's end. */
  .wcag-ui-chip--closable {
    padding-inline-end: calc((var(--wcag-ui-chip-height) - var(--wcag-ui-chip-border-width) * 2 - var(--_action-size)) / 2);
  }

  .wcag-ui-chip--closable .wcag-ui-chip__body {
    padding-inline-end: var(--wcag-ui-chip-gap);
  }

  /* ── States ── */
  /* Hover and pressed: a tint of the chip's own color. */
  .wcag-ui-chip--interactive .wcag-ui-chip__body {
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
  }

  .wcag-ui-chip--interactive:has(.wcag-ui-chip__body:hover) {
    background-color: var(--wcag-ui-chip-hover-bg-color, color-mix(in srgb, var(--_fill) 88%, black));
  }

  .wcag-ui-chip--interactive.wcag-ui-chip--outlined:has(.wcag-ui-chip__body:hover) {
    background-color: var(--wcag-ui-chip-hover-bg-color, color-mix(in srgb, var(--wcag-ui-chip-outlined-border-color) 14%, transparent));
  }

  .wcag-ui-chip--interactive:has(.wcag-ui-chip__body:active) {
    background-color: var(--wcag-ui-chip-pressed-bg-color, color-mix(in srgb, var(--_fill) 78%, black));
  }

  .wcag-ui-chip--interactive.wcag-ui-chip--outlined:has(.wcag-ui-chip__body:active) {
    background-color: var(--wcag-ui-chip-pressed-bg-color, color-mix(in srgb, var(--wcag-ui-chip-outlined-border-color) 24%, transparent));
  }

  .wcag-ui-chip__action:hover:not(:disabled) {
    background-color: var(--wcag-ui-chip-action-hover-bg-color);
  }

  /* Focus */
  .wcag-ui-chip:has(.wcag-ui-chip__body:focus-visible) {
    outline: var(--wcag-ui-chip-outline-width) solid var(--wcag-ui-chip-outline-color);
    outline-offset: var(--wcag-ui-chip-outline-offset);
  }

  .wcag-ui-chip__action:focus-visible {
    outline: var(--wcag-ui-chip-outline-width) solid currentColor;
    outline-offset: 1px;
  }

  /* Selected: a ring inside the border (not just a color change), and a tint when outlined. */
  .wcag-ui-chip--selected {
    box-shadow: inset 0 0 0 2px var(--_ink);
  }

  .wcag-ui-chip--outlined.wcag-ui-chip--selected {
    background-color: color-mix(in srgb, var(--wcag-ui-chip-outlined-border-color) 14%, transparent);
    box-shadow: inset 0 0 0 1px var(--wcag-ui-chip-outlined-border-color);
    border-color: var(--wcag-ui-chip-outlined-border-color);
  }

  .wcag-ui-chip--dragging {
    box-shadow: var(--wcag-ui-chip-drag-shadow);
  }

  .wcag-ui-chip--outlined.wcag-ui-chip--dragging {
    background-color: color-mix(in srgb, var(--wcag-ui-chip-outlined-border-color) 14%, transparent);
  }

  /* Disabled */
  .wcag-ui-chip--disabled {
    opacity: var(--wcag-ui-chip-disabled-opacity);
  }

  .wcag-ui-chip--disabled .wcag-ui-chip__body,
  .wcag-ui-chip--disabled .wcag-ui-chip__action {
    cursor: not-allowed;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-chip,
    .wcag-ui-chip__action {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-chip {
      border-color: ButtonBorder;
    }

    .wcag-ui-chip--interactive .wcag-ui-chip__body {
      color: ButtonText;
    }

    .wcag-ui-chip--selected,
    .wcag-ui-chip--outlined.wcag-ui-chip--selected {
      border-color: Highlight;
      background-color: Highlight;
      color: HighlightText;
      box-shadow: none;
    }

    .wcag-ui-chip--selected .wcag-ui-chip__body {
      color: HighlightText;
    }

    .wcag-ui-chip:has(.wcag-ui-chip__body:focus-visible),
    .wcag-ui-chip__action:focus-visible {
      outline-color: Highlight;
    }

    .wcag-ui-chip--disabled {
      opacity: 1;
      border-color: GrayText;
      color: GrayText;
    }

    .wcag-ui-chip--disabled .wcag-ui-chip__body {
      color: GrayText;
    }
  }
</style>
