<script module lang="ts">
  // Matches Link.svelte's contract: `external` drives both target="_blank"
  // and rel="noopener noreferrer" there, so it stays one flag here too.
  export type LinkValue = { href?: string; external?: boolean };
</script>

<script lang="ts">
  import UrlField from "./UrlField.svelte";
  import Checkbox from "#lib/components/wcag-ui/Checkbox.svelte";

  type Props = {
    label?: string;
    hideLabel?: boolean;
    placeholder?: string;
    description?: string;
    value?: LinkValue;
    onUpdate?: (value: LinkValue) => void;
    /** Show the "Open in a new tab" box. Turn off where only the href is stored. Defaults true. */
    showExternal?: boolean;
  };

  let {
    label = "Link URL",
    hideLabel = false,
    placeholder = "https://example.com",
    description,
    // $bindable so the field also works standalone, without a parent wiring
    // `onUpdate` back into `value`.
    value = $bindable({}),
    onUpdate,
    showExternal = true,
  }: Props = $props();

  const href = $derived(value?.href ?? "");
  const external = $derived(value?.external ?? false);

  function commit(next: LinkValue) {
    value = next;
    onUpdate?.(next);
  }

  function handleHref(nextHref: string) {
    // With no link there is nothing to open in a new tab, so don't leave the
    // flag behind once the checkbox below disappears.
    commit({ ...value, href: nextHref, external: nextHref ? external : false });
  }

  function handleExternal(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    commit({ ...value, external: input.checked });
  }
</script>

<UrlField
  {label}
  {hideLabel}
  {placeholder}
  {description}
  value={href}
  allowRelative
  onUpdate={handleHref}
>
  <!-- Only meaningful once there's a link to open. -->
  {#if href && showExternal}
    <Checkbox size="xs" checked={external} onchange={handleExternal}>
      Open in a new tab
    </Checkbox>
  {/if}
</UrlField>
