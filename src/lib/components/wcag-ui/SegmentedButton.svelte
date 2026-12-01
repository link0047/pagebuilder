<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import { getSegmentedContext } from "./segmented-context";

  export type Props = Omit<HTMLInputAttributes, "type" | "value" | "checked" | "group" | "size" | "name" | "required"> & {
    children?: Snippet;
    value: string;
    ref?: HTMLLabelElement;
  };

  const generatedId = $props.id();

  let {
    children,
    value,
    disabled,
    id: idProp,
    class: className,
    onchange,
    ref = $bindable(),
    ...restProps
  }: Props = $props();

  const parent = getSegmentedContext();
  if (!parent) throw new Error("SegmentedButton must be used inside a SegmentedControl.");

  const id = $derived(idProp ?? `wcag-ui-segmented-button-${generatedId}`);
  const checked = $derived(parent.isSelected(value));
  const isDisabled = $derived(disabled || parent.disabled);

  function handleChange(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    parent!.toggle(value);
    onchange?.(event);
  }
</script>

<label
  bind:this={ref}
  class={["wcag-ui-segmented-button", className]}
  for={id}
  data-disabled={isDisabled || undefined}
>
  <input
    {...restProps}
    {id}
    class="wcag-ui-segmented-button__input"
    type={parent.multiple ? "checkbox" : "radio"}
    name={parent.name}
    {value}
    {checked}
    disabled={isDisabled}
    required={parent.required || undefined}
    onchange={handleChange}
  />
  <span class="wcag-ui-segmented-button__face">
    <svg class="wcag-ui-segmented-button__check" viewBox="0 0 18 18" aria-hidden="true">
      <path d="M3.5 9.5 7.2 13 14.5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <span class="wcag-ui-segmented-button__text">{@render children?.()}</span>
  </span>
</label>

