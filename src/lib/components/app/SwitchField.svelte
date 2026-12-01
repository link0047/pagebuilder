<script lang="ts">
  import type { Snippet } from "svelte";
  import InlineField from "./InlineField.svelte";
  import Switch, { type Props as SwitchProps } from "#lib/components/wcag-ui/Switch.svelte";

  export type Props = Omit<SwitchProps, "children" | "error" | "labelPosition" | "id" | "aria-describedby"> & {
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
    checked = $bindable(false),
    ref = $bindable(null),
    class: className,
    ...restProps
  }: Props = $props();
</script>

<InlineField {label} {description} {error} required={!!required} {id} class={className}>
  {#snippet control(field)}
    <!-- The switch's own label is empty; InlineField's label names it. -->
    <Switch
      {...restProps}
      bind:checked
      bind:ref
      id={field.id}
      labelId={field.labelId}
      {required}
      error={!!error}
      aria-labelledby={field.labelId}
      aria-describedby={field["aria-describedby"]}
    />
  {/snippet}
</InlineField>
