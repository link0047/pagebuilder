<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import Field from "./Field.svelte";

  type InputType = "text" | "password" | "email" | "tel" | "url" | "search" | "number";
  type Variant = "flat" | "outlined" | "underlined" | "filled";
  type LabelPosition = "above" | "left" | "inside" | "notched";
  type Size = "sm" | "md" | "lg" | "xl";
  type Shape = "default" | "square" | "pill" | "rounded" | "curved";
  type SideOption = "both" | "leading" | "trailing";

  export type Props = Omit<HTMLInputAttributes, "type" | "size" | "value" | "children"> & {
    label: string;
    hideLabel?: boolean;
    type?: InputType;
    variant?: Variant;
    labelPosition?: LabelPosition;
    size?: Size;
    shape?: Shape;
    required?: boolean;
    value?: string | number | undefined;
    description?: string | Snippet;
    /** Error message. Shown (and the input marked invalid) when set. */
    error?: string;
    /** Mark invalid without a message. Defaults to `!!error`. */
    invalid?: boolean;
    ref?: HTMLInputElement | null;
    leading?: Snippet;
    trailing?: Snippet;
    /** Content on the label row before the label, e.g. a chip. See Field. */
    labelLeading?: Snippet;
    /** Content on the label row after the label, aligned to the end, e.g. a chip. See Field. */
    labelTrailing?: Snippet;
    passThroughSides?: SideOption;
  };

  type InputEvent<E extends Event> = E & { currentTarget: EventTarget & HTMLInputElement };

  let {
    label,
    hideLabel = false,
    type = "text",
    variant = "outlined",
    labelPosition = "above",
    size = "md",
    shape = "default",
    required = false,
    value = $bindable(),
    description,
    error,
    invalid,
    id,
    ref = $bindable(null),
    leading,
    trailing,
    labelLeading,
    labelTrailing,
    passThroughSides,
    class: className,
    oninput,
    onfocus,
    onblur,
    onanimationstart,
    ...restProps
  }: Props = $props();

  let focused = $state(false);
  let autofilled = $state(false);

  const effectivePosition = $derived(hideLabel ? "above" : labelPosition);
  const hasValue = $derived(value !== undefined && value !== null && `${value}`.length > 0);
  const isLabelFloating = $derived(focused || hasValue || autofilled);

  const passLeading = $derived(passThroughSides === "both" || passThroughSides === "leading");
  const passTrailing = $derived(passThroughSides === "both" || passThroughSides === "trailing");

  function handleInput(event: InputEvent<Event>): void {
    const input = event.currentTarget;
    if (type === "number") {
      const next = input.value === "" ? undefined : input.valueAsNumber;
      // Half-typed text such as "9." (or "9.0", on the way to "9.05") is the same number as 9. Assigning it
      // again would put "9" back into the box and drop the point, so a price could only be typed as a whole number.
      const held = value === undefined || value === "" ? undefined : Number(value);
      if (next !== held) value = next;
    } else {
      value = input.value;
    }
    oninput?.(event);
  }

  function handleFocus(event: InputEvent<FocusEvent>): void {
    focused = true;
    onfocus?.(event);
  }

  function handleBlur(event: InputEvent<FocusEvent>): void {
    focused = false;
    onblur?.(event);
  }

  // The autofill keyframes below exist only so the browser fires these events.
  function handleAnimationStart(event: InputEvent<AnimationEvent>): void {
    if (event.animationName.includes("autofill-start")) {
      autofilled = true;
    } else if (event.animationName.includes("autofill-cancel")) {
      autofilled = false;
    }

    onanimationstart?.(event);
  }
</script>

<Field
  {label}
  {hideLabel}
  {description}
  {error}
  {invalid}
  {required}
  id={id ?? undefined}
  class={className}
  {labelLeading}
  {labelTrailing}
  renderLabel={effectivePosition !== "notched" && effectivePosition !== "inside"}
  labelPosition={effectivePosition === "left" ? "left" : "above"}
