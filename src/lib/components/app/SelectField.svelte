<script lang="ts">
  import type { Snippet } from "svelte";
  import InlineField from "./InlineField.svelte";
  import Select, { type Props as SelectProps } from "#lib/components/wcag-ui/Select.svelte";

  // The select twin of SwitchField: the label and description on the left, the control on the right. The same
  // InlineField draws the row, so a switch row and a select row look the same.
  export type Props = Omit<
    SelectProps,
    "label" | "hideLabel" | "labelPosition" | "description" | "error" | "invalid" | "id" | "aria-describedby" | "aria-labelledby"
  > & {
    /** Visible label, shown on the left. */
    label: string;
    /** Sublabel under the label. */
    description?: string | Snippet;
    /** Error message shown under the row. */
    error?: string;
    id?: string;
  };

  let {
    label,
    description,
    error,
    required = false,
    id,
    value = $bindable(),
    ref = $bindable(null),
    // The look the app uses for every select, so a row doesn't have to say it.
    indicator = "chevron",
    shape = "curved",
    class: className,
    children,
    ...restProps
  }: Props = $props();
</script>

<InlineField {label} {description} {error} required={!!required} {id} class={className}>
  {#snippet control(field)}
    <div class="app-select-field__control">
      <!-- The select's own label is hidden; InlineField's label names it. -->
      <Select
        {...restProps}
        {indicator}
        {shape}
        {required}
        bind:value
        bind:ref
        id={field.id}
        label={label}
        hideLabel
        invalid={!!error}
        aria-labelledby={field.labelId}
        aria-describedby={field["aria-describedby"]}
      >
        {@render children?.()}
      </Select>
    </div>
  {/snippet}
</InlineField>

<style>
  :root {
    /* How wide the select is in its row. */
    --app-select-field-width: 12rem;
  }

  .app-select-field__control {
    inline-size: var(--app-select-field-width);
    max-inline-size: 100%;
  }
</style>
