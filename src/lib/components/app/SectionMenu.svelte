<script lang="ts">
  import type { Props as MenuProps } from "#lib/components/wcag-ui/Menu.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";
  import AppMenu from "./AppMenu.svelte";
  import { getAppState } from "./app-state.svelte.ts";
  import { getSectionActions } from "./section-actions.ts";

  type Props = {
    /** The button that opens the menu. */
    anchor: HTMLElement | null;
    /** Where the section is in the page tree. */
    path: number[];
    placement?: MenuProps["placement"];
    /** Starts renaming in a place of the caller's own. Without it the properties panel opens on the section and starts there. */
    onrename?: () => void;
    /** Off where the row already has its own Delete button. */
    showDelete?: boolean;
  };

  // One menu for a section, wherever it is opened from: a row in the Page structure and the properties panel.
  let { anchor, path, placement = "bottom-end", onrename, showDelete = true }: Props = $props();

  const appState = getAppState();
  const actions = getSectionActions();

  // A saved section is one whole component, so only top-level sections can be saved.
  const canSaveToLibrary = $derived(
    !!actions && path.length === 1 && appState.can("edit") && !appState.isReadOnly && !appState.isSectionEdit,
  );

  // The one section of a saved section can't be copied or deleted
  const isTheSection = $derived(appState.isSectionEdit && path.length === 1);

  function rename() {
    if (onrename) onrename();
    else appState.requestRename(path);
  }
</script>

<AppMenu {anchor} {placement}>
  <MenuItem onclick={rename}>
    {#snippet leading()}<Icon size={16}><use href="#pencil-outline" /></Icon>{/snippet}
    Rename
  </MenuItem>
  {#if !isTheSection}
    <MenuItem onclick={() => appState.duplicateComponent(path)}>
      {#snippet leading()}<Icon size={16}><use href="#duplicate" /></Icon>{/snippet}
      Duplicate
    </MenuItem>
  {/if}
  {#if canSaveToLibrary}
    <MenuItem onclick={() => actions?.saveToLibrary(path)}>
      {#snippet leading()}<Icon size={16}><use href="#library" /></Icon>{/snippet}
      Save to library…
    </MenuItem>
  {/if}
  {#if showDelete && !isTheSection}
    <MenuItem onclick={() => appState.removeComponent(path)}>
      {#snippet leading()}<Icon size={16}><use href="#delete" /></Icon>{/snippet}
      Delete
    </MenuItem>
  {/if}
</AppMenu>
