<script lang="ts">
  import type { Snippet } from "svelte";
  import Field from "#lib/components/wcag-ui/Field.svelte";
  import Slider, { type Props as SliderProps } from "#lib/components/wcag-ui/Slider.svelte";

  export type Props = Pick<
    SliderProps,
    "min" | "max" | "step" | "color" | "size" | "variant" | "disabled" | "showEndCaps"
  > & {
    label: string;
    hideLabel?: boolean;
    /** Shown under the slider and the input. */
    description?: string | Snippet;
    /** Error message. Shown (and the input marked invalid) when set. */
    error?: string;
    invalid?: boolean;
    required?: boolean;
    id?: string;
    value?: number;
    /** Suffix shown inside the number box, e.g. "px" or "rem". Display only; `value` stays a number. */
    unit?: string;
    /** Small pill at the top right of the field, e.g. "Desktop override". Meant for use with a visible label. */
    badge?: string;
    /** Hide the number box and show just the slider with its value bubble. */
    showInput?: boolean;
    /** Fires when a change is committed: slider release or key press, number blur or Enter. */
    onchange?: (value: number) => void;
    class?: string;
  };

  let {
    label,
    hideLabel = false,
    description,
    error,
    invalid,
    required = false,
    id,
    value = $bindable(0),
    min = 0,
    max = 100,
    step = 1,
    unit,
    badge,
    showInput = true,
    // Min and max are drawn under the slider's ends, so Slider's own side caps stay off.
    showEndCaps = true,
    color = "primary",
    variant = "outline",
    onchange,
    class: className,
    ...sliderProps
  }: Props = $props();

  /** Typed text not yet committed; null when the input mirrors `value`. */
  let draft = $state<string | null>(null);

  function clamp(n: number): number {
    return Math.min(Math.max(n, min), max);
  }

  function commit(): void {
    if (draft === null) return;

    const text = draft.trim();
    const n = Number(text);
    draft = null;
    // Empty or non-numeric text reverts to the current value.
    if (text === "" || Number.isNaN(n)) return;

    const next = clamp(n);
    if (next !== value) {
      value = next;
      onchange?.(next);
    }
  }

  function handleInputKeydown(event: KeyboardEvent): void {
    if (event.key === "Enter") commit();
    if (event.key === "Escape") draft = null;
  }
</script>

