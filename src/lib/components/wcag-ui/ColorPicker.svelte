<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import { createColorPickerState } from "./color-picker-state.svelte";

  export type ColorPickerProps = Omit<HTMLInputAttributes, "type" | "value" | "children" | "onchange" | "list"> & {
    /** Any CSS color. Empty when none is chosen. */
    value?: string;
    /** The name of the control: the legend. */
    label?: string;
    /** Id of the text input. Generated when omitted. */
    id?: string;
    /** The user chose a valid color, or cleared the field. Invalid text never reaches it. */
    onchange?: (value: string) => void;
  };

  let {
    value = $bindable(""),
    label = "Color",
    id,
    onchange,
    oninput,
    onblur,
    class: className,
    "aria-describedby": describedByProp,
    ...restProps
  }: ColorPickerProps = $props();

  const uid = $props.id();

  const colorState = createColorPickerState(
    () => value,
    (newValue) => (value = newValue),
    uid,
  );

  const textId = $derived(id ?? colorState.textId);

  // Typed text is held in `value` as it is typed, valid or not. The error waits until
  // the user has left the field once, so it doesn't appear while they are still typing.
  let touched = $state(false);
  const valid = $derived(colorState.isValidColor(value));
  const invalid = $derived(touched && !valid);
  const describedBy = $derived([describedByProp, invalid ? colorState.errorId : null].filter(Boolean).join(" ") || undefined);

  // Spoken when a choice is made, not on every step of dragging through the picker.
  let announcement = $state("");

  function handleSwatchInput(event: Event & { currentTarget: HTMLInputElement }) {
    colorState.value = event.currentTarget.value;
    onchange?.(colorState.value);
  }

  function handleSwatchChange() {
    announcement = `Selected color: ${colorState.value}`;
  }

  function handleTextInput(event: Event & { currentTarget: HTMLInputElement }) {
    colorState.value = event.currentTarget.value;
    if (colorState.isValidColor(colorState.value)) onchange?.(colorState.value.trim());
    oninput?.(event);
  }

  function handleTextBlur(event: FocusEvent & { currentTarget: HTMLInputElement }) {
    touched = true;
    if (valid && colorState.value.trim() !== "") announcement = `Selected color: ${colorState.value.trim()}`;
    onblur?.(event);
  }
</script>

