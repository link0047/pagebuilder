<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import type { ChoiceColor, ChoiceLabelPosition, ChoiceSize } from "./choice.types";

  export type Props = Omit<HTMLInputAttributes, "size" | "type" | "checked" | "children"> & {
    children?: Snippet;
    size?: ChoiceSize;
    color?: ChoiceColor;
    labelPosition?: ChoiceLabelPosition;
    checked?: boolean;
    /**
     * `true` marks the switch invalid. A string does the same and also shows that text under the switch.
     * Leave it unset to let `requiredMessage` manage the error.
     */
    error?: boolean | string;
    /** Shown when a required switch is submitted while off. Cleared once the switch is turned on. */
    requiredMessage?: string;
    labelId?: string;
    ref?: HTMLInputElement | null;
  };

  const generatedId = $props.id();

  let {
    children,
    size = "sm",
    color = "default",
    labelPosition = "end",
    checked = $bindable(false),
    error,
    requiredMessage,
    id: idProp,
    labelId: labelIdProp,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: Props = $props();

  const id = $derived(idProp ?? generatedId);
  const labelId = $derived(labelIdProp ?? `${id}-label`);
  const errorId = $derived(`${id}-error`);

  // Set by the native `invalid` event, only when `requiredMessage` manages the error.
  let managedMessage = $state("");

  const message = $derived(typeof error === "string" ? error : error === undefined ? managedMessage : "");
  const invalid = $derived(error === true || message !== "");

  const describedBy = $derived(
    [restProps["aria-describedby"], message ? errorId : undefined].filter(Boolean).join(" ") || undefined
  );

  function handleInvalid(event: Event & { currentTarget: HTMLInputElement }) {
    if (requiredMessage && error === undefined) managedMessage = requiredMessage;
    restProps.oninvalid?.(event);
  }

  function handleChange(event: Event & { currentTarget: HTMLInputElement }) {
    const target = event.currentTarget;
    if (managedMessage && (!target.required || target.checked)) managedMessage = "";
    restProps.onchange?.(event);
  }

  onMount(() => {
    if (!ref) return;
    // A form reset restores the first state. The browser reads that from the default, which a
    // bound property alone never sets.
    ref.defaultChecked = ref.checked;
    // The same reset also makes an old error obsolete.
    const form = ref.form;
    if (!form) return;
    const clear = () => (managedMessage = "");
    form.addEventListener("reset", clear);
    return () => form.removeEventListener("reset", clear);
  });
</script>

<div
  class={[
    "wcag-ui-switch",
    color !== "default" && `wcag-ui-switch--${color}`,
    size !== "sm" && `wcag-ui-switch--size-${size}`,
    labelPosition === "start" && "wcag-ui-switch--label-start",
    className,
  ]}
>
  <div class="wcag-ui-switch__control">
    <input
      bind:this={ref}
      bind:checked
      {id}
      class="wcag-ui-switch__native-control"
      type="checkbox"
      role="switch"
      aria-invalid={invalid ? "true" : undefined}
      {...restProps}
      aria-describedby={describedBy}
      oninvalid={handleInvalid}
      onchange={handleChange}
    />
    <label id={labelId} class="wcag-ui-switch__label" for={id}>
      <span class="wcag-ui-switch__track" aria-hidden="true">
        <span class="wcag-ui-switch__thumb"></span>
      </span>
      {@render children?.()}
    </label>
  </div>
  <span id={errorId} class="wcag-ui-switch__error-message" aria-live="polite" hidden={!message}>{message}</span>
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-switch-track-color: #94919a;
    --wcag-ui-switch-hover-track-color: #77737d;
    --wcag-ui-switch-checked-color: #1967d2;
    --wcag-ui-switch-thumb-color: #fff;
    --wcag-ui-switch-checked-thumb-color: var(--wcag-ui-switch-thumb-color);
    --wcag-ui-switch-outline-color: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-switch-error-color: var(--wcag-ui-error-color, #cb2a2f);
    --wcag-ui-switch-error-label-color: var(--wcag-ui-error-text-color, #b22327);

    --wcag-ui-switch-size: 1.25rem;
    --wcag-ui-switch-width-ratio: 1.8;
    --wcag-ui-switch-thumb-inset: 0.125rem;
    --wcag-ui-switch-font-size: 0.875rem;
    --wcag-ui-switch-font-weight: 500;
    --wcag-ui-switch-font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    --wcag-ui-switch-gap: 0.5rem;

    --wcag-ui-switch-outline-width: 2px;
    --wcag-ui-switch-outline-offset: 2px;

    --wcag-ui-switch-transition-duration: 0.2s;
    --wcag-ui-switch-transition-timing: cubic-bezier(0.4, 0, 0.2, 1);
  }

  /* ── Base ── */
  .wcag-ui-switch {
    /* Flips the thumb's travel in right-to-left layouts. */
    --wcag-ui-switch-direction: 1;
    display: inline-flex;
    flex-direction: column;
    gap: 0.5rem;
    -webkit-tap-highlight-color: transparent;
  }

  .wcag-ui-switch__control {
    position: relative;
    display: inline-flex;
    align-items: center;
    /* Keeps the click target at least 24px tall, even for xs. */
    min-height: 1.5rem;
  }

  .wcag-ui-switch__native-control {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    opacity: 0;
    clip-path: inset(50%);
    white-space: nowrap;
    cursor: inherit;
  }

  .wcag-ui-switch__label {
    display: inline-flex;
    align-items: center;
    gap: var(--wcag-ui-switch-gap);
    font-family: var(--wcag-ui-switch-font-family);
    font-size: var(--wcag-ui-switch-font-size);
    font-weight: var(--wcag-ui-switch-font-weight);
    line-height: 1;
    cursor: pointer;
    user-select: none;
  }

  /* ── Elements ── */
  .wcag-ui-switch__track {
    position: relative;
    flex-shrink: 0;
    box-sizing: border-box;
    width: calc(var(--wcag-ui-switch-size) * var(--wcag-ui-switch-width-ratio));
    height: var(--wcag-ui-switch-size);
    border-radius: var(--wcag-ui-switch-size);
    background-color: var(--wcag-ui-switch-track-color);
    transition: background-color var(--wcag-ui-switch-transition-duration) var(--wcag-ui-switch-transition-timing);
  }

  .wcag-ui-switch__thumb {
    position: absolute;
    top: var(--wcag-ui-switch-thumb-inset);
    inset-inline-start: var(--wcag-ui-switch-thumb-inset);
    width: calc(var(--wcag-ui-switch-size) - var(--wcag-ui-switch-thumb-inset) * 2);
    height: calc(var(--wcag-ui-switch-size) - var(--wcag-ui-switch-thumb-inset) * 2);
    border-radius: 50%;
    background-color: var(--wcag-ui-switch-thumb-color);
    box-shadow: 0 1px 2px rgb(0 0 0 / 30%);
    transition:
      transform var(--wcag-ui-switch-transition-duration) var(--wcag-ui-switch-transition-timing),
      background-color var(--wcag-ui-switch-transition-duration) var(--wcag-ui-switch-transition-timing);
  }

  .wcag-ui-switch__error-message {
    display: block;
    font-size: var(--wcag-ui-switch-error-font-size, var(--wcag-ui-switch-font-size));
    font-weight: var(--wcag-ui-switch-error-font-weight, var(--wcag-ui-switch-font-weight));
    font-family: var(--wcag-ui-switch-font-family);
    color: var(--wcag-ui-switch-error-color);
  }

  .wcag-ui-switch__error-message[hidden] {
    display: none;
  }

  /* ── Colors ── */
  /* The "on" track color, the thumb on top of it, and the focus ring. */
  .wcag-ui-switch--primary {
    --wcag-ui-switch-checked-color: #2a508f;
    --wcag-ui-switch-outline-color: #5077b5;
  }

  .wcag-ui-switch--secondary {
    --wcag-ui-switch-checked-color: #555659;
    --wcag-ui-switch-outline-color: #777779;
  }

  .wcag-ui-switch--success {
    --wcag-ui-switch-checked-color: #008a00;
    --wcag-ui-switch-outline-color: #00a700;
  }

  .wcag-ui-switch--warning {
    --wcag-ui-switch-checked-color: #ffb224;
    --wcag-ui-switch-checked-thumb-color: #4c2100;
    --wcag-ui-switch-outline-color: #d98c00;
  }

  .wcag-ui-switch--danger {
    --wcag-ui-switch-checked-color: #cb2a2f;
    --wcag-ui-switch-outline-color: #f76469;
  }

  .wcag-ui-switch--info {
    --wcag-ui-switch-checked-color: #0062d1;
    --wcag-ui-switch-outline-color: #4a98ff;
  }

  /* ── Sizes ── */
  /* The track height. The width follows from the ratio. */
  .wcag-ui-switch--size-xs {
    --wcag-ui-switch-size: 1rem;
  }

  .wcag-ui-switch--size-md {
    --wcag-ui-switch-size: 1.5rem;
  }

  .wcag-ui-switch--size-lg {
    --wcag-ui-switch-size: 1.75rem;
  }

  .wcag-ui-switch--size-xl {
    --wcag-ui-switch-size: 2rem;
  }

  /* ── Layouts ── */
  .wcag-ui-switch--label-start .wcag-ui-switch__label {
    flex-direction: row-reverse;
  }

  /* ── States ── */
  .wcag-ui-switch:dir(rtl) {
    --wcag-ui-switch-direction: -1;
  }

  /* Hover */
  .wcag-ui-switch__native-control:not(:disabled):not(:checked) + .wcag-ui-switch__label:hover .wcag-ui-switch__track {
    background-color: var(--wcag-ui-switch-hover-track-color);
  }

  /* Checked */
  .wcag-ui-switch__native-control:checked + .wcag-ui-switch__label .wcag-ui-switch__track {
    background-color: var(--wcag-ui-switch-checked-color);
  }

  .wcag-ui-switch__native-control:checked + .wcag-ui-switch__label .wcag-ui-switch__thumb {
    background-color: var(--wcag-ui-switch-checked-thumb-color);
    transform: translateX(
      calc(
        var(--wcag-ui-switch-direction) *
          (var(--wcag-ui-switch-size) * var(--wcag-ui-switch-width-ratio) - var(--wcag-ui-switch-size))
      )
    );
  }

  /* Checked and hovered: a slightly darker track, so the pointer still gets feedback. */
  .wcag-ui-switch__native-control:not(:disabled):checked + .wcag-ui-switch__label:hover .wcag-ui-switch__track {
    background-color: color-mix(in srgb, var(--wcag-ui-switch-checked-color) 85%, black);
  }

  /* Focus */
  .wcag-ui-switch__native-control:focus-visible + .wcag-ui-switch__label .wcag-ui-switch__track {
    outline: var(--wcag-ui-switch-outline-width) solid var(--wcag-ui-switch-outline-color);
    outline-offset: var(--wcag-ui-switch-outline-offset);
  }

  /* Error */
  .wcag-ui-switch__native-control[aria-invalid="true"] + .wcag-ui-switch__label .wcag-ui-switch__track {
    box-shadow: 0 0 0 0.125rem var(--wcag-ui-switch-error-color);
  }

  .wcag-ui-switch__native-control[aria-invalid="true"] + .wcag-ui-switch__label {
    color: var(--wcag-ui-switch-error-label-color);
  }

  /* Disabled */
  .wcag-ui-switch__native-control:disabled {
    cursor: not-allowed;
  }

  .wcag-ui-switch__native-control:disabled + .wcag-ui-switch__label {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-switch__track,
    .wcag-ui-switch__thumb {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-switch__track,
    .wcag-ui-switch__thumb {
      forced-color-adjust: none;
    }

    .wcag-ui-switch__track {
      border: 1px solid ButtonBorder;
      background-color: ButtonFace;
    }

    .wcag-ui-switch__thumb {
      background-color: ButtonText;
      box-shadow: none;
    }

    .wcag-ui-switch__native-control:checked + .wcag-ui-switch__label .wcag-ui-switch__track,
    .wcag-ui-switch__native-control:not(:disabled):checked + .wcag-ui-switch__label:hover .wcag-ui-switch__track {
      border-color: Highlight;
      background-color: Highlight;
    }

    .wcag-ui-switch__native-control:checked + .wcag-ui-switch__label .wcag-ui-switch__thumb {
      background-color: HighlightText;
    }

    .wcag-ui-switch__native-control:focus-visible + .wcag-ui-switch__label .wcag-ui-switch__track {
      outline-color: ButtonText;
    }

    /* A box-shadow is dropped in forced colors, so the error state is a dashed outline instead. */
    .wcag-ui-switch__native-control[aria-invalid="true"] + .wcag-ui-switch__label .wcag-ui-switch__track {
      box-shadow: none;
      outline: 2px dashed ButtonText;
      outline-offset: 2px;
    }

    .wcag-ui-switch__native-control:disabled + .wcag-ui-switch__label {
      opacity: 1;
      color: GrayText;
    }

    .wcag-ui-switch__native-control:disabled + .wcag-ui-switch__label .wcag-ui-switch__track {
      border-color: GrayText;
    }

    .wcag-ui-switch__native-control:disabled + .wcag-ui-switch__label .wcag-ui-switch__thumb {
      background-color: GrayText;
    }
  }
</style>
