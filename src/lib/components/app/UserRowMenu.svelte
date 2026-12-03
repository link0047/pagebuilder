<script lang="ts">
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";
  import Tooltip from "#lib/components/wcag-ui/Tooltip.svelte";
  import AppMenu from "./AppMenu.svelte";

  type Props = {
    /** Used in the button's name: "Actions for Morgan Hayes". */
    name: string;
    /** Their access was removed, so the menu offers to restore it. */
    removed?: boolean;
    /** You can't remove your own access. */
    isSelf?: boolean;
    onedit: () => void;
    onaccess: () => void;
    ondelete: () => void;
  };

  let { name, removed = false, isSelf = false, onedit, onaccess, ondelete }: Props = $props();

  let triggerRef = $state<HTMLButtonElement | null>(null);
</script>

<Button bind:ref={triggerRef} variant="ghost" color="neutral" size="sm" shape="rounded-square" aria-label="Actions for {name}">
  <Icon>
    <use href="#dots-horizontal" />
  </Icon>
</Button>

{#if triggerRef}
  <Tooltip anchor={triggerRef} placement="bottom-end">More actions</Tooltip>
  <AppMenu anchor={triggerRef} placement="bottom-end">
    <MenuItem onclick={onedit}>Edit details</MenuItem>
    {#if removed}
      <MenuItem onclick={onaccess}>Restore access</MenuItem>
    {:else}
      <MenuItem disabled={isSelf} onclick={onaccess}>Remove access</MenuItem>
    {/if}
    <MenuItem disabled={isSelf} onclick={ondelete}>Delete user…</MenuItem>
  </AppMenu>
{/if}
