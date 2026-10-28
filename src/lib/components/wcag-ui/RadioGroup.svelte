<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLFieldsetAttributes } from "svelte/elements";
  import type { ChoiceColor, ChoiceLabelPosition, ChoiceSize } from "./choice.types";
  import { setRadioGroupContext } from "./radio-group-context";

  type Orientation = "vertical" | "horizontal";

  export type Props = Omit<HTMLFieldsetAttributes, "children"> & {
    children?: Snippet;
    /** The group's name: the legend, and so what a screen reader announces before each radio. */
    label: string;
    /** Keep the label for assistive tech but hide it visually. */
    hideLabel?: boolean;
    /** The `value` of the chosen radio. */
    value?: string | number;
    /** Shared by the radios, and what a form submits the value under. Generated when omitted. */
    name?: string;
    orientation?: Orientation;
    size?: ChoiceSize;
    color?: ChoiceColor;
    labelPosition?: ChoiceLabelPosition;
    required?: boolean;
    description?: string | Snippet;
    /** Error message. Shown (and the group marked invalid) when set. */
    error?: string;
    /** Mark invalid without a message. Defaults to `!!error`. */
    invalid?: boolean;
  };

  const generatedId = $props.id();

  let {
    children,
    label,
    hideLabel = false,
    value = $bindable(),
    name,
    orientation = "vertical",
    size,
    color,
    labelPosition,
    disabled = false,
    required = false,
    description,
    error,
    invalid,
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const id = $derived(idProp ?? `wcag-ui-radio-group-${generatedId}`);
  const descriptionId = $derived(`${id}-description`);
  const errorId = $derived(`${id}-error`);

  const isInvalid = $derived(invalid ?? !!error);
  const showError = $derived(isInvalid && !!error);
  const describedBy = $derived(
    [description ? descriptionId : null, showError ? errorId : null].filter(Boolean).join(" ") || undefined,
  );

  setRadioGroupContext({
    get name() { return name ?? `${id}-name`; },
    get value() { return value; },
    get size() { return size; },
    get color() { return color; },
    get labelPosition() { return labelPosition; },
    get disabled() { return !!disabled; },
    get required() { return required; },
    get invalid() { return isInvalid; },
    select(next) { value = next; },
  });
</script>

<fieldset
  {...restProps}
  {id}
  role="radiogroup"
  {disabled}
  aria-describedby={describedBy}
  aria-invalid={isInvalid || undefined}
  aria-required={required || undefined}
  class={["wcag-ui-radio-group", className]}
  data-invalid={isInvalid || undefined}
>
  <legend class={["wcag-ui-radio-group__label", hideLabel && "wcag-ui-radio-group__label--hidden"]}>
    {label}
    {#if required}
      <span class="wcag-ui-radio-group__required" aria-hidden="true">*</span>
    {/if}
  </legend>

  <div class={["wcag-ui-radio-group__items", `wcag-ui-radio-group__items--${orientation}`]}>
    {@render children?.()}
  </div>

  {#if description}
    <div id={descriptionId} class="wcag-ui-radio-group__description">
      {#if typeof description === "string"}
        {description}
      {:else}
        {@render description()}
      {/if}
    </div>
  {/if}

  {#if showError}
    <div id={errorId} class="wcag-ui-radio-group__error" role="alert">
      {error}
    </div>
  {/if}
</fieldset>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-radio-group-font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
    --wcag-ui-radio-group-color: #212121;
    --wcag-ui-radio-group-gap: .25rem;
    --wcag-ui-radio-group-items-gap: .5rem;
    --wcag-ui-radio-group-items-gap-horizontal: 1.25rem;
    --wcag-ui-radio-group-label-font-size: .875rem;
    --wcag-ui-radio-group-required-color: var(--wcag-ui-error-text-color, #b22327);
    --wcag-ui-radio-group-message-font-size: .75rem;
    --wcag-ui-radio-group-description-color: #5d5d5d;
    --wcag-ui-radio-group-error-color: var(--wcag-ui-error-text-color, #b22327);
  }

  /* ── Base ── */
  .wcag-ui-radio-group {
    display: grid;
    gap: var(--wcag-ui-radio-group-gap);
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
    font-family: var(--wcag-ui-radio-group-font-family);
    color: var(--wcag-ui-radio-group-color);
  }

  /* ── Elements ── */
  .wcag-ui-radio-group__label {
    padding: 0;
    margin-block-end: var(--wcag-ui-radio-group-gap);
    font-size: var(--wcag-ui-radio-group-label-font-size);
    line-height: 1.4;
  }

  .wcag-ui-radio-group__required {
    margin-inline-start: .125rem;
    color: var(--wcag-ui-radio-group-required-color);
  }

  .wcag-ui-radio-group__items {
    display: flex;
    flex-flow: column nowrap;
    align-items: flex-start;
    gap: var(--wcag-ui-radio-group-items-gap);
  }

  .wcag-ui-radio-group__description,
  .wcag-ui-radio-group__error {
    font-size: var(--wcag-ui-radio-group-message-font-size);
    line-height: 1.6;
  }

  .wcag-ui-radio-group__description {
    color: var(--wcag-ui-radio-group-description-color);
  }

  .wcag-ui-radio-group__error {
    color: var(--wcag-ui-radio-group-error-color);
  }

  /* ── Layouts ── */
  .wcag-ui-radio-group__items--horizontal {
    flex-flow: row wrap;
    align-items: center;
    column-gap: var(--wcag-ui-radio-group-items-gap-horizontal);
  }

  /* ── Accessibility ── */
  /* Visually hidden, still announced */
  .wcag-ui-radio-group__label--hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    .wcag-ui-radio-group__label,
    .wcag-ui-radio-group__description,
    .wcag-ui-radio-group__error {
      color: CanvasText;
    }
  }
</style>
