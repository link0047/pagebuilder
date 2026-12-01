<script module lang="ts">
  /** What InlineField hands to the control snippet; spread these onto the native element. */
  export type InlineFieldControlProps = {
    id: string;
    labelId: string;
    descriptionId: string | undefined;
    "aria-describedby": string | undefined;
    "aria-invalid": true | undefined;
    "aria-required": true | undefined;
  };
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** Visible label text, shown on the left. */
    label: string;
    /** Sublabel under the label. Also announced as the control's description. */
    description?: string | Snippet;
    /**
     * Anything to show right after the label: a chip, text, a button. Field only places it. It is not
     * part of the label, so give interactive content its own accessible name and mark decorative
     * content `aria-hidden`.
     */
    labelTrailing?: Snippet;
    /** Error message. Shown under the whole row (and the control marked invalid) when set. */
    error?: string;
    /** Mark the control invalid without a message. Defaults to `!!error`. */
    invalid?: boolean;
    required?: boolean;
    /** Id for the control. Generated when omitted. */
    id?: string;
    /**
     * true: the label is a real <label for={id}>, so clicking it focuses the control.
     * false: the label is plain text. Use it when the control already carries its own name
     * (the stepper does) so the name isn't announced twice.
     */
    labelFor?: boolean;
    control: Snippet<[InlineFieldControlProps]>;
  };

  const uid = $props.id();

  let {
    label,
    description,
    labelTrailing,
    error,
    invalid,
    required = false,
    id = `app-inline-field-${uid}`,
    labelFor = true,
    control,
    class: className,
    ...restProps
  }: Props = $props();

  const labelId = $derived(`${id}-label`);
  const descriptionId = $derived(description ? `${id}-description` : undefined);
  const errorId = $derived(`${id}-error`);

  const isInvalid = $derived(invalid ?? !!error);
  const showError = $derived(isInvalid && !!error);

  const describedBy = $derived([descriptionId, showError ? errorId : null].filter(Boolean).join(" ") || undefined);
</script>

{#snippet labelElement()}
  {#if labelFor}
    <label id={labelId} for={id} class="app-inline-field__label">
      {label}
      {#if required}
        <span class="app-inline-field__required" aria-hidden="true">*</span>
      {/if}
    </label>
  {:else}
    <span id={labelId} class="app-inline-field__label" aria-hidden="true">
      {label}
      {#if required}
        <span class="app-inline-field__required">*</span>
      {/if}
    </span>
  {/if}
{/snippet}

<div {...restProps} class={["app-inline-field", className]} data-invalid={isInvalid || undefined}>
  <div class="app-inline-field__text">
    {#if labelTrailing}
      <div class="app-inline-field__heading">
        {@render labelElement()}
        <div class="app-inline-field__trailing">{@render labelTrailing()}</div>
      </div>
    {:else}
      {@render labelElement()}
    {/if}

    {#if description}
      <div id={descriptionId} class="app-inline-field__description">
        {#if typeof description === "string"}
          {description}
        {:else}
          {@render description()}
        {/if}
      </div>
    {/if}
  </div>

  <div class="app-inline-field__control">
    {@render control({
      id,
      labelId,
      descriptionId,
      "aria-describedby": describedBy,
      "aria-invalid": isInvalid ? true : undefined,
      "aria-required": required ? true : undefined,
    })}
  </div>

  {#if showError}
    <div id={errorId} class="app-inline-field__error" role="alert">{error}</div>
  {/if}
</div>

<style>
  /* ── Variables ── */
  :root {
    --app-inline-field-font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
    --app-inline-field-color: #212121;
    --app-inline-field-column-gap: 1rem;
    --app-inline-field-row-gap: .25rem;
    --app-inline-field-text-gap: .125rem;

    --app-inline-field-label-color: #212121;
    --app-inline-field-label-font-size: .875rem;
    --app-inline-field-label-line-height: 1.4;
    --app-inline-field-required-color: var(--wcag-ui-error-text-color, #b22327);

    --app-inline-field-message-font-size: .75rem;
    --app-inline-field-message-line-height: 1.4;
    --app-inline-field-description-color: #5d5d5d;
    --app-inline-field-error-color: var(--wcag-ui-error-text-color, #b22327);
  }

  /* ── Base ── */
  .app-inline-field {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: var(--app-inline-field-column-gap);
    row-gap: var(--app-inline-field-row-gap);
    font-family: var(--app-inline-field-font-family);
    color: var(--app-inline-field-color);
  }

  /* ── Elements ── */
  .app-inline-field__text {
    display: grid;
    gap: var(--app-inline-field-text-gap);
    min-width: 0;
  }

  /* Wraps under the label when the text column is narrow */
  .app-inline-field__heading,
  .app-inline-field__trailing {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .25rem .5rem;
    min-width: 0;
  }

  .app-inline-field__label {
    width: fit-content;
    font-size: var(--app-inline-field-label-font-size);
    /* Same optional token as Field, so one value on a panel styles every label in it */
    font-weight: var(--wcag-ui-field-label-font-weight, inherit);
    line-height: var(--app-inline-field-label-line-height);
    color: var(--app-inline-field-label-color);
  }

  .app-inline-field__required {
    margin-inline-start: .125rem;
    color: var(--app-inline-field-required-color);
  }

  .app-inline-field__control {
    min-width: 0;
  }

  .app-inline-field__description,
  .app-inline-field__error {
    font-size: var(--app-inline-field-message-font-size);
    line-height: var(--app-inline-field-message-line-height);
  }

  .app-inline-field__description {
    color: var(--app-inline-field-description-color);
  }

  .app-inline-field__error {
    grid-column: 1 / -1;
    color: var(--app-inline-field-error-color);
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .app-inline-field__label,
    .app-inline-field__description,
    .app-inline-field__error {
      color: CanvasText;
    }
  }
</style>
