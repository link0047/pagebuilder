<script lang="ts">
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import AppMenu from "./AppMenu.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";
  import Tooltip from "#lib/components/wcag-ui/Tooltip.svelte";

  export type BuildMenuAction =
    | "share"
    | "settings"
    | "history"
    | "link-check"
    | "save"
    | "toggle-autosave"
    | "duplicate"
    | "save-as-template"
    | "copy-link"
    | "download-html"
    | "exit";

  type Props = {
    autoSave: boolean;
    /** Save now is pointless with nothing to save. */
    canSave?: boolean;
    /** Someone else is editing, so saving and auto-save don't apply. */
    viewOnly?: boolean;
    /** Leads and admins. For everyone else Save as template isn't in the menu. */
    canSaveAsTemplate?: boolean;
    onaction: (action: BuildMenuAction) => void;
  };

  let { autoSave, canSave = true, viewOnly = false, canSaveAsTemplate = false, onaction }: Props = $props();

  let triggerRef = $state<HTMLButtonElement | null>(null);

  const isMac = $derived(typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform));
  const mod = $derived(isMac ? "⌘" : "Ctrl");
  const alt = $derived(isMac ? "⌥" : "Alt");
</script>

<Button bind:ref={triggerRef} variant="outlined" color="neutral" shape="rounded-square" aria-label="Build menu">
  <Icon>
    <use href="#dots-horizontal" />
  </Icon>
</Button>

{#if triggerRef}
  <Tooltip anchor={triggerRef} placement="bottom-end">More actions</Tooltip>
  <AppMenu anchor={triggerRef} placement="bottom-end">
    <MenuItem onclick={() => onaction("share")}>Share…</MenuItem>
    <MenuItem onclick={() => onaction("settings")}>Build settings</MenuItem>
    <MenuItem shortcut="{mod} {alt} H" onclick={() => onaction("history")}>Version history</MenuItem>
    <MenuItem onclick={() => onaction("link-check")}>Link check</MenuItem>

    {#if !viewOnly}
      <div class="app-build-menu__separator" role="separator"></div>

      <MenuItem disabled={!canSave} shortcut="{mod} S" onclick={() => onaction("save")}>Save now</MenuItem>
      <MenuItem
        shortcut={autoSave ? "On" : "Off"}
        description="This session only. Your default is in Account > Preferences."
        onclick={() => onaction("toggle-autosave")}
      >
        Auto-save
      </MenuItem>
    {/if}

    <div class="app-build-menu__separator" role="separator"></div>

    <MenuItem onclick={() => onaction("duplicate")}>Duplicate build</MenuItem>
    {#if canSaveAsTemplate}
      <MenuItem onclick={() => onaction("save-as-template")}>Save as template…</MenuItem>
    {/if}
    <MenuItem onclick={() => onaction("copy-link")}>Copy link to build</MenuItem>
    <MenuItem onclick={() => onaction("download-html")}>Download HTML</MenuItem>

    <div class="app-build-menu__separator" role="separator"></div>

    <MenuItem onclick={() => onaction("exit")}>Exit editing</MenuItem>
  </AppMenu>
{/if}

<style>
  /* ── Variables ── */
  :root {
    --app-build-menu-min-width: 15rem;
    --app-build-menu-separator-color: #e0e2e7;
  }

  /* ── Elements ── */
  :global(.wcag-ui-menu:has(.app-build-menu__separator)) {
    min-width: var(--app-build-menu-min-width);
  }

  .app-build-menu__separator {
    height: 1px;
    margin-block: .25rem;
    background: var(--app-build-menu-separator-color);
  }
</style>
