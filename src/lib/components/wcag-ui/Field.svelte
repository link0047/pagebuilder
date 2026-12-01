<script module lang="ts">
  /** What Field hands to the control snippet; spread these onto the native element. */
  export type FieldControlProps = {
    id: string;
    "aria-describedby": string | undefined;
    "aria-invalid": true | undefined;
    "aria-required": true | undefined;
  };
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  type LabelPosition = "above" | "left";
  type LabelAlign = "center" | "start";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** Visible label text (also the accessible name unless the control renders its own label). */
    label: string;
    /** Keep the label for assistive tech but hide it visually. */
    hideLabel?: boolean;
    /** Set to false when the control draws its own <label> (e.g. a notched outline). */
    renderLabel?: boolean;
    labelPosition?: LabelPosition;
    /** Vertical alignment of a left label. Use "start" for tall controls such as a textarea. */
    labelAlign?: LabelAlign;
    description?: string | Snippet;
    /** Error message. Shown (and the control marked invalid) when set. */
    error?: string;
    /** Mark the control invalid without a message. Defaults to `!!error`. */
    invalid?: boolean;
    required?: boolean;
    /** Id for the control. Generated when omitted. */
    id?: string;
    /**
     * Anything to show on the label row before the label: an icon, a chip, a button.
     * Field only places it. It is not part of the label, so give interactive content
     * its own accessible name and mark decorative content `aria-hidden`.
     */
    labelLeading?: Snippet;
    /**
     * Anything to show on the label row after the label, aligned to the end: a chip,
     * text, a button. Same rules as `labelLeading`.
     */
    labelTrailing?: Snippet;
    control: Snippet<[FieldControlProps]>;
  };

  const generatedId = $props.id();

  let {
    label,
    hideLabel = false,
    renderLabel = true,
    labelPosition = "above",
    labelAlign = "center",
    description,
    error,
    invalid,
    required = false,
    id = generatedId,
    labelLeading,
    labelTrailing,
    control,
    class: className,
    ...restProps
  }: Props = $props();

  const labelId = $derived(`${id}-label`);
  const descriptionId = $derived(`${id}-description`);
  const errorId = $derived(`${id}-error`);

  const isInvalid = $derived(invalid ?? !!error);
  const showError = $derived(isInvalid && !!error);

  // A hidden or self-drawn label has nothing to sit beside, so fall back to stacked.
  const effectivePosition = $derived(hideLabel || !renderLabel ? "above" : labelPosition);

  const describedBy = $derived(
    [description ? descriptionId : null, showError ? errorId : null].filter(Boolean).join(" ") || undefined,
  );
</script>

