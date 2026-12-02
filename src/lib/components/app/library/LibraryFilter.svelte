<script lang="ts">
  import { createDisclosure } from "#lib/components/wcag-ui/attachments/index.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";
  import AppMenu from "../AppMenu.svelte";

  export type FilterOption = { value: string; label: string; dot?: string };

  type Props = {
    /** What the chip says while nothing is chosen, and what the menu is called: "Section type". */
    label: string;
    /** The chosen option's value. An empty string means everything. */
    value: string;
    options: FilterOption[];
    /** The first menu item, which clears the filter. */
    allLabel?: string;
    onchange: (value: string) => void;
  };

  let { label, value, options, allLabel = "All", onchange }: Props = $props();

  const menu = createDisclosure();

  const chosen = $derived(value === "" ? undefined : options.find((option) => option.value === value));
</script>

<Button
  variant="outlined"
  size="sm"
  shape="pill"
  color={chosen ? "primary" : "neutral"}
  truncate={false}
  {@attach menu.trigger}
>
  {#if chosen?.dot}
    <span class="app-library-filter__dot" style:background-color={chosen.dot} aria-hidden="true"></span>
  {/if}
  {chosen ? chosen.label : label}
  <svg class="app-library-filter__chevron" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 10l5 5 5-5z" />
  </svg>
</Button>

<AppMenu disclosure={menu} {label} placement="bottom-start">
  <MenuItem kind="menuitemradio" checked={chosen === undefined} onclick={() => onchange("")}>
    {allLabel}
  </MenuItem>
  {#each options as option (option.value)}
    <MenuItem kind="menuitemradio" checked={chosen?.value === option.value} onclick={() => onchange(option.value)}>
      {#if option.dot}
        <span class="app-library-filter__dot" style:background-color={option.dot} aria-hidden="true"></span>
      {/if}
      {option.label}
    </MenuItem>
  {/each}
</AppMenu>

<style>
  .app-library-filter__dot {
    display: inline-block;
    flex: none;
    inline-size: .5rem;
    block-size: .5rem;
    margin-inline-end: .375rem;
    border-radius: 50%;
  }

  .app-library-filter__chevron {
    inline-size: 1rem;
    block-size: 1rem;
    margin-inline-start: .125rem;
    fill: currentColor;
  }
</style>
