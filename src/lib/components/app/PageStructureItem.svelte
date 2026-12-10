<script lang="ts">
  import type { Snippet } from "svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";

  export type Props = {
    label: string;
    /** Sprite id of an icon shown before the label. */
    icon?: string;
    onclick: () => void;
    /**
     * Shows a grip over the icon that a mouse drags the row by (the list's `draggable` finds it by its data attribute).
     * The keyboard moves a focused row with Alt + the up and down arrow keys, which that attachment handles.
     */
    draggable?: boolean;
    onDelete?: () => void;
    /**
     * A "More actions" button after the other buttons, with this menu on it. It gets the button to anchor to.
     * It takes the place of the delete button.
     */
    menu?: Snippet<[HTMLElement]>;
    actions?: Snippet;
  };

  let {
    label,
    icon,
    onclick,
    draggable = false,
    onDelete,
    menu,
    actions,
  }: Props = $props();

  let menuButton = $state<HTMLButtonElement | null>(null);

  // The tree handles Enter and Space on its rows (to open or select them) and cancels the key, which stops
  // the browser from clicking the button inside the row. Keep those two keys here so the buttons work.
  // Arrow keys still reach the tree.
  function keepActivationKeys(event: KeyboardEvent) {
    if (event.key === "Enter" || event.key === " ") event.stopPropagation();
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<span
  class={["app-page-structure-item", draggable && "app-page-structure-item--draggable"]}
  onkeydown={keepActivationKeys}
  onkeyup={keepActivationKeys}
>
  {#if draggable}
    <!-- Pointer only, and not focusable: the keyboard moves a row with Alt + the arrow keys. Over the icon, not inside the label button. -->
    <span class="app-page-structure-item__grip" data-page-structure-drag-handle aria-hidden="true">
      <svg viewBox="0 0 24 24" width="16" height="16" focusable="false">
        <circle cx="9" cy="6" r="1.5" fill="currentColor" />
        <circle cx="15" cy="6" r="1.5" fill="currentColor" />
        <circle cx="9" cy="12" r="1.5" fill="currentColor" />
        <circle cx="15" cy="12" r="1.5" fill="currentColor" />
        <circle cx="9" cy="18" r="1.5" fill="currentColor" />
        <circle cx="15" cy="18" r="1.5" fill="currentColor" />
      </svg>
    </span>
  {/if}

  <button
    class="app-page-structure-item__label"
    type="button"
    {onclick}
  >
    {#if icon}
      <span class="app-page-structure-item__icon" aria-hidden="true">
        <Icon size="1rem"><use href="#{icon}" /></Icon>
      </span>
    {:else if draggable}
      <span class="app-page-structure-item__icon" aria-hidden="true"></span>
    {/if}
    {label}
  </button>

  <!--
    The row's buttons show on hover and when anything in the row has focus, and always on a touch screen.
    A direct child with data-keep-visible stays shown (a hidden section's eye is the only mark of its state).
  -->
  <span class="app-page-structure-item__tools">
    {#if actions}
      {@render actions()}
    {/if}

    {#if menu}
      <Button
        bind:ref={menuButton}
        variant="ghost"
        size="sm"
        shape="rounded-square"
        aria-label="More actions for {label}"
      >
        <Icon size={16}>
          <use href="#dots-horizontal" />
        </Icon>
      </Button>
    {:else if onDelete}
      <Button
        onclick={onDelete}
        variant="ghost"
        size="sm"
        shape="rounded-square"
        aria-label="Delete"
      >
        <Icon size={16}>
          <use href="#delete" />
        </Icon>
      </Button>
    {/if}
  </span>

  {#if menu && menuButton}
    {@render menu(menuButton)}
  {/if}
</span>

<style>
  /* ── Base ── */
  .app-page-structure-item {
    position: relative;
    display: flex;
    height: 100%;
    width: 100%;
    flex-direction: row;
    align-items: center;
    gap: .25rem;
    padding-block: .25rem;
    padding-inline-end: .5rem;
  }

  /* ── Elements ── */
  .app-page-structure-item__tools {
    display: inline-flex;
    align-items: center;
    gap: .25rem;
    flex-shrink: 0;
  }

  /*
    Faded, not removed: the buttons stay in the tab order and take no space back, so the label doesn't move.
    Shown on hover, when anything in the row has focus, while the section's menu is open, and on the selected row.
  */
  @media (hover: hover) {
    .app-page-structure-item__tools > :global(:not([data-keep-visible])) {
      opacity: 0;
      transition: opacity 120ms ease;
    }

    .app-page-structure-item:hover .app-page-structure-item__tools > :global(*),
    .app-page-structure-item:focus-within .app-page-structure-item__tools > :global(*),
    .app-page-structure-item:has(:global([aria-expanded="true"])) .app-page-structure-item__tools > :global(*),
    :global(.wcag-ui-treeitem[aria-selected="true"] > .wcag-ui-treeitem__content) .app-page-structure-item__tools > :global(*) {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .app-page-structure-item__tools > :global(*) {
      transition: none;
    }
  }

  /* The grip button sits over the icon. It fades in, and the icon out, on hover or when anything in the row has focus. */
  .app-page-structure-item__grip {
    position: absolute;
    /* Above the icon. The icon fades with opacity, which makes it a stacking context that paints over a
       positioned element without a z-index, and it would take the mouse press. */
    z-index: 1;
    inset-inline-start: -.125rem;
    top: 50%;
    translate: 0 -50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 1.25rem;
    block-size: 1.75rem;
    color: var(--app-page-structure-item-grip-color, #5f6b7a);
    cursor: grab;
    touch-action: none;
    opacity: 0;
    transition: opacity 120ms ease;
  }

  .app-page-structure-item--draggable .app-page-structure-item__icon {
    transition: opacity 120ms ease;
  }

  .app-page-structure-item--draggable:hover .app-page-structure-item__grip,
  .app-page-structure-item--draggable:focus-within .app-page-structure-item__grip {
    opacity: 1;
  }

  .app-page-structure-item--draggable:hover .app-page-structure-item__icon,
  .app-page-structure-item--draggable:focus-within .app-page-structure-item__icon {
    opacity: 0;
  }

  /* No hover on a touch screen, so the grip replaces the icon there. */
  @media (hover: none) {
    .app-page-structure-item__grip {
      opacity: 1;
    }

    .app-page-structure-item--draggable .app-page-structure-item__icon {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .app-page-structure-item__grip,
    .app-page-structure-item--draggable .app-page-structure-item__icon {
      transition: none;
    }
  }

  .app-page-structure-item__icon {
    display: inline-flex;
    flex-shrink: 0;
    min-inline-size: 1rem;
    color: var(--app-page-structure-item-icon-color, #5f6b7a);
    --wcag-ui-icon-fill: currentColor;
  }

  .app-page-structure-item__label {
    flex-grow: 1;
    display: inline-flex;
    align-items: center;
    gap: .5rem;
    min-height: 2.5rem;
    margin: 0;
    padding: 0;
    border: none;
    background-color: transparent;
    text-align: start;
    cursor: pointer;
    font-size: inherit;
    font-family: inherit;
    color: inherit;
  }
</style>
