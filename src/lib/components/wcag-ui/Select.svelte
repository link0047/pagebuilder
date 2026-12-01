<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLSelectAttributes } from "svelte/elements";
  import Field from "./Field.svelte";

  type Variant = "flat" | "outlined" | "filled";
  type LabelPosition = "above" | "left" | "inside";
  type Size = "xs" | "sm" | "md" | "lg" | "xl";
  /** The corner radius, the same values as Textfield. "default" is the original .25rem. */
  type Shape = "default" | "square" | "rounded" | "curved" | "pill";
  /** The built-in icon: the up and down arrows, or a single chevron. */
  type Indicator = "updown" | "chevron";

  export type Props = Omit<HTMLSelectAttributes, "size" | "value" | "children" | "multiple" | "required"> & {
    children?: Snippet;
    label: string;
    hideLabel?: boolean;
    labelPosition?: LabelPosition;
    variant?: Variant;
    size?: Size;
    shape?: Shape;
    /** Which built-in icon to show. Ignored when `icon` is passed. Defaults to the up and down arrows. */
    indicator?: Indicator;
    required?: boolean;
    description?: string | Snippet;
    /** Error message. Shown (and the select marked invalid) when set. */
    error?: string;
    /** Mark invalid without a message. Defaults to `!!error`. */
    invalid?: boolean;
    value?: string | number;
    ref?: HTMLSelectElement | null;
    /** Replaces the built-in icon. Decorative: it is hidden from assistive tech and ignores clicks. */
    icon?: Snippet;
  };

  let {
    children,
    icon,
    label,
    hideLabel = false,
    labelPosition = "above",
    variant = "outlined",
    size = "md",
    shape = "default",
    indicator = "updown",
    required = false,
    description,
    error,
    invalid,
    id,
    "aria-describedby": describedby,
    value = $bindable(),
    ref = $bindable(null),
    class: className,
    ...restProps
  }: Props = $props();

  // The field's own description and error ids, plus any the caller points at, such as a row's description.
  const joinIds = (own: string | undefined) => [own, describedby].filter(Boolean).join(" ") || undefined;

  // A hidden label has nothing to sit inside, so it falls back to stacked.
  const effectivePosition = $derived(hideLabel ? "above" : labelPosition);
</script>

