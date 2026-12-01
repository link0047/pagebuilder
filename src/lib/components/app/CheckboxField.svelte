<script lang="ts">
  import type { Snippet } from "svelte";
  import Checkbox, { type Props as CheckboxProps } from "#lib/components/wcag-ui/Checkbox.svelte";

  // A checkbox with its label, an optional description under the label, and an optional bordered "option" look for
  // short lists where each row is a choice (the brands in the user dialog). The wcag-ui Checkbox draws the box.
  export type Props = Omit<CheckboxProps, "children" | "labelPosition"> & {
    /** Visible label. */
    label: string;
    /** Sublabel under the label. */
    description?: string;
    /** Something drawn before the label, such as a brand dot. */
    leading?: Snippet;
    /** Draws the row as a bordered option that fills when checked. */
    bordered?: boolean;
  };

  let {
    label,
    description,
    leading,
    bordered = false,
    checked = $bindable(false),
    // The look the app uses for every checkbox, so a row doesn't have to say it.
    size = "md",
    color = "primary",
    shape = "curved",
    class: className,
    ...restProps
  }: Props = $props();
</script>

<Checkbox
  {...restProps}
  bind:checked
  {size}
  {color}
  {shape}
  class={["app-checkbox-field", bordered && "app-checkbox-field--bordered", className]}
>
  {@render leading?.()}
  <span class="app-checkbox-field__text">
    <span class="app-checkbox-field__label">{label}</span>
    {#if description}
      <span class="app-checkbox-field__description">{description}</span>
    {/if}
  </span>
</Checkbox>

<style>
  :root {
    --app-checkbox-field-label-size: 1rem;
    --app-checkbox-field-label-weight: 500;
    --app-checkbox-field-description-color: #5d5d5d;
    --app-checkbox-field-border-color: #d9dce3;
    --app-checkbox-field-checked-border-color: #2a508f;
    --app-checkbox-field-checked-background: #f3f6fc;
  }

  /* The class lands on the Checkbox's own wrapper, so the rules reach it with :global. */
  :global(.app-checkbox-field) {
    display: flex;
  }

  :global(.app-checkbox-field .wcag-ui-checkbox__label) {
    flex: 1;
    align-items: flex-start;
    gap: .75rem;
    line-height: 1.3;
    font-size: var(--app-checkbox-field-label-size);
  }

  :global(.app-checkbox-field .wcag-ui-checkbox__icon) {
    margin-block-start: .0625rem;
  }

  .app-checkbox-field__text {
    display: flex;
    flex-direction: column;
    gap: .125rem;
    min-width: 0;
  }

  .app-checkbox-field__label {
    font-weight: var(--app-checkbox-field-label-weight);
  }

  .app-checkbox-field__description {
    font-size: .875rem;
    color: var(--app-checkbox-field-description-color);
  }

  /* Bordered option: the whole row is the click target. */
  :global(.app-checkbox-field--bordered .wcag-ui-checkbox__label) {
    align-items: center;
    padding: .75rem 1rem;
    border: 1px solid var(--app-checkbox-field-border-color);
    border-radius: .75rem;
  }

  :global(.app-checkbox-field--bordered .wcag-ui-checkbox__label:hover) {
    border-color: var(--app-checkbox-field-checked-border-color);
  }

  :global(.app-checkbox-field--bordered:has(.wcag-ui-checkbox__native-control:checked) .wcag-ui-checkbox__label) {
    border-color: var(--app-checkbox-field-checked-border-color);
    background-color: var(--app-checkbox-field-checked-background);
  }

  :global(.app-checkbox-field--bordered .wcag-ui-checkbox__icon) {
    margin-block-start: 0;
  }
</style>
