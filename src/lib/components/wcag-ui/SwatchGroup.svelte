<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLFieldsetAttributes } from "svelte/elements";
  import type { ChoiceSize } from "./choice.types";
  import { setSwatchGroupContext } from "./swatch-group-context";

  export type Props = Omit<HTMLFieldsetAttributes, "children"> & {
    children?: Snippet;
    /** The group's name: the legend, and so what a screen reader announces before each swatch. */
    label: string;
    /** Keep the label for assistive tech but hide it visually. */
    hideLabel?: boolean;
    /** The `value` of the chosen swatch. */
    value?: string | number;
    /** Shared by the swatches, and what a form submits the value under. Generated when omitted. */
    name?: string;
    size?: ChoiceSize;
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
    size,
    disabled = false,
    required = false,
    description,
    error,
    invalid,
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const id = $derived(idProp ?? `wcag-ui-swatch-group-${generatedId}`);
  const descriptionId = $derived(`${id}-description`);
  const errorId = $derived(`${id}-error`);

  const isInvalid = $derived(invalid ?? !!error);
  const showError = $derived(isInvalid && !!error);
  const describedBy = $derived(
    [description ? descriptionId : null, showError ? errorId : null].filter(Boolean).join(" ") || undefined,
  );

  setSwatchGroupContext({
    get name() { return name ?? `${id}-name`; },
    get value() { return value; },
    get size() { return size; },
    get disabled() { return !!disabled; },
    get required() { return required; },
    get invalid() { return isInvalid; },
    select(next) { value = next; },
  });
</script>

<!-- A swatch group is a radio group: one choice, arrow keys move it, and the legend names it. -->
<fieldset
  {...restProps}
  {id}
  role="radiogroup"
  {disabled}
  aria-describedby={describedBy}
  aria-invalid={isInvalid || undefined}
  aria-required={required || undefined}
  class={["wcag-ui-swatch-group", className]}
  data-invalid={isInvalid || undefined}
>
  <legend class={["wcag-ui-swatch-group__label", hideLabel && "wcag-ui-swatch-group__label--hidden"]}>
    {label}
    {#if required}
      <span class="wcag-ui-swatch-group__required" aria-hidden="true">*</span>
    {/if}
  </legend>

  <div class="wcag-ui-swatch-group__items">
    {@render children?.()}
  </div>

  {#if description}
    <div id={descriptionId} class="wcag-ui-swatch-group__description">
      {#if typeof description === "string"}
        {description}
      {:else}
        {@render description()}
      {/if}
    </div>
  {/if}

  {#if showError}
    <div id={errorId} class="wcag-ui-swatch-group__error" role="alert">
      {error}
    </div>
  {/if}
</fieldset>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-swatch-group-font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
    --wcag-ui-swatch-group-color: #212121;
    --wcag-ui-swatch-group-gap: .25rem;
    --wcag-ui-swatch-group-items-gap: 1rem;
    /* Room for the selected ring, which is drawn outside the swatch */
    --wcag-ui-swatch-group-items-padding: .5rem;
    --wcag-ui-swatch-group-label-font-size: 1rem;
    --wcag-ui-swatch-group-label-font-weight: 600;
    --wcag-ui-swatch-group-required-color: var(--wcag-ui-error-text-color, #b22327);
    --wcag-ui-swatch-group-message-font-size: .75rem;
    --wcag-ui-swatch-group-description-color: #5d5d5d;
    --wcag-ui-swatch-group-error-color: var(--wcag-ui-error-text-color, #b22327);
  }

  /* ── Base ── */
  .wcag-ui-swatch-group {
    display: grid;
    gap: var(--wcag-ui-swatch-group-gap);
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
    font-family: var(--wcag-ui-swatch-group-font-family);
    color: var(--wcag-ui-swatch-group-color);
  }

  /* ── Elements ── */
  .wcag-ui-swatch-group__label {
    padding: 0;
    font-size: var(--wcag-ui-swatch-group-label-font-size);
    font-weight: var(--wcag-ui-swatch-group-label-font-weight);
    line-height: 1.4;
  }

  .wcag-ui-swatch-group__required {
    margin-inline-start: .125rem;
    color: var(--wcag-ui-swatch-group-required-color);
  }

  .wcag-ui-swatch-group__items {
    display: flex;
    flex-flow: row wrap;
    align-items: center;
    gap: var(--wcag-ui-swatch-group-items-gap);
    padding: var(--wcag-ui-swatch-group-items-padding);
  }

  .wcag-ui-swatch-group__description,
  .wcag-ui-swatch-group__error {
    font-size: var(--wcag-ui-swatch-group-message-font-size);
    line-height: 1.6;
  }

  .wcag-ui-swatch-group__description {
    color: var(--wcag-ui-swatch-group-description-color);
  }

  .wcag-ui-swatch-group__error {
    color: var(--wcag-ui-swatch-group-error-color);
  }

  /* ── Accessibility ── */
  /* Visually hidden, still announced */
  .wcag-ui-swatch-group__label--hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    .wcag-ui-swatch-group__label,
    .wcag-ui-swatch-group__description,
    .wcag-ui-swatch-group__error {
      color: CanvasText;
    }
  }
</style>
