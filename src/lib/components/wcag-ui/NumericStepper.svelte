<script module lang="ts">
  function clamp(n: number, lower: number, upper: number): number {
    return Math.min(Math.max(n, lower), upper);
  }

  /** Number of decimal places in a number, e.g. 0.25 -> 2. */
  function decimals(n: number): number {
    const text = String(n);

    if (text.includes("e-")) {
      return Number(text.split("e-")[1]);
    }

    const dot = text.indexOf(".");
    return dot === -1 ? 0 : text.length - dot - 1;
  }
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import Button, { type Props as ButtonProps } from "./Button.svelte";
  import Field from "./Field.svelte";

  type Variant = "separated" | "attached" | "contained";
  type Size = "sm" | "md" | "lg" | "xl";
  type Shape = "default" | "square" | "rounded" | "pill" | "circle";
  type LabelPosition = "above" | "left";
  type ButtonColor = NonNullable<ButtonProps["color"]>;
  type ButtonVariant = NonNullable<ButtonProps["variant"]>;

  export type Props = Omit<
    HTMLInputAttributes,
    "type" | "size" | "value" | "min" | "max" | "step" | "onchange" | "children" | "readonly" | "disabled" | "role"
  > & {
    label: string;
    hideLabel?: boolean;
    /** Only "above" and "left" make sense here. */
    labelPosition?: LabelPosition;
    description?: string | Snippet;
    /** Error message. Shown (and the stepper marked invalid) when set. */
    error?: string;
    /** Mark invalid without a message. Defaults to `!!error`. */
    invalid?: boolean;
    required?: boolean;

    /** Current value. Bindable. Starts at `min` when undefined. */
    value?: number;
    min?: number;
    max?: number;
    step?: number;
    /** Fires on button press, key step and committed typing (blur or Enter), never per keystroke. */
    onchange?: (value: number) => void;

    /**
     * separated: round buttons either side of the value, no frame.
     * attached: one bordered box with dividers.
     * contained: one pill-shaped outline, no dividers.
     */
    variant?: Variant;
    size?: Size;
    /**
     * Frame radius for attached/contained, button shape for separated.
     * "default" is circle buttons (separated), rounded (attached) or pill (contained).
     * "circle" gives round buttons. In attached/contained they sit inset inside a pill frame
     * (a frame can't be a circle) and the attached dividers are dropped.
     * In separated, "pill" also renders as circle.
     */
    shape?: Shape;
    /** Color of the buttons. Defaults to "secondary" (separated) or "default" (attached/contained). */
    color?: ButtonColor;
    /** Button style. Defaults to "filled" (separated) or "ghost" (attached/contained). */
    buttonVariant?: ButtonVariant;
    /** Let the user type into the value. When false the value is display text and only buttons/keys change it. */
    editable?: boolean;
    fullWidth?: boolean;
    disabled?: boolean;
    /** Accessible names for the icon-only buttons. */
    decrementLabel?: string;
    incrementLabel?: string;
    ref?: HTMLInputElement | null;
  };

  type InputEvent<E extends Event> = E & { currentTarget: EventTarget & HTMLInputElement };

  let {
    label,
    hideLabel = false,
    labelPosition = "above",
    description,
    error,
    invalid,
    required = false,
    id,
    value = $bindable(),
    min = 0,
    max = 99,
    step = 1,
    onchange,
    variant = "separated",
    size = "md",
    shape = "default",
    color,
    buttonVariant,
    editable = false,
    fullWidth = false,
    disabled = false,
    decrementLabel = "Decrease",
    incrementLabel = "Increase",
    ref = $bindable(null),
    class: className,
    oninput,
    onkeydown,
    onblur,
    ...restProps
  }: Props = $props();

  /** What the user has typed but not committed yet. null when not editing. */
  let draft = $state<string | null>(null);
  /** Text for the live region. Only set by the buttons, the input announces itself. */
  let announcement = $state("");

  const stepSize = $derived(step > 0 ? step : 1);
  const precision = $derived(decimals(stepSize));
  const current = $derived(typeof value === "number" && Number.isFinite(value) ? value : min);
  const atMin = $derived(current <= min);
  const atMax = $derived(current >= max);
  const display = $derived(draft ?? current.toFixed(precision));

  // Width of the value area, in characters of the widest possible value, so the stepper doesn't jump.
  const chars = $derived(Math.max(min.toFixed(precision).length, max.toFixed(precision).length, 1));

  const inputMode = $derived(min < 0 ? "text" : precision === 0 ? "numeric" : "decimal");
  const resolvedShape = $derived(
    shape === "circle" ? "pill" : shape !== "default" ? shape : variant === "attached" ? "rounded" : "pill",
  );
  const resolvedColor = $derived<ButtonColor>(color ?? (variant === "separated" ? "secondary" : "default"));
  const resolvedButtonVariant = $derived<ButtonVariant>(buttonVariant ?? (variant === "separated" ? "filled" : "ghost"));

  // Inside a frame the buttons are flush squares and the frame's radius does the rounding.
  // shape="circle" in a frame is the exception: round buttons inset inside the pill, so hover stays round.
  const buttonShape = $derived(
    shape === "circle"
      ? "circle"
      : variant !== "separated"
        ? "square"
        : shape === "square"
          ? "square"
          : shape === "rounded"
            ? "rounded-square"
            : "circle",
  );
  const insetButtons = $derived(shape === "circle" && variant !== "separated");

  // Keep the value inside [min, max] when it is unset, out of range, or the bounds change.
  $effect.pre(() => {
    const next = clamp(current, min, max);

    if (next !== value) {
      value = next;
    }
  });

  /** Returns true when the value changed. */
  function commit(next: number): boolean {
    const bounded = clamp(Number(next.toFixed(precision)), min, max);

    if (bounded === value) {
      return false;
    }

    value = bounded;
    onchange?.(bounded);
    return true;
  }

  function stepBy(direction: 1 | -1, multiplier = 1, announce = false): void {
    if (disabled) {
      return;
    }

    if (commit(current + direction * stepSize * multiplier) && announce) {
      announcement = current.toFixed(precision);
    }
  }

  function commitDraft(): void {
    if (draft === null) {
      return;
    }

    const text = draft.trim();
    const parsed = Number(text.replace(",", "."));
    draft = null;

    if (text !== "" && Number.isFinite(parsed)) {
      commit(parsed);
    }
  }

  function handleInput(event: InputEvent<Event>): void {
    if (editable) {
      draft = event.currentTarget.value;
    }

    oninput?.(event);
  }

  function handleBlur(event: InputEvent<FocusEvent>): void {
    commitDraft();
    onblur?.(event);
  }

  function handleKeydown(event: InputEvent<KeyboardEvent>): void {
    onkeydown?.(event);

    if (event.defaultPrevented || disabled || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    switch (event.key) {
      case "ArrowUp":
        event.preventDefault();
        commitDraft();
        stepBy(1);
        break;
      case "ArrowDown":
        event.preventDefault();
        commitDraft();
        stepBy(-1);
        break;
      case "PageUp":
        event.preventDefault();
        commitDraft();
        stepBy(1, 10);
        break;
      case "PageDown":
        event.preventDefault();
        commitDraft();
        stepBy(-1, 10);
        break;
      case "Home":
        // In an editable field Home/End move the caret instead.
        if (!editable) {
          event.preventDefault();
          commit(min);
        }
        break;
      case "End":
        if (!editable) {
          event.preventDefault();
          commit(max);
        }
        break;
      case "Enter":
        if (draft !== null) {
          event.preventDefault();
          commitDraft();
        }
        break;
    }
  }
</script>

<Field
  {label}
  {hideLabel}
  {labelPosition}
  {description}
  {error}
  {invalid}
  {required}
  id={id ?? undefined}
  class={className}
>
  {#snippet control(field)}
    <div
      role="group"
      aria-labelledby="{field.id}-label"
      class={[
        "wcag-ui-numeric-stepper",
        `wcag-ui-numeric-stepper--${variant}`,
        `wcag-ui-numeric-stepper--shape-${resolvedShape}`,
        size !== "md" && `wcag-ui-numeric-stepper--size-${size}`,
        insetButtons && "wcag-ui-numeric-stepper--inset-buttons",
        fullWidth && "wcag-ui-numeric-stepper--full-width",
      ]}
      style:--_chars={chars}
      data-invalid={field["aria-invalid"]}
      data-disabled={disabled || undefined}
    >
      <Button
        variant={resolvedButtonVariant}
        color={resolvedColor}
        {size}
        shape={buttonShape}
        {disabled}
        aria-label={decrementLabel}
        aria-disabled={atMin || undefined}
        onclick={() => stepBy(-1, 1, true)}
      >
        <svg viewBox="0 0 24 24" class="wcag-ui-numeric-stepper__icon" aria-hidden="true" focusable="false">
          <path d="M5 12h14" />
        </svg>
      </Button>

      <input
        autocomplete="off"
        {...restProps}
        bind:this={ref}
        class="wcag-ui-numeric-stepper__input"
        id={field.id}
        type="text"
        role="spinbutton"
        inputmode={inputMode}
        value={display}
        readonly={!editable}
        {disabled}
        aria-valuenow={current}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-describedby={field["aria-describedby"]}
        aria-invalid={field["aria-invalid"]}
        aria-required={field["aria-required"]}
        oninput={handleInput}
        onkeydown={handleKeydown}
        onblur={handleBlur}
      />

      <Button
        variant={resolvedButtonVariant}
        color={resolvedColor}
        {size}
        shape={buttonShape}
        {disabled}
        aria-label={incrementLabel}
        aria-disabled={atMax || undefined}
        onclick={() => stepBy(1, 1, true)}
      >
        <svg viewBox="0 0 24 24" class="wcag-ui-numeric-stepper__icon" aria-hidden="true" focusable="false">
          <path d="M5 12h14M12 5v14" />
        </svg>
      </Button>

      <!-- Announces the new value when focus is on a button; the input announces itself. -->
      <span class="wcag-ui-numeric-stepper__status" aria-live="polite" aria-atomic="true">{announcement}</span>
    </div>
  {/snippet}
</Field>

<style>
  /* ── Variables ── */
  /*
    Not defined here on purpose, because their defaults depend on variant/shape. Set them to override:
      --wcag-ui-numeric-stepper-border-width     (0 for separated, 1px otherwise)
      --wcag-ui-numeric-stepper-border-radius    (set by the shape prop)
      --wcag-ui-numeric-stepper-divider-width    (attached only, 1px)
      --wcag-ui-numeric-stepper-divider-color    (attached only, follows the border color)
      --wcag-ui-numeric-stepper-value-font-size  (set by the size prop)
      --wcag-ui-numeric-stepper-padding          (0, or .25rem with shape="circle" in attached/contained)
  */
  :root {
    /* Layout */
    --wcag-ui-numeric-stepper-gap: 0;

    /* Outline around the whole stepper (attached and contained) */
    --wcag-ui-numeric-stepper-bg-color: transparent;
    --wcag-ui-numeric-stepper-border-style: solid;
    --wcag-ui-numeric-stepper-border-color: #989898;
    --wcag-ui-numeric-stepper-disabled-border-color: #d0d0d1;

    /* Value */
    --wcag-ui-numeric-stepper-value-color: #212121;
    --wcag-ui-numeric-stepper-value-font-weight: 400;
    --wcag-ui-numeric-stepper-value-letter-spacing: .04em;
    --wcag-ui-numeric-stepper-value-padding-inline: .75rem;
    --wcag-ui-numeric-stepper-disabled-color: #5d5d5d;

    /* Focus ring on the value */
    --wcag-ui-numeric-stepper-outline-color: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-numeric-stepper-outline-style: solid;
    --wcag-ui-numeric-stepper-outline-width: 2px;
    --wcag-ui-numeric-stepper-outline-offset: -2px;

    /* Buttons while the value is at min or max */
    --wcag-ui-numeric-stepper-limit-opacity: .4;
  }

  /* ── Base ── */
  .wcag-ui-numeric-stepper {
    --_border-width: 1px;
    --_radius: 0px;
    --_padding: 0;
    --_font-size: 1rem;

    position: relative;
    box-sizing: border-box;
    display: inline-flex;
    align-items: stretch;
    vertical-align: top;
    min-width: 0;
    max-width: 100%;
    gap: var(--wcag-ui-numeric-stepper-gap);
    background-color: var(--wcag-ui-numeric-stepper-bg-color);
    border-style: var(--wcag-ui-numeric-stepper-border-style);
    border-color: var(--wcag-ui-numeric-stepper-border-color);
    border-width: var(--wcag-ui-numeric-stepper-border-width, var(--_border-width));
    border-radius: var(--wcag-ui-numeric-stepper-border-radius, var(--_radius));
    padding: var(--wcag-ui-numeric-stepper-padding, var(--_padding));

    /* A button at its limit stays focusable (aria-disabled), so it needs to look disabled */
    --wcag-ui-button-aria-disabled-opacity: var(--wcag-ui-numeric-stepper-limit-opacity);
  }

  .wcag-ui-numeric-stepper > :global(.wcag-ui-button) {
    flex-shrink: 0;
  }

  .wcag-ui-numeric-stepper__icon {
    width: 1.25em;
    height: 1.25em;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
    stroke-linecap: round;
  }

  .wcag-ui-numeric-stepper__input {
    box-sizing: border-box;
    flex: 0 1 auto;
    min-width: 0;
    /*
      Room for the widest value plus breathing space on each side. The space is part of the width, not
      padding, so when the container is narrower the input shrinks and the text gets all the room
      before it truncates.
    */
    width: calc(var(--_chars) * 1ch + var(--wcag-ui-numeric-stepper-value-padding-inline) * 2);
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    outline: none;
    background: transparent;
    appearance: none;
    color: var(--wcag-ui-numeric-stepper-value-color);
    font-family: inherit;
    font-size: var(--wcag-ui-numeric-stepper-value-font-size, var(--_font-size));
    font-weight: var(--wcag-ui-numeric-stepper-value-font-weight);
    font-variant-numeric: tabular-nums;
    letter-spacing: var(--wcag-ui-numeric-stepper-value-letter-spacing);
    line-height: 1;
    text-align: center;
    text-overflow: ellipsis;
  }

  .wcag-ui-numeric-stepper__input[readonly] {
    caret-color: transparent;
    cursor: default;
  }

  .wcag-ui-numeric-stepper--full-width {
    display: flex;
    width: 100%;
  }

  .wcag-ui-numeric-stepper--full-width .wcag-ui-numeric-stepper__input {
    flex: 1 1 auto;
    width: auto;
  }

  /* ── Variants ── */
  .wcag-ui-numeric-stepper--separated {
    --_border-width: 0;
  }

  /*
    Buttons sit flush inside the frame. Their outer corners are rounded to match the frame instead of
    clipping them with overflow: hidden, which cuts into outlined borders and focus rings.
  */
  .wcag-ui-numeric-stepper:is(.wcag-ui-numeric-stepper--attached, .wcag-ui-numeric-stepper--contained) {
    --_inner-radius: calc(var(--wcag-ui-numeric-stepper-border-radius, var(--_radius)) - var(--wcag-ui-numeric-stepper-border-width, var(--_border-width)));
    /* Keep the buttons' focus ring inside the frame */
    --wcag-ui-button-outline-offset: -2px;
  }

  /* The buttons are the only <button>s in the frame, so first/last-of-type picks them out */
  .wcag-ui-numeric-stepper:is(.wcag-ui-numeric-stepper--attached, .wcag-ui-numeric-stepper--contained):not(.wcag-ui-numeric-stepper--inset-buttons) > :global(.wcag-ui-button:first-of-type) {
    border-start-start-radius: var(--_inner-radius);
    border-end-start-radius: var(--_inner-radius);
  }

  .wcag-ui-numeric-stepper:is(.wcag-ui-numeric-stepper--attached, .wcag-ui-numeric-stepper--contained):not(.wcag-ui-numeric-stepper--inset-buttons) > :global(.wcag-ui-button:last-of-type) {
    border-start-end-radius: var(--_inner-radius);
    border-end-end-radius: var(--_inner-radius);
  }

  .wcag-ui-numeric-stepper--attached .wcag-ui-numeric-stepper__input {
    border-inline: var(--wcag-ui-numeric-stepper-divider-width, 1px) var(--wcag-ui-numeric-stepper-border-style) var(--wcag-ui-numeric-stepper-divider-color, var(--wcag-ui-numeric-stepper-border-color));
  }

  /* Circle buttons inside a frame: inset them so the circles sit inside the pill, no dividers */
  .wcag-ui-numeric-stepper--inset-buttons {
    --_padding: .25rem;
  }

  .wcag-ui-numeric-stepper--attached.wcag-ui-numeric-stepper--inset-buttons .wcag-ui-numeric-stepper__input {
    border-inline: 0;
  }

  /* ── Shapes ── */
  .wcag-ui-numeric-stepper--shape-square {
    --_radius: 0px;
  }

  .wcag-ui-numeric-stepper--shape-rounded {
    --_radius: .5rem;
  }

  .wcag-ui-numeric-stepper--shape-pill {
    --_radius: 9999px;
  }

  /* ── Sizes ── */
  .wcag-ui-numeric-stepper--size-sm {
    --_font-size: .875rem;
  }

  .wcag-ui-numeric-stepper--size-lg {
    --_font-size: 1.125rem;
  }

  .wcag-ui-numeric-stepper--size-xl {
    --_font-size: 1.25rem;
  }

  /* ── States ── */
  .wcag-ui-numeric-stepper__input:focus-visible {
    outline: var(--wcag-ui-numeric-stepper-outline-width) var(--wcag-ui-numeric-stepper-outline-style) var(--wcag-ui-numeric-stepper-outline-color);
    outline-offset: var(--wcag-ui-numeric-stepper-outline-offset);
  }

  .wcag-ui-numeric-stepper__input:disabled {
    color: var(--wcag-ui-numeric-stepper-disabled-color);
    cursor: not-allowed;
  }

  .wcag-ui-numeric-stepper[data-disabled] {
    border-color: var(--wcag-ui-numeric-stepper-disabled-border-color);
  }

  /* Invalid comes last so it wins over the other border colors */
  .wcag-ui-numeric-stepper[data-invalid] {
    border-color: var(--wcag-ui-field-error-color, var(--wcag-ui-error-text-color, #b22327));
  }

  /* Separated has no frame, so mark the value itself */
  .wcag-ui-numeric-stepper--separated[data-invalid] .wcag-ui-numeric-stepper__input {
    box-shadow: inset 0 -2px 0 var(--wcag-ui-field-error-color, var(--wcag-ui-error-text-color, #b22327));
  }

  /* ── Accessibility ── */
  /* Visually hidden, still announced */
  .wcag-ui-numeric-stepper__status {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    border: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    .wcag-ui-numeric-stepper:not(.wcag-ui-numeric-stepper--separated) {
      border: 2px solid ButtonBorder;
    }

    .wcag-ui-numeric-stepper__input {
      color: FieldText;
    }

    .wcag-ui-numeric-stepper__input:focus-visible {
      outline: 3px solid Highlight;
    }
  }
</style>
