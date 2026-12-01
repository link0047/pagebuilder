<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import type { ChoiceColor, ChoiceLabelPosition, ChoiceSize } from "./choice.types";
  import { getRadioGroupContext } from "./radio-group-context";

  export type Props = Omit<HTMLInputAttributes, "size" | "type" | "group" | "value" | "checked"> & {
    children?: Snippet;
    /** What `group` becomes when this radio is chosen. */
    value?: string | number;
    /**
     * Radios that share a bound `group` are one set: `<Radio bind:group={choice} value="a">`.
     * Inside a RadioGroup, bind the group's `value` instead.
     */
    group?: string | number;
    size?: ChoiceSize;
    color?: ChoiceColor;
    labelPosition?: ChoiceLabelPosition;
    error?: boolean;
    labelId?: string;
  };

  const generatedId = $props.id();

  let {
    children,
    value,
    group = $bindable(),
    size,
    color,
    labelPosition,
    error,
    id: idProp,
    labelId: labelIdProp,
    class: className,
    disabled,
    required,
    name,
    onchange,
    ...restProps
  }: Props = $props();

  const parent = getRadioGroupContext();

  const id = $derived(idProp ?? generatedId);
  const labelId = $derived(labelIdProp ?? `${id}-label`);
  const maskId = $derived(`${generatedId}-mask`);

  const resolvedSize = $derived(size ?? parent?.size ?? "sm");
  const resolvedColor = $derived(color ?? parent?.color ?? "default");
  const resolvedPosition = $derived(labelPosition ?? parent?.labelPosition ?? "end");
  const invalid = $derived(error ?? parent?.invalid ?? false);

  // With a group (a RadioGroup, or a bound `group`) the radio is controlled.
  // Without one it stays a native radio and the browser tracks the set by `name`.
  const controlled = $derived(parent !== undefined || group !== undefined);
  const checked = $derived(parent ? parent.value === value : group === value);

  function handleChange(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    if (parent) parent.select(value);
    else group = value;
    onchange?.(event);
  }
</script>

<div
  class={[
    "wcag-ui-radio",
    resolvedColor !== "default" && `wcag-ui-radio--${resolvedColor}`,
    resolvedSize !== "sm" && `wcag-ui-radio--size-${resolvedSize}`,
    resolvedPosition === "start" && "wcag-ui-radio--label-start",
    className,
  ]}