<style>
  /* ── Base ── */
  .wcag-ui-segmented-button {
    position: relative;
    display: inline-flex;
    flex: 1 1 auto;
    min-width: 0;
    cursor: pointer;
    user-select: none;
  }

  /* ── Elements ── */
  /* Hidden but focusable, and it covers the segment so a click always lands on it */
  .wcag-ui-segmented-button__input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    appearance: none;
    cursor: inherit;
  }

  .wcag-ui-segmented-button__face {
    position: relative;
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-height: var(--wcag-ui-segmented-height);
    padding-inline: var(--wcag-ui-segmented-padding-inline);
    font-size: var(--wcag-ui-segmented-font-size);
    font-weight: var(--wcag-ui-segmented-font-weight);
    line-height: 1.25;
    color: var(--wcag-ui-segmented-text-color);
    background: transparent;
    transition:
      background-color var(--wcag-ui-segmented-transition-duration) ease,
      color var(--wcag-ui-segmented-transition-duration) ease;
  }

  /* Hover and pressed wash, in the text color */
  .wcag-ui-segmented-button__face::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: currentColor;
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--wcag-ui-segmented-transition-duration) ease;
  }

  .wcag-ui-segmented-button__text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* The check is drawn only by the outlined variant; it opens up room when selected */
  .wcag-ui-segmented-button__check {
    display: none;
    flex-shrink: 0;
    width: 0;
    height: 1.125rem;
    margin-inline-end: 0;
    opacity: 0;
    transition:
      width var(--wcag-ui-segmented-transition-duration) ease,
      margin var(--wcag-ui-segmented-transition-duration) ease,
      opacity var(--wcag-ui-segmented-transition-duration) ease;
  }

  /* ── Variants ── */
  /* Variant classes live on the control, so match through it */
  :global(.wcag-ui-segmented--outlined) .wcag-ui-segmented-button:global(+ .wcag-ui-segmented-button) {
    border-inline-start: var(--wcag-ui-segmented-divider-width, var(--wcag-ui-segmented-border-width)) solid var(--wcag-ui-segmented-border-color);
  }

  :global(.wcag-ui-segmented--outlined) .wcag-ui-segmented-button__check {
    display: block;
  }

  :global(.wcag-ui-segmented--outlined) .wcag-ui-segmented-button__face {
    --wcag-ui-segmented-wash: .08;
    --wcag-ui-segmented-wash-pressed: .12;
  }

  :global(.wcag-ui-segmented--filled) .wcag-ui-segmented-button__face {
    --wcag-ui-segmented-wash: .05;
    --wcag-ui-segmented-wash-pressed: .09;
    min-height: calc(var(--wcag-ui-segmented-height) - 2 * var(--wcag-ui-segmented-track-padding));
    border-radius: max(0px, calc(var(--wcag-ui-segmented-radius) - var(--wcag-ui-segmented-track-padding)));
  }

  /* ── States ── */
  .wcag-ui-segmented-button__input:hover + .wcag-ui-segmented-button__face::after {
    opacity: var(--wcag-ui-segmented-wash);
  }

  .wcag-ui-segmented-button__input:active + .wcag-ui-segmented-button__face::after {
    opacity: var(--wcag-ui-segmented-wash-pressed);
  }

  /* On a filled control the selected segment is white, and a hover wash would turn it the track's grey,
     so it would look unselected. The selected segment is already the raised one, so hover leaves it alone. */
  :global(.wcag-ui-segmented--filled) .wcag-ui-segmented-button__input:checked:hover:not(:active) + .wcag-ui-segmented-button__face::after {
    opacity: 0;
  }

  .wcag-ui-segmented-button__input:checked + .wcag-ui-segmented-button__face {
    color: var(--wcag-ui-segmented-selected-text);
    background: var(--wcag-ui-segmented-selected-bg-color);
  }

  :global(.wcag-ui-segmented--filled) .wcag-ui-segmented-button__input:checked + .wcag-ui-segmented-button__face {
    box-shadow: 0 1px 2px rgb(0 0 0 / .2), 0 1px 3px 1px rgb(0 0 0 / .1);
  }

  .wcag-ui-segmented-button__input:checked + .wcag-ui-segmented-button__face .wcag-ui-segmented-button__check {
    width: 1.125rem;
    margin-inline-end: .5rem;
    opacity: 1;
  }

  .wcag-ui-segmented-button__input:focus-visible + .wcag-ui-segmented-button__face {
    outline: var(--wcag-ui-segmented-focus-width) solid var(--wcag-ui-segmented-focus-color);
    outline-offset: -2px;
    z-index: 1;
  }

  .wcag-ui-segmented-button__input:disabled + .wcag-ui-segmented-button__face::after {
    opacity: 0;
  }

  .wcag-ui-segmented-button[data-disabled] {
    cursor: not-allowed;
  }

  :global(.wcag-ui-segmented--outlined) .wcag-ui-segmented-button[data-disabled] .wcag-ui-segmented-button__face {
    opacity: .38;
  }

  :global(.wcag-ui-segmented--filled) .wcag-ui-segmented-button[data-disabled] .wcag-ui-segmented-button__face {
    color: var(--wcag-ui-segmented-disabled-text-color);
  }

  :global(.wcag-ui-segmented--filled) .wcag-ui-segmented-button[data-disabled] .wcag-ui-segmented-button__input:checked + .wcag-ui-segmented-button__face {
    color: #a2a2a2;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-segmented-button__face,
    .wcag-ui-segmented-button__face::after,
    .wcag-ui-segmented-button__check {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-segmented-button__face {
      color: ButtonText;
      background: Canvas;
    }

    .wcag-ui-segmented-button__face::after {
      display: none;
    }

    .wcag-ui-segmented-button__input:checked + .wcag-ui-segmented-button__face {
      color: HighlightText;
      background: Highlight;
      forced-color-adjust: none;
    }

    .wcag-ui-segmented-button__input:focus-visible + .wcag-ui-segmented-button__face {
      outline-color: CanvasText;
    }

    .wcag-ui-segmented-button[data-disabled] .wcag-ui-segmented-button__face,
    :global(.wcag-ui-segmented--filled) .wcag-ui-segmented-button[data-disabled] .wcag-ui-segmented-button__input:checked + .wcag-ui-segmented-button__face {
      color: GrayText;
      opacity: 1;
    }
  }
</style>
