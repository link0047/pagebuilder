<script lang="ts">
  import type { Snippet } from "svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";

  export type Props = {
    label: string;
    /** Sprite id of an icon shown before the label. */
    icon?: string;
    onclick: () => void;
    canMoveUp?: boolean;
    canMoveDown?: boolean;
    onMoveUp?: (event: MouseEvent) => void;
    onMoveDown?: (event: MouseEvent) => void;
    onDelete?: () => void;
    actions?: Snippet;
  };

  let {
    label,
    icon,
    onclick,
    canMoveUp = false,
    canMoveDown = false,
    onMoveUp,
    onMoveDown,
    onDelete,
    actions,
  }: Props = $props();

  // The tree handles Enter and Space on its rows (to open or select them) and cancels the key, which stops
  // the browser from clicking the button inside the row. Keep those two keys here so the buttons work.
  // Arrow keys still reach the tree.
  function keepActivationKeys(event: KeyboardEvent) {
    if (event.key === "Enter" || event.key === " ") event.stopPropagation();
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<span class="app-page-structure-item" onkeydown={keepActivationKeys} onkeyup={keepActivationKeys}>
  <button
    class="app-page-structure-item__label"
    type="button"
    {onclick}
  >
    {#if icon}
      <span class="app-page-structure-item__icon" aria-hidden="true">
        <Icon size="1rem"><use href="#{icon}" /></Icon>
      </span>
    {/if}
    {label}
  </button>

  {#if canMoveUp && onMoveUp}
    <Button
      onclick={onMoveUp}
      variant="ghost"
      size="sm"
      shape="rounded-square"
      aria-label="Move up"
    >
      <Icon size={16}>
        <path d="M7.03 9.97H11.03V18.89L13.04 18.92V9.97H17.03L12.03 4.97Z" />
      </Icon>
    </Button>
  {/if}

  {#if canMoveDown && onMoveDown}
    <Button
      onclick={onMoveDown}
      variant="ghost"
      size="sm"
      shape="rounded-square"
      aria-label="Move down"
    >
      <Icon size={16}>
        <path d="M7.03 13.92H11.03V5L13.04 4.97V13.92H17.03L12.03 18.92Z" />
      </Icon>
    </Button>
  {/if}

  {#if actions}
    {@render actions()}
  {/if}

  {#if onDelete}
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

<style>
  /* ── Base ── */
  .app-page-structure-item {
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
  .app-page-structure-item__icon {
    display: inline-flex;
    flex-shrink: 0;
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
