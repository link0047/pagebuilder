<script lang="ts">
  import { createDisclosure } from "#lib/components/wcag-ui/attachments/index.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import AppMenu from "./AppMenu.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";
  import Separator from "#lib/components/wcag-ui/Separator.svelte";
  import Tooltip from "#lib/components/wcag-ui/Tooltip.svelte";
  import { getAppState } from "./app-state.svelte.ts";
  import type { Build, BuildAction } from "./build.types";

  type Props = {
    build: Build;
    lockedByOther: boolean;
    /** No longer used: Save as template follows the manageTemplates capability. Callers can stop passing it. */
    isAdmin?: boolean;
    /** `row` sits in a table cell. `overlay` floats over a card's thumbnail. */
    appearance?: "row" | "overlay";
    onaction?: (action: BuildAction, build: Build) => void;
  };

  let { build, lockedByOther, appearance = "row", onaction }: Props = $props();

  const appState = getAppState();

  const overlay = $derived(appearance === "overlay");
  // A deleted build can only be brought back. Editing, duplicating or deleting it again makes no sense.
  const deleted = $derived(!!build.deletedAt);
  // Someone who can't edit (a Viewer) can only open a build to look at it, and share its link.
  const canEdit = $derived(appState.can("edit"));

  // The "…" button opens this row's own menu. The Disclosure keeps aria-haspopup, aria-expanded and focus
  // in step, and names the menu after the button.
  const menu = createDisclosure();
  let moreRef = $state<HTMLButtonElement | null>(null);
</script>

<!--
  Hidden until the row or card is hovered or has focus inside it, or while its menu is open.
  "View only" is always visible, because it explains why the build can't be edited.
-->
<div class={["app-build-actions", `app-build-actions--${appearance}`, (lockedByOther || !canEdit || deleted) && "app-build-actions--pinned"]}>
  {#if deleted}
    <Button
      size="sm"
      variant={overlay ? "filled" : "outlined"}
      color="primary"
      onclick={() => onaction?.("restore", build)}
    >
      Restore<span class="app-visually-hidden"> {build.name}</span>
    </Button>
  {:else if lockedByOther}
    <Button
      size="sm"
      variant={overlay ? "filled" : "outlined"}
      color={overlay ? "neutral" : "default"}
      onclick={() => onaction?.("view", build)}
    >
      View only
    </Button>
  {:else}
    {#if canEdit}
      <Button
        size="sm"
        variant={overlay ? "filled" : "outlined"}
        color="primary"
        onclick={() => onaction?.("edit", build)}
      >
        Edit
      </Button>
    {:else}
      <Button
        size="sm"
        variant={overlay ? "filled" : "outlined"}
        color={overlay ? "neutral" : "default"}
        onclick={() => onaction?.("view", build)}
      >
        View<span class="app-visually-hidden"> {build.name}</span>
      </Button>
    {/if}
    <Button
      bind:ref={moreRef}
      size="sm"
      shape="rounded-square"
      variant={overlay ? "filled" : "ghost"}
      color={overlay ? "neutral" : "default"}
      aria-label={`More actions for ${build.name}`}
      {@attach menu.trigger}
    >
      <svg class="app-build-actions__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
      </svg>
    </Button>
    <!-- The button's name says which build. The tooltip only needs to say what the button is. -->
    <Tooltip anchor={moreRef} placement="bottom">More actions</Tooltip>

    <!-- Items that open a dialog end in an ellipsis. The same menu opens from a row and from a card. -->
    <AppMenu disclosure={menu} placement="bottom-end" class="app-build-actions__menu">
      {#if canEdit}
        <MenuItem onclick={() => onaction?.("edit", build)}>Edit</MenuItem>
        <MenuItem onclick={() => onaction?.("duplicate", build)}>Duplicate</MenuItem>
        <MenuItem onclick={() => onaction?.("settings", build)}>Build settings</MenuItem>
      {/if}
      <MenuItem onclick={() => onaction?.("share", build)}>Share…</MenuItem>
      {#if canEdit}
        {#if appState.can("manageTemplates")}
          <MenuItem onclick={() => onaction?.("save-as-template", build)}>Save as template…</MenuItem>
        {/if}

        <Separator gap="0.25rem" color="var(--app-build-border, #e3e5e8)" />

        <MenuItem onclick={() => onaction?.(build.archived ? "restore" : "archive", build)}>
          {build.archived ? "Restore" : "Archive"}
        </MenuItem>
        <MenuItem
          class="app-build-actions__menu-item app-build-actions__menu-item--danger"
          onclick={() => onaction?.("delete", build)}
        >
          Delete
        </MenuItem>
      {/if}
    </AppMenu>
  {/if}
</div>

<style>
  /* ── Variables ── */
  .app-build-actions {
    --app-build-actions-gap: .5rem;
    --app-build-actions-transition-duration: .15s;
    --app-build-actions-icon-size: 1.25rem;
  }

  /*
   * The menu and its items are other components', so their variables are set from here. Not scoped:
   * the menu moves out of this component's markup when it opens in the top layer.
   */
  :global(.app-build-actions__menu) {
    --app-build-actions-menu-min-width: 13rem;

    --wcag-ui-menu-min-width: var(--app-build-actions-menu-min-width);
  }

  /* Delete reads as a different kind of choice: red text, still 4.5:1 on white. */
  :global(.app-build-actions__menu-item--danger) {
    --app-build-actions-menu-item-danger-color: #b22327;

    --wcag-ui-menuitem-color: var(--app-build-actions-menu-item-danger-color);
  }

  /* ── Base ── */
  .app-build-actions {
    display: flex;
    align-items: center;
    gap: var(--app-build-actions-gap);
    opacity: 0;
    transition: opacity var(--app-build-actions-transition-duration) ease;
  }

  /* ── Elements ── */
  .app-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .app-build-actions__icon {
    width: var(--app-build-actions-icon-size);
    height: var(--app-build-actions-icon-size);
    fill: currentColor;
  }

  /* ── Variants ── */
  /* Centered over the thumbnail. Only the buttons take clicks, so the rest of the card stays clickable later. */
  .app-build-actions--overlay {
    position: absolute;
    inset: 0;
    justify-content: center;
    pointer-events: none;
  }

  .app-build-actions--overlay :global(.wcag-ui-button) {
    pointer-events: auto;
  }

  /* ── States ── */
  :global(.app-build-row:is(:hover, :focus-within)) .app-build-actions,
  :global(.app-build-card:is(:hover, :focus-within)) .app-build-actions,
  .app-build-actions:has(:global([aria-expanded="true"])),
  .app-build-actions--pinned {
    opacity: 1;
  }

  /* ── Accessibility ── */
  /* Touch screens have no hover, so the actions stay visible. */
  @media (hover: none) {
    .app-build-actions {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .app-build-actions {
      transition: none;
    }
  }
</style>