<!-- The two built-in icons. They use currentColor, so --wcag-ui-select-icon-color colours them. -->
{#snippet updown()}
  <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 18.17L8.83 15l-1.41 1.41L12 21l4.59-4.59L15.17 15M12 5.83L15.17 9l1.41-1.41L12 3 7.41 7.59 8.83 9 12 5.83z" />
  </svg>
{/snippet}

{#snippet chevron()}
  <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" fill="currentColor" viewBox="0 0 24 24">
    <path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
  </svg>
{/snippet}

<Field
  {label}
  {hideLabel}
  renderLabel={effectivePosition !== "inside"}
  labelPosition={effectivePosition === "left" ? "left" : "above"}
  {description}
  {error}
  {invalid}
  {required}
  id={id ?? undefined}
  class={className}
>
  {#snippet control(field)}
    <div
      class={[
        "wcag-ui-select",
        variant !== "outlined" && `wcag-ui-select--${variant}`,
        size !== "md" && `wcag-ui-select--size-${size}`,
        shape !== "default" && `wcag-ui-select--shape-${shape}`,
      ]}
      data-label-position={effectivePosition}
    >
      {#if effectivePosition === "inside"}
        <label id="{field.id}-label" for={field.id} class="wcag-ui-select__inside-label">
          {label}
          {#if required}
            <span aria-hidden="true">*</span>
          {/if}
        </label>
      {/if}

      <select
        {...restProps}
        bind:this={ref}
        bind:value
        class="wcag-ui-select__native-control"
        id={field.id}
        aria-describedby={joinIds(field["aria-describedby"])}
        aria-invalid={field["aria-invalid"]}
        aria-required={field["aria-required"]}
      >
        {@render children?.()}
      </select>

      <span class="wcag-ui-select__icon" aria-hidden="true">
        {#if icon}
          {@render icon()}
        {:else if indicator === "chevron"}
          {@render chevron()}
        {:else}
          {@render updown()}
        {/if}
      </span>
    </div>
  {/snippet}
</Field>

<style>
  /* ── Variables ── */
  :root {
    /* Typography */
    --wcag-ui-select-font-size: 1rem;
    --wcag-ui-select-font-weight: 400;
    --wcag-ui-select-letter-spacing: 0.04em;

    /* Colors */
    --wcag-ui-select-text-color: #212121;
    --wcag-ui-select-bg-color: #fff;
    --wcag-ui-select-border-color: #989898;
    --wcag-ui-select-border-color-hover: #000;
    --wcag-ui-select-border-color-focus: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-select-border-color-error: var(--wcag-ui-field-error-color, var(--wcag-ui-error-text-color, #b22327));
    --wcag-ui-select-border-color-disabled: var(--wcag-ui-select-border-color);
    --wcag-ui-select-icon-color: #212121;

    /* Layout */
    --wcag-ui-select-border-width: 1px;
    --wcag-ui-select-border-radius: 0.25rem;
    --wcag-ui-select-height: 2.5rem;
    --wcag-ui-select-min-width: 5.5rem;
    --wcag-ui-select-padding: 0.5rem;
    --wcag-ui-select-outline-width: 2px;
    --wcag-ui-select-outline-offset: -2px;

    /* Transitions */
    --wcag-ui-select-transition-duration: 0.15s;
    --wcag-ui-select-transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);

    /* Label that sits statically in the top-left corner inside the field */
    --wcag-ui-select-label-color: #212121;
    --wcag-ui-select-inside-label-font-size: .75rem;
    --wcag-ui-select-inside-label-offset: .3125rem;
    --wcag-ui-select-inside-label-gap: .125rem;

    /* Icon */
    --wcag-ui-select-icon-size: 1.25rem;
  }

  /* ── Base ── */
  .wcag-ui-select {
    position: relative;
  }

  .wcag-ui-select__native-control {
    box-sizing: border-box;
    appearance: none;
    color: var(--wcag-ui-select-text-color);
    font-family: inherit;
    font-size: var(--wcag-ui-select-font-size);
    font-weight: var(--wcag-ui-select-font-weight);
    letter-spacing: var(--wcag-ui-select-letter-spacing);
    outline: var(--wcag-ui-select-outline-width) solid transparent;
    outline-offset: var(--wcag-ui-select-outline-offset);
    border: var(--wcag-ui-select-border-width) solid var(--wcag-ui-select-border-color);
    border-radius: var(--wcag-ui-select-border-radius);
    background-color: var(--wcag-ui-select-bg-color);
    height: var(--wcag-ui-select-height);
    width: 100%;
    min-width: var(--wcag-ui-select-min-width);
    /* Leave room for the chevron on the end side */
    padding: var(--wcag-ui-select-padding);
    padding-inline-end: calc(var(--wcag-ui-select-padding) + var(--wcag-ui-select-icon-size));
    cursor: pointer;
    transition: outline-color var(--wcag-ui-select-transition-duration) var(--wcag-ui-select-transition-timing-function);
  }

  /* ── Elements ── */
  .wcag-ui-select__icon {
    position: absolute;
    inset-block: 0;
    inset-inline-end: .25rem;
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--wcag-ui-select-icon-size);
    color: var(--wcag-ui-select-icon-color);
    pointer-events: none;
  }

  .wcag-ui-select__inside-label {
    position: absolute;
    top: var(--wcag-ui-select-inside-label-offset);
    left: calc(var(--wcag-ui-select-border-width) + var(--wcag-ui-select-padding));
    max-width: calc(100% - (var(--wcag-ui-select-border-width) + var(--wcag-ui-select-padding)) * 2 - var(--wcag-ui-select-icon-size));
    overflow: hidden;
    color: var(--wcag-ui-select-label-color);
    font-size: var(--wcag-ui-select-inside-label-font-size);
    line-height: 1;
    text-overflow: ellipsis;
    white-space: nowrap;
    pointer-events: none;
  }

  /* ── Variants ── */
  .wcag-ui-select--flat {
    --wcag-ui-select-bg-color: #f5f5f5;
    --wcag-ui-select-border-color: #f5f5f5;
  }

  .wcag-ui-select--filled {
    --wcag-ui-select-bg-color: #f5f5f5;
    --wcag-ui-select-border-color: #dcdcdc;
  }

  /* ── Shapes ── */
  .wcag-ui-select--shape-square {
    --wcag-ui-select-border-radius: 0;
  }

  .wcag-ui-select--shape-rounded {
    --wcag-ui-select-border-radius: .5rem;
  }

  .wcag-ui-select--shape-curved {
    --wcag-ui-select-border-radius: .75rem;
  }

  .wcag-ui-select--shape-pill {
    --wcag-ui-select-border-radius: 9999px;
  }

  /* ── Sizes ── */
  .wcag-ui-select--size-xs {
    --wcag-ui-select-height: 2rem;
    --wcag-ui-select-font-size: 0.75rem;
    --wcag-ui-select-padding: 0.375rem;
  }

  .wcag-ui-select--size-sm {
    --wcag-ui-select-height: 2.25rem;
    --wcag-ui-select-font-size: 0.875rem;
    --wcag-ui-select-padding: 0.4375rem;
  }

  .wcag-ui-select--size-lg {
    --wcag-ui-select-inside-label-font-size: .8125rem;
    --wcag-ui-select-height: 2.75rem;
    --wcag-ui-select-font-size: 1.125rem;
    --wcag-ui-select-padding: 0.625rem;
  }

  .wcag-ui-select--size-xl {
    --wcag-ui-select-inside-label-font-size: .875rem;
    --wcag-ui-select-height: 3rem;
    --wcag-ui-select-font-size: 1.25rem;
    --wcag-ui-select-padding: 0.75rem;
  }

  /* ── Layouts ── */
  /* Make room above the value for the inside label; the smallest sizes grow to fit it */
  .wcag-ui-select[data-label-position="inside"] .wcag-ui-select__native-control {
    height: max(var(--wcag-ui-select-height), 2.25rem);
    padding-block-start: calc(var(--wcag-ui-select-inside-label-offset) + var(--wcag-ui-select-inside-label-font-size) + var(--wcag-ui-select-inside-label-gap));
    padding-block-end: 0;
  }

  /* ── States ── */
  .wcag-ui-select__native-control:not(:disabled):hover {
    outline-color: var(--wcag-ui-select-border-color-hover);
  }

  .wcag-ui-select__native-control:not(:disabled):focus-visible {
    outline-color: var(--wcag-ui-select-border-color-focus);
  }

  .wcag-ui-select__native-control[aria-invalid="true"] {
    border-color: var(--wcag-ui-select-border-color-error);
  }

  .wcag-ui-select__native-control:disabled {
    border-color: var(--wcag-ui-select-border-color-disabled);
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-select__native-control {
      transition: none;
    }
  }
</style>