<fieldset class={["wcag-ui-color-picker", invalid && "wcag-ui-color-picker--invalid", className]}>
  <legend class="wcag-ui-color-picker__legend">{label}</legend>

  <div class="wcag-ui-color-picker__visually-hidden" role="status">{announcement}</div>

  <!--
    Swatch and text share one bordered box rather than sitting side by side as
    two grid items. The pair then costs roughly one control's width, which is
    what lets this fit in a narrow panel column.
  -->
  <div class="wcag-ui-color-picker__field">
    <label for={colorState.colorId} class="wcag-ui-color-picker__visually-hidden">Color swatch</label>
    <input
      data-testid="color-picker-swatch"
      id={colorState.colorId}
      class="wcag-ui-color-picker__input-color"
      type="color"
      value={colorState.normalizedHex}
      oninput={handleSwatchInput}
      onchange={handleSwatchChange}
    />

    <label for={textId} class="wcag-ui-color-picker__visually-hidden">Color value</label>
    <input
      spellcheck="false"
      autocomplete="off"
      placeholder="#000000"
      {...restProps}
      data-testid="color-picker-text-input"
      id={textId}
      class="wcag-ui-color-picker__input-text"
      type="text"
      value={colorState.value}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      oninput={handleTextInput}
      onblur={handleTextBlur}
    />
  </div>

  {#if invalid}
    <span id={colorState.errorId} class="wcag-ui-color-picker__message-error" role="alert">
      Please enter a valid CSS color (e.g., #000, #000000, rgb(0,0,0), transparent)
    </span>
  {/if}
</fieldset>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-color-picker-border-color: transparent;
    --wcag-ui-color-picker-border-width: 0;
    --wcag-ui-color-picker-border-radius: .5rem;
    --wcag-ui-color-picker-padding: 0;
    --wcag-ui-color-picker-gap: .375rem;
    --wcag-ui-color-picker-font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";

    --wcag-ui-color-picker-legend-font-size: .875rem;
    --wcag-ui-color-picker-legend-line-height: 1.4;
    --wcag-ui-color-picker-legend-color: inherit;

    --wcag-ui-color-picker-input-border-color: #989898;
    --wcag-ui-color-picker-input-border-width: 1px;
    --wcag-ui-color-picker-input-border-radius: .75rem;
    /* The swatch is inset in the field, so it gets its own, smaller radius (a full-field radius would make it a circle) */
    --wcag-ui-color-picker-input-color-border-radius: .375rem;
    --wcag-ui-color-picker-input-outline-width: 2px;
    --wcag-ui-color-picker-input-outline-offset: -2px;
    --wcag-ui-color-picker-input-transition-duration: 0.2s;
    --wcag-ui-color-picker-input-transition-timing: cubic-bezier(0.4, 0, 0.2, 1);

    /* Inset in the field, so smaller than the old standalone 2.5rem. */
    --wcag-ui-color-picker-input-color-size: 1.5rem;
    --wcag-ui-color-picker-input-color-bg-color: transparent;
    /*
      The swatch needs its own outline: the field behind it is white, so a
      white or near-white value is otherwise invisible. Sized in px, not the
      field's border width — it has to read against the colour it contains,
      not match the box around it.
    */
    --wcag-ui-color-picker-input-color-border-width: 2px;
    --wcag-ui-color-picker-input-color-border-color: #989898;

    --wcag-ui-color-picker-field-gap: .375rem;
    --wcag-ui-color-picker-field-padding: .4375rem;
    --wcag-ui-color-picker-field-height: 2.5rem;

    --wcag-ui-color-picker-input-text-font-size: 1rem;
    --wcag-ui-color-picker-input-text-font-weight: 400;
    --wcag-ui-color-picker-input-text-line-height: 1;
    --wcag-ui-color-picker-input-text-padding-inline: .25rem;
    --wcag-ui-color-picker-input-text-color: #212121;

    --wcag-ui-color-picker-focus-outline-color: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-color-picker-hover-outline-color: #000;

    --wcag-ui-color-picker-error-color: var(--wcag-ui-error-text-color, #b22327);
  }

  /* ── Base ── */
  .wcag-ui-color-picker {
    box-sizing: border-box;
    border: var(--wcag-ui-color-picker-border-width) solid var(--wcag-ui-color-picker-border-color);
    border-radius: var(--wcag-ui-color-picker-border-radius);
    padding: var(--wcag-ui-color-picker-padding);
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: var(--wcag-ui-color-picker-gap);
    font-family: var(--wcag-ui-color-picker-font-family);
    /*
      A <fieldset> defaults to `min-inline-size: min-content`, which is why
      this control refused to shrink and overflowed its container regardless
      of what the parent did. It's a UA style on fieldset specifically, not
      the usual flex/grid min-size rule.
    */
    min-inline-size: 0;
  }

  .wcag-ui-color-picker__legend {
    line-height: var(--wcag-ui-color-picker-legend-line-height);
    float: left;
    padding: 0;
    font-size: var(--wcag-ui-color-picker-legend-font-size);
    /* Reads Field's optional label weight, so a panel that sets it styles this legend too. Not declared in :root, where it would resolve before any ancestor could set it. */
    font-weight: var(--wcag-ui-color-picker-legend-font-weight, var(--wcag-ui-field-label-font-weight, 600));
    color: var(--wcag-ui-color-picker-legend-color);
  }

  /*
    The bordered box. The border/outline lives here rather than on the two
    inputs, so the swatch reads as sitting inside the field.
  */
  .wcag-ui-color-picker__field {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: var(--wcag-ui-color-picker-field-gap);
    /* Without this the text input's intrinsic width sets a floor. */
    min-width: 0;
    height: var(--wcag-ui-color-picker-field-height);
    padding-inline-start: var(--wcag-ui-color-picker-field-padding);
    background: #fff;
    border: var(--wcag-ui-color-picker-input-border-width) solid var(--wcag-ui-color-picker-input-border-color);
    border-radius: var(--wcag-ui-color-picker-input-border-radius);
    outline: var(--wcag-ui-color-picker-input-outline-width) solid transparent;
    outline-offset: var(--wcag-ui-color-picker-input-outline-offset);
    transition: outline-color var(--wcag-ui-color-picker-input-transition-duration) var(--wcag-ui-color-picker-input-transition-timing);
  }

  .wcag-ui-color-picker__input-color {
    box-sizing: border-box;
    appearance: none;
    flex-shrink: 0;
    padding: 0;
    width: var(--wcag-ui-color-picker-input-color-size);
    height: var(--wcag-ui-color-picker-input-color-size);
    aspect-ratio: 1 / 1;
    cursor: pointer;
    border: var(--wcag-ui-color-picker-input-color-border-width) solid var(--wcag-ui-color-picker-input-color-border-color);
    border-radius: var(--wcag-ui-color-picker-input-color-border-radius);
    background-color: var(--wcag-ui-color-picker-input-color-bg-color);
    outline-offset: 1px;
  }

  /*
    The fill itself. Sized to 100% of the input's content box rather than the
    token, since the input's own border now takes up part of that box —
    hard-coding the token here would push the fill past the border.
  */
  .wcag-ui-color-picker__input-color::-webkit-color-swatch {
    width: 100%;
    height: 100%;
    border: none;
    border-radius: calc(var(--wcag-ui-color-picker-input-color-border-radius) - 2px);
  }

  .wcag-ui-color-picker__input-color::-webkit-color-swatch-wrapper {
    padding: 0;
    border: none;
    background: none;
  }

  /* Firefox */
  .wcag-ui-color-picker__input-color::-moz-color-swatch {
    width: 100%;
    height: 100%;
    border: none;
    border-radius: calc(var(--wcag-ui-color-picker-input-color-border-radius) - 2px);
  }

  .wcag-ui-color-picker__input-color::-moz-focus-inner {
    padding: 0;
    border: none;
    background: none;
  }

  .wcag-ui-color-picker__input-text {
    box-sizing: border-box;
    appearance: none;
    flex: 1;
    /*
      Text inputs carry an implicit `size="20"` — roughly 180px of intrinsic
      width they will not shrink below. In a flex row that becomes the floor
      for the whole control, and the overflow lands on whatever contains it.
    */
    min-width: 0;
    width: 100%;
    height: 100%;
    border: none;
    outline: none;
    background: none;
    line-height: var(--wcag-ui-color-picker-input-text-line-height);
    font-size: var(--wcag-ui-color-picker-input-text-font-size);
    font-weight: var(--wcag-ui-color-picker-input-text-font-weight);
    padding-inline: var(--wcag-ui-color-picker-input-text-padding-inline);
    color: var(--wcag-ui-color-picker-input-text-color);
    /* Long values (rgb(...), color names) truncate rather than push. */
    text-overflow: ellipsis;
  }

  .wcag-ui-color-picker__message-error {
    font-size: 0.875rem;
    color: var(--wcag-ui-color-picker-error-color);
    line-height: 1.3;
  }

  /* ── States ── */
  .wcag-ui-color-picker--invalid .wcag-ui-color-picker__field {
    --wcag-ui-color-picker-input-border-color: var(--wcag-ui-color-picker-error-color);
  }

  /*
    Focus and hover move to the wrapper: the inputs no longer have borders of
    their own, so a ring on them would sit inside the field and read as a
    second box.
  */
  .wcag-ui-color-picker__field:has(:focus-visible) {
    outline-color: var(--wcag-ui-color-picker-focus-outline-color);
  }

  .wcag-ui-color-picker__field:hover {
    outline-color: var(--wcag-ui-color-picker-hover-outline-color);
  }

  /*
    The swatch is separately focusable, and a ring on the wrapper alone can't
    show which of the two has focus. This gives the swatch its own.
  */
  .wcag-ui-color-picker__input-color:focus-visible {
    outline: 2px solid var(--wcag-ui-color-picker-focus-outline-color);
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-color-picker__field {
      transition: none;
    }
  }

  @media (prefers-contrast: high) {
    .wcag-ui-color-picker__field {
      border-width: 2px;
    }

    .wcag-ui-color-picker {
      --wcag-ui-color-picker-input-color-border-color: #000;
      --wcag-ui-color-picker-input-color-border-width: 3px;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-color-picker__field {
      border-color: ButtonBorder;
      background: Field;
    }

    /* Keep the color being chosen visible; the border around it still follows the system colors */
    .wcag-ui-color-picker__input-color {
      forced-color-adjust: none;
      border-color: ButtonBorder;
    }

    .wcag-ui-color-picker__input-text {
      color: FieldText;
    }

    .wcag-ui-color-picker__message-error {
      color: CanvasText;
    }
  }

  .wcag-ui-color-picker__visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }
</style>
