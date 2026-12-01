<script lang="ts">
  import type { Snippet } from "svelte";
  import InlineField from "./InlineField.svelte";
  import NumericStepper, { type Props as StepperProps } from "#lib/components/wcag-ui/NumericStepper.svelte";

  export type Props = Omit<
    StepperProps,
    "hideLabel" | "labelPosition" | "description" | "error" | "invalid" | "id"
  > & {
    /** Sublabel under the label. */
    description?: string | Snippet;
    /** Content right after the label, such as a chip. Give interactive content its own accessible name. */
    labelTrailing?: Snippet;
    error?: string;
    id?: string;
  };

  let {
    label,
    description,
    labelTrailing,
    error,
    required = false,
    id,
    value = $bindable(),
    ref = $bindable(null),
    class: className,
    ...restProps
  }: Props = $props();
</script>

<!-- The stepper names itself with a hidden label; InlineField's visible one is text only. -->
<InlineField {label} {description} {labelTrailing} {error} required={!!required} {id} labelFor={false} class={className}>
  {#snippet control(field)}
    <div role="group" aria-label={label} aria-describedby={field["aria-describedby"]}>
      <NumericStepper {...restProps} {label} hideLabel {required} {error} bind:value bind:ref id={field.id} />
    </div>
  {/snippet}
</InlineField>
