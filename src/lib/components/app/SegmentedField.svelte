<script lang="ts">
  import SegmentedControl from "#lib/components/wcag-ui/SegmentedControl.svelte";
  import SegmentedButton from "#lib/components/wcag-ui/SegmentedButton.svelte";

  type Option = string | { value: string; text: string };

  export type Props = {
    label: string;
    /** Keep the label for assistive tech but hide it visually. */
    hideLabel?: boolean;
    /** Shown under the control and announced as its description. */
    description?: string;
    options: Option[];
    value?: string;
    disabled?: boolean;
    /** Fires when the author picks a segment. */
    onchange?: (value: string) => void;
    class?: string;
  };

  const uid = $props.id();

  let {
    label,
    hideLabel = false,
    description,
    options,
    value = $bindable(),
    disabled = false,
    onchange,
    class: className,
  }: Props = $props();

  const descriptionId = $derived(description ? `app-segmented-field-${uid}-description` : undefined);

  const choices = $derived(
    options.map((option) =>
      typeof option === "string" ? { value: option, text: option } : option,
    ),
  );
</script>

<div class={["app-segmented-field", className]}>
  <SegmentedControl
    {label}
    {hideLabel}
    {disabled}
    aria-describedby={descriptionId}
    bind:value={
      () => value,
      (next) => {
        const chosen = Array.isArray(next) ? next[0] : next;
        if (chosen === undefined) return;
        value = chosen;
        onchange?.(chosen);
      }
    }
  >
    {#each choices as choice (choice.value)}
      <SegmentedButton value={choice.value}>{choice.text}</SegmentedButton>
    {/each}
  </SegmentedControl>

  {#if description}
    <p id={descriptionId} class="app-segmented-field__description">{description}</p>
  {/if}
</div>

<style>
  /* ── Variables ── */
  :root {
    --app-segmented-field-gap: .25rem;
    --app-segmented-field-label-font-weight: var(--wcag-ui-field-label-font-weight, 600);
    --app-segmented-field-selected-font-weight: 700;
    --app-segmented-field-description-color: #5d5d5d;
    --app-segmented-field-description-font-size: .75rem;
  }

  /* ── Base ── */
  .app-segmented-field {
    display: grid;
    gap: var(--app-segmented-field-gap);
    min-width: 0;
  }

  /* SegmentedControl sizes to its content by default. A panel row wants the
     segments to share the full width in equal parts. */
  .app-segmented-field :global(.wcag-ui-segmented) {
    display: grid;
    width: 100%;
  }

  .app-segmented-field :global(.wcag-ui-segmented__track) {
    display: flex;
    justify-self: stretch;
  }

  .app-segmented-field :global(.wcag-ui-segmented-button) {
    flex: 1 1 0;
  }

  /* ── Elements ── */
  .app-segmented-field :global(.wcag-ui-segmented__label) {
    font-weight: var(--app-segmented-field-label-font-weight);
  }

  .app-segmented-field__description {
    margin: 0;
    font-size: var(--app-segmented-field-description-font-size);
    line-height: 1.4;
    color: var(--app-segmented-field-description-color);
  }

  /* ── States ── */
  .app-segmented-field :global(.wcag-ui-segmented-button__input:checked + .wcag-ui-segmented-button__face) {
    font-weight: var(--app-segmented-field-selected-font-weight);
  }
</style>