<div class={["app-slider-field", className]}>
  {#if badge}
    <span class="app-slider-field__badge">{badge}</span>
  {/if}

  <Field {label} {hideLabel} {description} {error} {invalid} {required} {id}>
    {#snippet control(field)}
      <div
        class="app-slider-field__row"
        data-input={showInput || undefined}
        data-disabled={sliderProps.disabled || undefined}
      >
        <div class="app-slider-field__slider">
          <Slider
            {...sliderProps}
            {label}
            {color}
            {variant}
            showLabel={false}
            showValues={!showInput}
            showEndCaps={false}
            {min}
            {max}
            {step}
            {value}
            oninput={(v) => {
              value = Array.isArray(v) ? v[0] : v;
              draft = null;
            }}
            onchange={(v) => onchange?.(Array.isArray(v) ? v[0] : v)}
          />
        </div>

        {#if showInput}
          <div class="app-slider-field__number">
            <input
              id={field.id}
              class="app-slider-field__input"
              type="number"
              inputmode="decimal"
              {min}
              {max}
              {step}
              value={draft ?? value}
              disabled={sliderProps.disabled}
              aria-describedby={field["aria-describedby"]}
              aria-invalid={field["aria-invalid"]}
              aria-required={field["aria-required"]}
              oninput={(event) => (draft = event.currentTarget.value)}
              onkeydown={handleInputKeydown}
              onblur={commit}
            />
            {#if unit}
              <span class="app-slider-field__unit" aria-hidden="true">{unit}</span>
            {/if}
          </div>
        {/if}

        <!-- The range inputs already announce min and max, so these are for sighted users only. -->
        {#if showEndCaps}
          <div class="app-slider-field__caps" aria-hidden="true">
            <span>{min}</span>
            <span>{max}</span>
          </div>
        {/if}
      </div>
    {/snippet}
  </Field>
</div>

<style>
  /* ── Variables ── */
  :root {
    /* Layout */
    --app-slider-field-gap: 1rem;
    --app-slider-field-caps-gap: .125rem;

    /* Number box */
    --app-slider-field-input-width: 5rem;
    --app-slider-field-input-height: 2.25rem;
    --app-slider-field-input-padding: .75rem;
    --app-slider-field-input-font-size: 1rem;
    --app-slider-field-input-font-weight: 700;
    --app-slider-field-input-color: #212121;
    --app-slider-field-input-bg-color: #fff;
    --app-slider-field-input-border-color: #c8ccd4;
    --app-slider-field-input-border-radius: .5rem;
    --app-slider-field-input-outline-color: var(--wcag-ui-focus-color, #007acc);
    --app-slider-field-invalid-color: var(--wcag-ui-error-color, #cb2a2f);

    /* Unit and min/max labels */
    --app-slider-field-unit-color: #5d5d5d;
    --app-slider-field-unit-font-size: .875rem;
    --app-slider-field-caps-color: #5d5d5d;
    --app-slider-field-caps-font-size: .875rem;

    /* Badge */
    --app-slider-field-badge-bg-color: #e4eaf7;
    --app-slider-field-badge-color: #2a508f;
    --app-slider-field-badge-font-size: .8125rem;

    /* Thumb lift, so the hollow thumb stands off the rail */
    --app-slider-field-thumb-shadow: 0 1px 4px rgb(0 0 0 / .2);
  }

  /* ── Base ── */
  .app-slider-field {
    position: relative;
  }

  .app-slider-field__badge {
    position: absolute;
    inset-block-start: 0;
    inset-inline-end: 0;
    padding: .125rem .75rem;
    border-radius: 999px;
    background-color: var(--app-slider-field-badge-bg-color);
    color: var(--app-slider-field-badge-color);
    font-size: var(--app-slider-field-badge-font-size);
    font-weight: 700;
    line-height: 1.5;
  }

  /* ── Layout ── */
  /* Row 1: slider and number box. Row 2: min and max under the slider's ends. */
  .app-slider-field__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    column-gap: var(--app-slider-field-gap);
    row-gap: var(--app-slider-field-caps-gap);
  }

  .app-slider-field__row[data-input] {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .app-slider-field__slider {
    grid-column: 1;
    grid-row: 1;
    min-width: 0;
  }

  .app-slider-field__slider :global(.wcag-ui-slider) {
    --slider-thumb-shadow: var(--app-slider-field-thumb-shadow);
  }

  .app-slider-field__number {
    grid-column: 2;
    grid-row: 1;
  }

  .app-slider-field__caps {
    grid-column: 1;
    grid-row: 2;
    display: flex;
    justify-content: space-between;
    color: var(--app-slider-field-caps-color);
    font-size: var(--app-slider-field-caps-font-size);
    font-variant-numeric: tabular-nums;
  }

  /* ── Number box ── */
  /* The frame holds both the input and the unit, so focus and error styles go on the frame. */
  .app-slider-field__number {
    display: flex;
    align-items: center;
    gap: .25rem;
    box-sizing: border-box;
    width: var(--app-slider-field-input-width);
    height: var(--app-slider-field-input-height);
    padding-inline: var(--app-slider-field-input-padding);
    border: 1.5px solid var(--app-slider-field-input-border-color);
    border-radius: var(--app-slider-field-input-border-radius);
    background-color: var(--app-slider-field-input-bg-color);
  }

  .app-slider-field__input {
    flex: 1 1 auto;
    min-width: 0;
    padding: 0;
    border: 0;
    outline: none;
    background: transparent;
    font: inherit;
    font-size: var(--app-slider-field-input-font-size);
    font-weight: var(--app-slider-field-input-font-weight);
    color: var(--app-slider-field-input-color);
    text-align: start;
    /* The slider is the stepper, so the native spin buttons only crowd the box. Arrow keys still work. */
    appearance: textfield;
    -moz-appearance: textfield;
  }

  .app-slider-field__input::-webkit-outer-spin-button,
  .app-slider-field__input::-webkit-inner-spin-button {
    margin: 0;
    appearance: none;
  }

  .app-slider-field__unit {
    flex: none;
    font-size: var(--app-slider-field-unit-font-size);
    color: var(--app-slider-field-unit-color);
  }

  /* ── States ── */
  .app-slider-field__number:focus-within {
    outline: 2px solid var(--app-slider-field-input-outline-color);
    outline-offset: 1px;
  }

  .app-slider-field__number:has(.app-slider-field__input[aria-invalid="true"]) {
    border-color: var(--app-slider-field-invalid-color);
  }

  .app-slider-field__row[data-disabled] .app-slider-field__number {
    opacity: .6;
    cursor: not-allowed;
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .app-slider-field__number {
      border-color: ButtonText;
      background-color: Field;
    }

    .app-slider-field__input {
      color: FieldText;
    }

    .app-slider-field__unit,
    .app-slider-field__caps {
      color: CanvasText;
    }

    .app-slider-field__badge {
      border: 1px solid CanvasText;
      background-color: Canvas;
      color: CanvasText;
    }
  }
</style>
