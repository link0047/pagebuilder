<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLTextareaAttributes } from "svelte/elements";
  import Field from "./Field.svelte";

  type Resize = "none" | "vertical" | "horizontal" | "both";
  type Variant = "flat" | "outlined" | "filled";
  type LabelPosition = "above" | "left" | "inside";

  export type Props = Omit<HTMLTextareaAttributes, "value" | "children" | "required"> & {
    label: string;
    hideLabel?: boolean;
    labelPosition?: LabelPosition;
    variant?: Variant;
    resize?: Resize;
    required?: boolean;
    description?: string | Snippet;
    /** Error message. Shown (and the textarea marked invalid) when set. */
    error?: string;
    /** Mark invalid without a message. Defaults to `!!error`. */
    invalid?: boolean;
    value?: string;
    ref?: HTMLTextAreaElement | null;
  };

  let {
    label,
    hideLabel = false,
    labelPosition = "above",
    variant = "outlined",
    resize = "none",
    required = false,
    description,
    error,
    invalid,
    id,
    value = $bindable(),
    ref = $bindable(null),
    class: className,
    ...restProps
  }: Props = $props();

  // A hidden label has nothing to sit inside, so it falls back to stacked.
  const effectivePosition = $derived(hideLabel ? "above" : labelPosition);
</script>

<Field
  {label}
  {hideLabel}
  renderLabel={effectivePosition !== "inside"}
  labelPosition={effectivePosition === "left" ? "left" : "above"}
  labelAlign="start"
  {description}
  {error}
  {invalid}
  {required}
  id={id ?? undefined}
  class={className}