{#snippet labelElement()}
  <label
    id={labelId}
    for={id}
    class={["wcag-ui-field__label", hideLabel && "wcag-ui-field__label--hidden"]}
  >
    {label}
    {#if required}
      <span class="wcag-ui-field__required" aria-hidden="true">*</span>
    {/if}
  </label>
{/snippet}

<div
  {...restProps}
  class={["wcag-ui-field", className]}
  data-label-position={effectivePosition}
  data-label-align={effectivePosition === "left" ? labelAlign : undefined}
  data-invalid={isInvalid || undefined}
>
  <!-- Without leading or trailing content the label stays a direct grid child, exactly as before. -->
  {#if labelLeading || labelTrailing}
    <div class="wcag-ui-field__header">
      {#if labelLeading}
        <div class="wcag-ui-field__leading">{@render labelLeading()}</div>
      {/if}
      {#if renderLabel}
        {@render labelElement()}
      {/if}
      {#if labelTrailing}
        <div class="wcag-ui-field__trailing">{@render labelTrailing()}</div>
      {/if}
    </div>
  {:else if renderLabel}
    {@render labelElement()}
  {/if}

  <div class="wcag-ui-field__control">
    {@render control({
      id,
      "aria-describedby": describedBy,
      "aria-invalid": isInvalid ? true : undefined,
      "aria-required": required ? true : undefined,
    })}
  </div>

  {#if description}
    <div id={descriptionId} class="wcag-ui-field__description">
      {#if typeof description === "string"}
        {description}
      {:else}
        {@render description()}
      {/if}
    </div>
  {/if}

  {#if showError}
    <div id={errorId} class="wcag-ui-field__error" role="alert">
      {error}
    </div>
  {/if}
</div>

<style>
  /*
    Optional variables, read with a fallback below rather than declared here so they
    can also be set from an ancestor (e.g. a section that restyles every field in it):
      --wcag-ui-field-label-font-weight   label weight; labels inherit when unset
      --wcag-ui-field-header-min-height   label row height when leading or trailing content is
                                          present; set it to that content's height so the row
                                          doesn't jump
  */

  /* ── Variables ── */
  .wcag-ui-field {
    --wcag-ui-field-font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
    --wcag-ui-field-color: #212121;
    --wcag-ui-field-gap: .25rem;
    --wcag-ui-field-column-gap: 1rem;
    --wcag-ui-field-header-gap: .5rem;

    --wcag-ui-field-label-color: #212121;
    --wcag-ui-field-label-font-size: .875rem;
    --wcag-ui-field-label-line-height: 1.4;
    --wcag-ui-field-label-start-offset: .75rem;
    --wcag-ui-field-required-color: var(--wcag-ui-error-text-color, #b22327);

    --wcag-ui-field-message-font-size: .75rem;
    --wcag-ui-field-message-line-height: 1.6;
    --wcag-ui-field-description-color: #5d5d5d;
    --wcag-ui-field-error-color: var(--wcag-ui-error-text-color, #b22327);
  }

  /* ── Base ── */
  .wcag-ui-field {
    position: relative;
    display: grid;
    gap: var(--wcag-ui-field-gap);
    font-family: var(--wcag-ui-field-font-family);
    color: var(--wcag-ui-field-color);
  }

  /* ── Elements ── */
  .wcag-ui-field__label {
    width: fit-content;
    font-size: var(--wcag-ui-field-label-font-size);
    font-weight: var(--wcag-ui-field-label-font-weight, inherit);
    line-height: var(--wcag-ui-field-label-line-height);
    color: var(--wcag-ui-field-label-color);
  }

  .wcag-ui-field__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--wcag-ui-field-header-gap);
    min-width: 0;
    min-height: var(--wcag-ui-field-header-min-height, 0);
  }

  .wcag-ui-field__header > .wcag-ui-field__label {
    min-width: 0;
  }

  .wcag-ui-field__leading,
  .wcag-ui-field__trailing {
    flex: none;
    display: flex;
    align-items: center;
  }

  /* margin-inline-start keeps the trailing content at the end even when the label is visually hidden */
  .wcag-ui-field__trailing {
    margin-inline-start: auto;
  }

  .wcag-ui-field__required {
    margin-inline-start: .125rem;
    color: var(--wcag-ui-field-required-color);
  }

  .wcag-ui-field__control {
    min-width: 0;
  }

  .wcag-ui-field__description,
  .wcag-ui-field__error {
    font-size: var(--wcag-ui-field-message-font-size);
    line-height: var(--wcag-ui-field-message-line-height);
  }

  .wcag-ui-field__description {
    color: var(--wcag-ui-field-description-color);
  }

  .wcag-ui-field__error {
    color: var(--wcag-ui-field-error-color);
  }

  /* ── Layouts ── */
  /* Label beside the control; description and error line up under the control. */
  .wcag-ui-field[data-label-position="left"] {
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: var(--wcag-ui-field-column-gap);
    align-items: center;
  }

  .wcag-ui-field[data-label-align="start"] {
    align-items: start;
  }

  /* Lines the label up with the first line of text in a textarea */
  .wcag-ui-field[data-label-align="start"] > :is(.wcag-ui-field__label, .wcag-ui-field__header) {
    padding-block-start: var(--wcag-ui-field-label-start-offset);
  }

  .wcag-ui-field[data-label-position="left"] > :is(.wcag-ui-field__label, .wcag-ui-field__header) {
    grid-column: 1;
    grid-row: 1;
  }

  .wcag-ui-field[data-label-position="left"] > .wcag-ui-field__control {
    grid-column: 2;
    grid-row: 1;
  }

  .wcag-ui-field[data-label-position="left"] > :is(.wcag-ui-field__description, .wcag-ui-field__error) {
    grid-column: 2;
  }

  /* ── Accessibility ── */
  /* Visually hidden, still announced */
  .wcag-ui-field__label--hidden {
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
    .wcag-ui-field__label,
    .wcag-ui-field__description,
    .wcag-ui-field__error {
      color: CanvasText;
    }
  }
</style>