>
  <input
    {id}
    class="wcag-ui-radio__input"
    type="radio"
    {value}
    name={name ?? parent?.name}
    disabled={disabled ?? parent?.disabled}
    required={required ?? (parent?.required || undefined)}
    data-invalid={invalid || undefined}
    {...restProps}
    {...(controlled ? { checked } : {})}
    onchange={handleChange}
  />
  <label id={labelId} class="wcag-ui-radio__label" for={id}>
    <svg class="wcag-ui-radio__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" aria-hidden="true">
      <mask id={maskId}>
        <rect width="100%" height="100%" fill="#fff" />
        <circle cx="10" cy="10" r="8" fill="#000" />
      </mask>
      <circle
        class="wcag-ui-radio__outer-circle"
        cx="10"
        cy="10"
        r="10"
        mask="url(#{maskId})" />
      <circle class="wcag-ui-radio__inner-circle" cx="10" cy="10" r="5" />
    </svg>
    {@render children?.()}
  </label>
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-radio-size: 1.25rem;
    --wcag-ui-radio-gap: 0.5rem;
    --wcag-ui-radio-font-size: 0.875rem;
    --wcag-ui-radio-font-weight: 400;

    --wcag-ui-radio-outer-color: #94919a;
    --wcag-ui-radio-inner-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-radio-disabled-outer-color: #eeeeef;
    --wcag-ui-radio-disabled-text-color: #444547;
    --wcag-ui-radio-focus-color: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-radio-error-color: var(--wcag-ui-error-color, #cb2a2f);
    --wcag-ui-radio-error-label-color: var(--wcag-ui-error-text-color, #b22327);

    --wcag-ui-radio-focus-width: 2px;
    --wcag-ui-radio-focus-offset: -2px;

    --wcag-ui-radio-transition-duration: .25s;
  }

  /* ── Base ── */
  .wcag-ui-radio {
    position: relative;
    display: inline-flex;
  }

  /* ── Elements ── */
  .wcag-ui-radio__input {
    position: absolute;
    top: 0;
    left: 0;
    width: var(--wcag-ui-radio-size);
    height: var(--wcag-ui-radio-size);
    margin: 0;
    padding: 0;
    appearance: none;
    border-radius: 50%;
    z-index: -1;
  }

  .wcag-ui-radio__label {
    display: inline-flex;
    align-items: center;
    gap: var(--wcag-ui-radio-gap);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    font-size: var(--wcag-ui-radio-font-size);
    font-weight: var(--wcag-ui-radio-font-weight);
    cursor: pointer;
    user-select: none;
  }

  .wcag-ui-radio__icon {
    flex-shrink: 0;
    width: var(--wcag-ui-radio-size);
    height: var(--wcag-ui-radio-size);
  }

  .wcag-ui-radio__outer-circle {
    transition: fill var(--wcag-ui-radio-transition-duration) cubic-bezier(0.4, 0, 0.2, 1);
    fill: var(--wcag-ui-radio-outer-color);
  }

  .wcag-ui-radio__inner-circle {
    fill: transparent;
  }

  /* ── Colors ── */
  .wcag-ui-radio--primary {
    --wcag-ui-radio-outer-color: #5079bd;
    --wcag-ui-radio-inner-color: #2a508f;
    --wcag-ui-radio-focus-color: #5077b5;
  }

  .wcag-ui-radio--secondary {
    --wcag-ui-radio-outer-color: #a8a8a8;
    --wcag-ui-radio-inner-color: #777779;
    --wcag-ui-radio-focus-color: #777779;
  }

  .wcag-ui-radio--success {
    --wcag-ui-radio-outer-color: #008a00;
    --wcag-ui-radio-inner-color: #076d08;
    --wcag-ui-radio-focus-color: #00a700;
  }

  .wcag-ui-radio--warning {
    --wcag-ui-radio-outer-color: #ffb224;
    --wcag-ui-radio-inner-color: #d98c00;
    --wcag-ui-radio-focus-color: #d98c00;
  }

  .wcag-ui-radio--danger {
    --wcag-ui-radio-outer-color: #cb2a2f;
    --wcag-ui-radio-inner-color: #b22327;
    --wcag-ui-radio-focus-color: #f76469;
  }

  .wcag-ui-radio--info {
    --wcag-ui-radio-outer-color: #0062d1;
    --wcag-ui-radio-inner-color: #185fa5;
    --wcag-ui-radio-focus-color: #4a98ff;
  }

  /* ── Sizes ── */
  .wcag-ui-radio--size-xs {
    --wcag-ui-radio-size: 1rem;
  }

  .wcag-ui-radio--size-md {
    --wcag-ui-radio-size: 1.5rem;
  }

  .wcag-ui-radio--size-lg {
    --wcag-ui-radio-size: 1.75rem;
  }

  .wcag-ui-radio--size-xl {
    --wcag-ui-radio-size: 2rem;
  }

  /* ── Layouts ── */
  .wcag-ui-radio--label-start .wcag-ui-radio__label {
    flex-direction: row-reverse;
  }

  /* ── States ── */
  /* The ring is drawn on the icon below. The input is hidden, so its own outline would float away from it. */
  .wcag-ui-radio__input:focus-visible {
    outline: none;
  }

  .wcag-ui-radio__input:disabled {
    cursor: not-allowed;
  }

  /* The input sits behind the icon, so the ring goes on the icon where it can be seen */
  :has(.wcag-ui-radio__input:focus-visible) .wcag-ui-radio__icon {
    border-radius: 50%;
    outline: var(--wcag-ui-radio-focus-width) solid var(--wcag-ui-radio-focus-color);
    outline-offset: var(--wcag-ui-radio-focus-ring-offset, 2px);
  }

  :has(.wcag-ui-radio__input:checked) .wcag-ui-radio__inner-circle {
    fill: var(--wcag-ui-radio-inner-color);
  }

  :has(.wcag-ui-radio__input:checked) .wcag-ui-radio__outer-circle {
    fill: var(--wcag-ui-radio-inner-color);
  }

  :has(.wcag-ui-radio__input:hover) .wcag-ui-radio__outer-circle {
    fill: var(--wcag-ui-radio-inner-color);
  }

  :has(.wcag-ui-radio__input[data-invalid]) .wcag-ui-radio__outer-circle {
    fill: var(--wcag-ui-radio-error-color);
  }

  :has(.wcag-ui-radio__input[data-invalid]) .wcag-ui-radio__label {
    color: var(--wcag-ui-radio-error-label-color);
  }

  :has(.wcag-ui-radio__input:disabled) .wcag-ui-radio__outer-circle {
    fill: var(--wcag-ui-radio-disabled-outer-color);
  }

  :has(.wcag-ui-radio__input:disabled) .wcag-ui-radio__label {
    color: var(--wcag-ui-radio-disabled-text-color);
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-radio__outer-circle {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-radio__outer-circle,
    :has(.wcag-ui-radio__input:hover) .wcag-ui-radio__outer-circle {
      fill: ButtonBorder;
    }

    :has(.wcag-ui-radio__input:checked) .wcag-ui-radio__outer-circle,
    :has(.wcag-ui-radio__input:checked) .wcag-ui-radio__inner-circle {
      fill: Highlight;
    }

    :has(.wcag-ui-radio__input:disabled) .wcag-ui-radio__outer-circle {
      fill: GrayText;
    }

    :has(.wcag-ui-radio__input:focus-visible) .wcag-ui-radio__icon {
      outline-color: ButtonText;
    }
  }
</style>