>
  {#snippet control(field)}
    <div
      class={["wcag-ui-textarea", variant !== "outlined" && `wcag-ui-textarea--${variant}`]}
      data-label-position={effectivePosition}
    >
      {#if effectivePosition === "inside"}
        <label id="{field.id}-label" for={field.id} class="wcag-ui-textarea__inside-label">
          {label}
          {#if required}
            <span aria-hidden="true">*</span>
          {/if}
        </label>
      {/if}

      <textarea
        {...restProps}
        bind:this={ref}
        bind:value
        class="wcag-ui-textarea__native-control"
        id={field.id}
        data-resize={resize}
        aria-describedby={field["aria-describedby"]}
        aria-invalid={field["aria-invalid"]}
        aria-required={field["aria-required"]}
      ></textarea>
    </div>
  {/snippet}
</Field>

<style>
  /* ── Variables ── */
  :root {
    /* Layout */
    --wcag-ui-textarea-width: calc(100% - var(--wcag-ui-textarea-margin) * 2 - var(--wcag-ui-textarea-padding-inline) * 2);
    --wcag-ui-textarea-margin: .5rem;
    --wcag-ui-textarea-padding-inline: .25rem;
    --wcag-ui-textarea-padding-block: .25rem;
    --wcag-ui-textarea-border-radius: .25rem;

    /* Label that sits statically in the top-left corner inside the field */
    --wcag-ui-textarea-label-color: #212121;
    --wcag-ui-textarea-inside-label-font-size: .75rem;
    --wcag-ui-textarea-inside-label-gap: .125rem;
    /* Keeps the label clear of a scrollbar */
    --wcag-ui-textarea-inside-label-end-space: 1.25rem;

    /* Colors */
    --wcag-ui-textarea-text-color: #212121;
    --wcag-ui-textarea-bg-color: #fff;
    --wcag-ui-textarea-outline-color: #989898;
    --wcag-ui-textarea-outline-color-hover: #000;
    --wcag-ui-textarea-outline-color-focus: var(--wcag-ui-focus-color, #007acc);

    /* Border/Outline */
    --wcag-ui-textarea-outline-width: 2px;
    --wcag-ui-textarea-outline-offset: .25rem;
    --wcag-ui-textarea-outline-style: solid;

    /* Animation */
    --wcag-ui-textarea-transition-duration: .15s;
    --wcag-ui-textarea-transition-timing: cubic-bezier(0.4, 0, 0.2, 1);
  }

  /* ── Base ── */
  .wcag-ui-textarea {
    position: relative;
  }

  .wcag-ui-textarea__native-control {
    box-sizing: border-box;
    width: var(--wcag-ui-textarea-width);
    border: none;
    outline: var(--wcag-ui-textarea-outline-width) var(--wcag-ui-textarea-outline-style) var(--wcag-ui-textarea-outline-color);
    outline-offset: var(--wcag-ui-textarea-outline-offset);
    border-radius: var(--wcag-ui-textarea-border-radius);
    padding-inline: var(--wcag-ui-textarea-padding-inline);
    padding-block: var(--wcag-ui-textarea-padding-block);
    margin: var(--wcag-ui-textarea-margin);
    resize: none;
    color: var(--wcag-ui-textarea-text-color);
    background-color: var(--wcag-ui-textarea-bg-color);
    font-family: inherit;
    transition: outline-color var(--wcag-ui-textarea-transition-duration) var(--wcag-ui-textarea-transition-timing);
  }

  /* ── Elements ── */
  /* A strip over the top of the textarea, so text scrolling up never shows through behind the label */
  .wcag-ui-textarea__inside-label {
    position: absolute;
    z-index: 1;
    box-sizing: border-box;
    top: var(--wcag-ui-textarea-margin);
    left: var(--wcag-ui-textarea-margin);
    width: calc(var(--wcag-ui-textarea-width) - var(--wcag-ui-textarea-inside-label-end-space));
    padding-block-start: var(--wcag-ui-textarea-padding-block);
    padding-inline: var(--wcag-ui-textarea-padding-inline);
    overflow: hidden;
    border-radius: var(--wcag-ui-textarea-border-radius) var(--wcag-ui-textarea-border-radius) 0 0;
    background-color: var(--wcag-ui-textarea-bg-color);
    color: var(--wcag-ui-textarea-label-color);
    font-size: var(--wcag-ui-textarea-inside-label-font-size);
    line-height: 1;
    text-overflow: ellipsis;
    white-space: nowrap;
    pointer-events: none;
  }

  /* ── Variants ── */
  .wcag-ui-textarea--flat {
    --wcag-ui-textarea-bg-color: #f5f5f5;
    --wcag-ui-textarea-outline-color: #f5f5f5;
  }

  .wcag-ui-textarea--filled {
    --wcag-ui-textarea-bg-color: #f5f5f5;
    --wcag-ui-textarea-outline-color: #dcdcdc;
  }

  .wcag-ui-textarea__native-control[data-resize="vertical"] {
    resize: vertical;
  }

  .wcag-ui-textarea__native-control[data-resize="horizontal"] {
    resize: horizontal;
  }

  .wcag-ui-textarea__native-control[data-resize="both"] {
    resize: both;
  }

  /* ── Layouts ── */
  .wcag-ui-textarea[data-label-position="inside"] .wcag-ui-textarea__native-control {
    padding-block-start: calc(var(--wcag-ui-textarea-padding-block) + var(--wcag-ui-textarea-inside-label-font-size) + var(--wcag-ui-textarea-inside-label-gap));
  }

  /* ── States ── */
  .wcag-ui-textarea__native-control:hover {
    outline-color: var(--wcag-ui-textarea-outline-color-hover);
  }

  .wcag-ui-textarea__native-control:focus-visible {
    outline-color: var(--wcag-ui-textarea-outline-color-focus);
  }

  /* Invalid comes last so it wins over hover and focus */
  .wcag-ui-textarea__native-control[aria-invalid="true"] {
    outline-color: var(--wcag-ui-textarea-error-color, var(--wcag-ui-field-error-color, var(--wcag-ui-error-text-color, #b22327)));
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-textarea__native-control {
      transition: none;
    }
  }
</style>