>
  {#snippet control(field)}
    <div
      class={[
        "wcag-ui-textfield",
        variant !== "outlined" && `wcag-ui-textfield--${variant}`,
        size !== "md" && `wcag-ui-textfield--size-${size}`,
        shape !== "default" && `wcag-ui-textfield--shape-${shape}`,
      ]}
      data-label-position={effectivePosition}
    >
      <div class="wcag-ui-textfield__field">
        {#if leading}
          <span
            class={["wcag-ui-textfield__leading", passLeading && "wcag-ui-textfield__side--pass-through"]}
          >
            {@render leading()}
          </span>
        {/if}

        {#if effectivePosition === "inside"}
          <label
            id="{field.id}-label"
            for={field.id}
            class={["wcag-ui-textfield__inside-label", leading && "wcag-ui-textfield__inside-label--has-leading"]}
          >
            {label}
            {#if required}
              <span aria-hidden="true">*</span>
            {/if}
          </label>
        {/if}

        <input
          {...restProps}
          bind:this={ref}
          class={[
            "wcag-ui-textfield__input",
            leading && "wcag-ui-textfield__input--has-leading",
            trailing && "wcag-ui-textfield__input--has-trailing",
          ]}
          id={field.id}
          {type}
          {value}
          aria-describedby={field["aria-describedby"]}
          aria-invalid={field["aria-invalid"]}
          aria-required={field["aria-required"]}
          oninput={handleInput}
          onfocus={handleFocus}
          onblur={handleBlur}
          onanimationstart={handleAnimationStart}
        />

        {#if effectivePosition === "notched"}
          <div class="wcag-ui-textfield__notched-outline">
            <div class="wcag-ui-textfield__notched-outline-leading"></div>
            <div class="wcag-ui-textfield__notched-outline-notch">
              <label
                id="{field.id}-label"
                for={field.id}
                class={["wcag-ui-textfield__label", isLabelFloating && "wcag-ui-textfield__label--float"]}
              >
                {label}
                {#if required}
                  <span aria-hidden="true">*</span>
                {/if}
              </label>
            </div>
            <div class="wcag-ui-textfield__notched-outline-trailing"></div>
          </div>
        {/if}

        {#if trailing}
          <span
            class={["wcag-ui-textfield__trailing", passTrailing && "wcag-ui-textfield__side--pass-through"]}
          >
            {@render trailing()}
          </span>
        {/if}
      </div>
    </div>
  {/snippet}
</Field>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-textfield-label-color: #212121;
    --wcag-ui-textfield-label-font-size: .875rem;
    --wcag-ui-textfield-label-transition-duration: 0.15s;
    --wcag-ui-textfield-label-transition-timing: cubic-bezier(0.4, 0, 0.2, 1);

    /* Label that sits statically in the top-left corner inside the field */
    --wcag-ui-textfield-inside-label-font-size: .75rem;
    --wcag-ui-textfield-inside-label-offset: .3125rem;
    --wcag-ui-textfield-inside-label-gap: .125rem;

    --wcag-ui-textfield-input-padding-inline: .5rem;
    --wcag-ui-textfield-input-padding-block: 0;
    --wcag-ui-textfield-input-color: #212121;
    --wcag-ui-textfield-input-font-size: 1rem;
    --wcag-ui-textfield-input-font-weight: 400;
    --wcag-ui-textfield-input-letter-spacing: .04em;
    --wcag-ui-textfield-input-height: 2.5rem;
    --wcag-ui-textfield-input-border-width: 1px;
    --wcag-ui-textfield-input-border-style: solid;
    --wcag-ui-textfield-input-border-color: #989898;
    --wcag-ui-textfield-input-border-radius: .25rem;
    --wcag-ui-textfield-input-bg-color: #fff;
    --wcag-ui-textfield-input-outline-color: #000;
    --wcag-ui-textfield-input-outline-focus-color: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-textfield-input-outline-style: solid;
    --wcag-ui-textfield-input-outline-width: 2px;
    --wcag-ui-textfield-input-outline-offset: -2px;

    --wcag-ui-textfield-icon-size: 1.25rem;
    --wcag-ui-textfield-icon-gap: .5rem;
  }

  /* ── Base ── */
  .wcag-ui-textfield {
    position: relative;
  }

  .wcag-ui-textfield__field {
    position: relative;
    display: flex;
    align-items: center;
    flex: 1;
  }

  .wcag-ui-textfield__label {
    color: var(--wcag-ui-textfield-label-color);
    width: fit-content;
    font-size: var(--wcag-ui-textfield-label-font-size);
    pointer-events: none;
    transition: transform var(--wcag-ui-textfield-label-transition-duration) var(--wcag-ui-textfield-label-transition-timing);
  }

  .wcag-ui-textfield__input {
    box-sizing: border-box;
    outline: none;
    color: var(--wcag-ui-textfield-input-color);
    font-family: inherit;
    font-size: var(--wcag-ui-textfield-input-font-size);
    font-weight: var(--wcag-ui-textfield-input-font-weight);
    line-height: 1;
    letter-spacing: var(--wcag-ui-textfield-input-letter-spacing);
    width: 100%;
    height: var(--wcag-ui-textfield-input-height);
    padding-inline: var(--wcag-ui-textfield-input-padding-inline);
    border: var(--wcag-ui-textfield-input-border-width) var(--wcag-ui-textfield-input-border-style);
    border-color: var(--wcag-ui-textfield-input-border-color);
    border-radius: var(--wcag-ui-textfield-input-border-radius);
    background-color: var(--wcag-ui-textfield-input-bg-color);
    -webkit-appearance: none;
    appearance: none;
  }

  /* ── Elements ── */
  /* Leading / trailing slots */
  .wcag-ui-textfield__leading,
  .wcag-ui-textfield__trailing {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--wcag-ui-textfield-label-color);
    flex-shrink: 0;
  }

  .wcag-ui-textfield__leading {
    left: var(--wcag-ui-textfield-input-padding-inline);
  }

  .wcag-ui-textfield__trailing {
    right: var(--wcag-ui-textfield-input-padding-inline);
  }

  .wcag-ui-textfield__input--has-leading {
    padding-left: calc(var(--wcag-ui-textfield-icon-size) + (var(--wcag-ui-textfield-input-padding-inline) * 2));
  }

  .wcag-ui-textfield__input--has-trailing {
    padding-right: calc(var(--wcag-ui-textfield-icon-size) + (var(--wcag-ui-textfield-input-padding-inline) * 2));
  }

  .wcag-ui-textfield__side--pass-through {
    pointer-events: none;
    user-select: none;
  }

  /* Inside label: small, static, top-left, drawn over the input's top padding */
  .wcag-ui-textfield__inside-label {
    position: absolute;
    top: var(--wcag-ui-textfield-inside-label-offset);
    left: calc(var(--wcag-ui-textfield-input-border-width) + var(--wcag-ui-textfield-input-padding-inline));
    max-width: calc(100% - (var(--wcag-ui-textfield-input-border-width) + var(--wcag-ui-textfield-input-padding-inline)) * 2);
    overflow: hidden;
    color: var(--wcag-ui-textfield-label-color);
    font-size: var(--wcag-ui-textfield-inside-label-font-size);
    line-height: 1;
    text-overflow: ellipsis;
    white-space: nowrap;
    pointer-events: none;
  }

  .wcag-ui-textfield__inside-label--has-leading {
    left: calc(var(--wcag-ui-textfield-input-border-width) + var(--wcag-ui-textfield-icon-size) + var(--wcag-ui-textfield-input-padding-inline) * 2);
  }

  /* Notched outline (drawn instead of the input border) */
  .wcag-ui-textfield__notched-outline {
    pointer-events: none;
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: var(--wcag-ui-textfield-input-height);
    display: grid;
    grid-template-columns: var(--wcag-ui-textfield-input-padding-inline) minmax(auto, max-content) 1fr;
  }

  .wcag-ui-textfield__notched-outline-leading {
    border: var(--wcag-ui-textfield-input-border-width) var(--wcag-ui-textfield-input-border-style);
    border-right: none;
    border-color: var(--wcag-ui-textfield-input-border-color);
    border-bottom-left-radius: var(--wcag-ui-textfield-input-border-radius);
    border-top-left-radius: var(--wcag-ui-textfield-input-border-radius);
  }

  .wcag-ui-textfield__notched-outline-notch {
    border-top: var(--wcag-ui-textfield-input-border-width) var(--wcag-ui-textfield-input-border-style);
    border-bottom: var(--wcag-ui-textfield-input-border-width) var(--wcag-ui-textfield-input-border-style);
    border-color: var(--wcag-ui-textfield-input-border-color);
    display: flex;
    align-items: center;
  }

  .wcag-ui-textfield__notched-outline-trailing {
    border: var(--wcag-ui-textfield-input-border-width) var(--wcag-ui-textfield-input-border-style);
    border-left: none;
    border-color: var(--wcag-ui-textfield-input-border-color);
    border-bottom-right-radius: var(--wcag-ui-textfield-input-border-radius);
    border-top-right-radius: var(--wcag-ui-textfield-input-border-radius);
  }

  /* ── Variants ── */
  /* The inside label reads the same tokens so it stays aligned with the text */
  .wcag-ui-textfield--underlined :is(.wcag-ui-textfield__input, .wcag-ui-textfield__inside-label) {
    --wcag-ui-textfield-input-border-width: 2px;
    --wcag-ui-textfield-input-padding-inline: .25rem;
  }

  .wcag-ui-textfield--underlined .wcag-ui-textfield__input {
    --wcag-ui-textfield-input-border-radius: 0;
    border-top-width: 0;
    border-left-width: 0;
    border-right-width: 0;
  }

  .wcag-ui-textfield--flat .wcag-ui-textfield__input {
    --wcag-ui-textfield-input-bg-color: #f5f5f5;
    --wcag-ui-textfield-input-border-color: #f5f5f5;
  }

  .wcag-ui-textfield--filled .wcag-ui-textfield__input {
    --wcag-ui-textfield-input-bg-color: #f5f5f5;
    --wcag-ui-textfield-input-border-color: #dcdcdc;
  }

  /* Make room above the value for the inside label */
  .wcag-ui-textfield[data-label-position="inside"] .wcag-ui-textfield__input {
    padding-block-start: calc(var(--wcag-ui-textfield-inside-label-offset) + var(--wcag-ui-textfield-inside-label-font-size) + var(--wcag-ui-textfield-inside-label-gap));
  }

  .wcag-ui-textfield[data-label-position="notched"] .wcag-ui-textfield__input {
    border: none;
    outline: none;
    transition: none;
  }

  /* ── Sizes ── */
  .wcag-ui-textfield--size-sm {
    --wcag-ui-textfield-input-height: 2rem;
    --wcag-ui-textfield-input-font-size: .875rem;
    --wcag-ui-textfield-input-padding-inline: .375rem;
  }

  /* The small size is too short to fit a label above the value */
  .wcag-ui-textfield--size-sm[data-label-position="inside"] {
    --wcag-ui-textfield-input-height: 2.25rem;
  }

  .wcag-ui-textfield--size-lg {
    --wcag-ui-textfield-inside-label-font-size: .8125rem;
    --wcag-ui-textfield-input-height: 3rem;
    --wcag-ui-textfield-input-font-size: 1rem;
    --wcag-ui-textfield-input-padding-inline: .75rem;
  }

  .wcag-ui-textfield--size-xl {
    --wcag-ui-textfield-inside-label-font-size: .875rem;
    --wcag-ui-textfield-input-height: 3.5rem;
    --wcag-ui-textfield-input-font-size: 1.125rem;
    --wcag-ui-textfield-input-padding-inline: 1rem;
  }

  /* ── Shapes ── */
  .wcag-ui-textfield--shape-square {
    --wcag-ui-textfield-input-border-radius: 0;
  }

  .wcag-ui-textfield--shape-rounded {
    --wcag-ui-textfield-input-border-radius: .5rem;
  }

  .wcag-ui-textfield--shape-curved {
    --wcag-ui-textfield-input-border-radius: .75rem;
  }

  .wcag-ui-textfield--shape-pill {
    --wcag-ui-textfield-input-border-radius: 9999px;
    --wcag-ui-textfield-input-padding-inline: 1rem;
  }

  /* ── States ── */
  .wcag-ui-textfield:not(.wcag-ui-textfield--underlined, [data-label-position="notched"]) .wcag-ui-textfield__input:hover {
    outline: var(--wcag-ui-textfield-input-outline-width) var(--wcag-ui-textfield-input-outline-style) var(--wcag-ui-textfield-input-outline-color);
    outline-offset: var(--wcag-ui-textfield-input-outline-offset);
  }

  .wcag-ui-textfield:not(.wcag-ui-textfield--underlined, [data-label-position="notched"]) .wcag-ui-textfield__input:focus-within {
    outline: var(--wcag-ui-textfield-input-outline-width) var(--wcag-ui-textfield-input-outline-style) var(--wcag-ui-textfield-input-outline-focus-color);
    outline-offset: var(--wcag-ui-textfield-input-outline-offset);
  }

  .wcag-ui-textfield--underlined .wcag-ui-textfield__input:hover {
    border-bottom-color: var(--wcag-ui-textfield-input-outline-color);
  }

  .wcag-ui-textfield--underlined .wcag-ui-textfield__input:focus-within {
    border-bottom-color: var(--wcag-ui-textfield-input-outline-focus-color);
  }

  .wcag-ui-textfield__input:hover + .wcag-ui-textfield__notched-outline :is(.wcag-ui-textfield__notched-outline-notch, .wcag-ui-textfield__notched-outline-leading, .wcag-ui-textfield__notched-outline-trailing) {
    --wcag-ui-textfield-input-border-color: #000;
    --wcag-ui-textfield-input-border-width: 2px;
  }

  .wcag-ui-textfield__input:focus-within + .wcag-ui-textfield__notched-outline :is(.wcag-ui-textfield__notched-outline-notch, .wcag-ui-textfield__notched-outline-leading, .wcag-ui-textfield__notched-outline-trailing) {
    --wcag-ui-textfield-input-border-color: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-textfield-input-border-width: 2px;
  }

  /* Floating label: cut the notch out of the top border */
  .wcag-ui-textfield__label--float {
    transform: translateY(-80%) scale(.9);
    padding-inline: .25rem;
  }

  .wcag-ui-textfield__notched-outline-notch:has(> .wcag-ui-textfield__label--float) {
    border-top: none;
  }

  /* Invalid comes last so it wins over hover and focus colors */
  .wcag-ui-textfield .wcag-ui-textfield__input[aria-invalid="true"] {
    --wcag-ui-textfield-input-border-color: var(--wcag-ui-field-error-color, var(--wcag-ui-error-text-color, #b22327));
  }

  .wcag-ui-textfield .wcag-ui-textfield__input[aria-invalid="true"]:is(:hover, :focus-within) {
    border-color: var(--wcag-ui-field-error-color, var(--wcag-ui-error-text-color, #b22327));
  }

  .wcag-ui-textfield .wcag-ui-textfield__input[aria-invalid="true"] + .wcag-ui-textfield__notched-outline :is(.wcag-ui-textfield__notched-outline-notch, .wcag-ui-textfield__notched-outline-leading, .wcag-ui-textfield__notched-outline-trailing) {
    --wcag-ui-textfield-input-border-color: var(--wcag-ui-field-error-color, var(--wcag-ui-error-text-color, #b22327));
  }

  /* Browser autofill: the keyframes are empty, they only make the browser fire animationstart */
  .wcag-ui-textfield__input:-webkit-autofill {
    animation-name: wcag-ui-autofill-start;
  }

  .wcag-ui-textfield__input:not(:-webkit-autofill) {
    animation-name: wcag-ui-autofill-cancel;
  }

  @keyframes wcag-ui-autofill-start {
    from {}
    to {}
  }

  @keyframes wcag-ui-autofill-cancel {
    from {}
    to {}
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-textfield__input,
    .wcag-ui-textfield__label {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-textfield__input {
      border: 2px solid ButtonBorder;
      background-color: Field;
      color: FieldText;
    }

    .wcag-ui-textfield__input:focus {
      outline: 3px solid Highlight;
    }

    .wcag-ui-textfield__notched-outline-leading,
    .wcag-ui-textfield__notched-outline-notch,
    .wcag-ui-textfield__notched-outline-trailing {
      border-color: ButtonBorder;
    }

    .wcag-ui-textfield__label {
      color: FieldText;
    }
  }
</style>
