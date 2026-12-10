<script lang="ts">
  import { onMount, getContext, setContext, untrack, type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { getTreeState, LEVEL_KEY } from "./tree-state.svelte";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children" | "class"> & {
    children?: Snippet;
    text?: Snippet;
    /** What the tree's `selected` holds for this item. Without one, the item can't be bound. */
    value?: string;
    /**
     * Whether the item is open. Read at mount to set the starting state. With `bind:expanded`, later changes
     * from outside open or close the item, and the user opening or closing it is written back.
     */
    expanded?: boolean;
    hasChildren?: boolean;
    highlighted?: boolean;
    tag?: "li" | "div";
    class?: string | null;
  };

  let {
    children,
    text,
    value,
    expanded = $bindable(false),
    hasChildren: hasChildrenProp,
    highlighted = false,
    tag = "li",
    class: className,
    ...restProps
  }: Props = $props();

  let ref = $state<HTMLElement | undefined>();
  const uid = $props.id();
  const key = $derived(value ?? `wcag-ui-treeitem-${uid}`);

  const treeState = getTreeState();
  const parentLevel: number = getContext<number>(LEVEL_KEY) ?? 0;
  const currentLevel: number = parentLevel + 1;

  setContext<number>(LEVEL_KEY, currentLevel);

  const hasChildren = $derived<boolean>(hasChildrenProp ?? typeof children === "function");
  const isSelected = $derived<boolean>(ref ? treeState.isSelected(ref) : false);
  const isExpanded = $derived<boolean>(ref ? treeState.isExpanded(ref) : false);
  const isFocused = $derived<boolean>(ref ? treeState.isFocused(ref) : false);

  // Roving tabindex: the focused item holds tabindex=0. Before anything is
  // focused, the first root item holds it so the tree is reachable by Tab.
  const tabindex = $derived.by((): number => {
    if (!ref) return -1;
    if (isFocused) return 0;
    if (treeState.focusedItem === null && treeState.isFirstRootItem(ref)) return 0;
    return -1;
  });

  // Calls element.focus() when this item becomes the focused item.
  // Kept here (not in TreeState) so the state class stays DOM-free.
  $effect(() => {
    if (isFocused && ref && document.activeElement !== ref) {
      ref.focus({ preventScroll: true });
    }
  });

  function handleClick(event: MouseEvent): void {
    if (!ref) return;
    event.stopPropagation();
    treeState.selectItem(ref, event.ctrlKey || event.metaKey);
    // Sync the roving focus position to the clicked item so that subsequent
    // keyboard navigation starts from the right place.
    treeState.focusItem(ref);
  }

  function handleExpandClick(event: MouseEvent) {
    event.stopPropagation();
    if (!ref) return;

    if (treeState.isExpanded(ref)) {
      treeState.collapse(ref);
    } else {
      treeState.expand(ref);
    }
  }

  // Registers the item with the tree; the returned function unregisters it.
  onMount(() => {
    if (!ref) return;
    const node = ref;

    treeState.registerItem(node, { level: currentLevel, hasChildren, value: key });

    if (expanded && hasChildren) {
      treeState.expand(node);
    }

    return () => treeState.unregisterItem(node);
  });

  // `expanded` changing from outside opens or closes the item. Only `expanded` and `hasChildren` are tracked:
  // reading the tree's own state here would undo the user's click.
  $effect(() => {
    const wanted = expanded && hasChildren;
    if (!ref) return;
    const node = ref;
    untrack(() => {
      if (wanted === treeState.isExpanded(node)) return;
      if (wanted) treeState.expand(node);
      else treeState.collapse(node);
    });
  });

  // The user opening or closing the item is reported back through `expanded`. Items without children never report,
  // so an `expanded={true}` on a leaf isn't turned into false.
  $effect(() => {
    if (!ref || !hasChildren) return;
    const actual = treeState.isExpanded(ref);
    untrack(() => {
      if (actual !== expanded) expanded = actual;
    });
  });

  // Only syncs hasChildren when the children slot changes dynamically.
  // Never touches expansion state.
  $effect(() => {
    if (ref) {
      treeState.updateItem(ref, "hasChildren", hasChildren);
      treeState.updateItem(ref, "value", key);
    }
  });
</script>

<svelte:element
  this={tag}
  bind:this={ref}
  class={["wcag-ui-treeitem", isFocused && "wcag-ui-treeitem--focused", highlighted && "wcag-ui-treeitem--highlighted", className]}
  role="treeitem"
  aria-level={currentLevel}
  aria-selected={isSelected}
  aria-expanded={hasChildren ? isExpanded : undefined}
  {tabindex}
  style="--wcag-ui-treeitem-depth:{parentLevel}"
  {...restProps}
>
  <div
    class="wcag-ui-treeitem__content"
    onclick={handleClick}
    role="none"
  >
    {#if hasChildren}
      <button
        class="wcag-ui-treeitem__expand-btn"
        tabindex="-1"
        aria-label={isExpanded ? "Collapse" : "Expand"}
        onclick={handleExpandClick}
      >
        <svg
          class="wcag-ui-treeitem__expand-icon"
          focusable="false"
          aria-hidden="true"
          viewBox="0 0 24 24"
        >
          <path d="M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z" />
        </svg>
      </button>
    {:else}
      <span class="wcag-ui-treeitem__expand-spacer" aria-hidden="true"></span>
    {/if}
    <span class="wcag-ui-treeitem__text">
      {@render text?.()}
    </span>
  </div>
  {#if hasChildren}
    <ul
      role="group"
      class="wcag-ui-treeitem__group"
      hidden={!isExpanded}
    >
      {@render children?.()}
    </ul>
  {/if}
</svelte:element>

<style>
  /* ── Variables ── */
  .wcag-ui-treeitem {
    --wcag-ui-treeitem-indentation-size: 1.5rem;
  }

  /* ── Base ── */
  .wcag-ui-treeitem {
    position: relative;
    box-sizing: border-box;
    display: flex;
    flex-flow: column;
    justify-content: center;
    background-color: transparent;
    cursor: pointer;
    border-radius: 0.25rem;
  }

  /* ── Elements ── */
  .wcag-ui-treeitem__expand-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--wcag-ui-treeitem-indentation-size);
    height: var(--wcag-ui-treeitem-indentation-size);
    padding: 0;
    margin: 0;
    border: none;
    background: transparent;
    cursor: pointer;
    color: inherit;
    border-radius: 0.2rem;
    flex-shrink: 0;
  }

  .wcag-ui-treeitem__expand-spacer {
    display: inline-block;
    width: var(--wcag-ui-treeitem-indentation-size);
    height: var(--wcag-ui-treeitem-indentation-size);
    flex-shrink: 0;
  }

  .wcag-ui-treeitem__expand-icon {
    width: var(--wcag-ui-treeitem-indentation-size);
    height: var(--wcag-ui-treeitem-indentation-size);
    fill: currentcolor;
    transition: transform 150ms ease;
  }

  .wcag-ui-treeitem__content {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    min-height: 2rem;
    border-radius: 0.25rem;
    user-select: none;
    padding-inline-start: calc(
      0.5rem + var(--wcag-ui-treeitem-indentation-size) * var(--wcag-ui-treeitem-depth)
    );
    /* Room for the bar that marks a selected item, so selecting doesn't shift the row */
    --wcag-ui-treeitem-selected-bar-width: 0.25rem;
  }

  .wcag-ui-treeitem__text {
    width: 100%;
  }

  .wcag-ui-treeitem__group {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  /* ── States ── */
  .wcag-ui-treeitem:focus {
    outline: none;
  }

  .wcag-ui-treeitem:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 1px;
  }

  .wcag-ui-treeitem__expand-btn:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 1px;
  }

  .wcag-ui-treeitem__group[hidden]:not([hidden="until-found"]) {
    display: none !important;
  }

  /*
    Selection is shown by a bar as well as a tint. The tint alone is the same kind
    of cue as hover and focus, and forced-colors mode removes it.
  */
  .wcag-ui-treeitem[aria-selected="true"] > .wcag-ui-treeitem__content {
    background-color: #d2e3f6;
    border-inline-start: var(--wcag-ui-treeitem-selected-bar-width) solid currentColor;
    padding-inline-start: calc(
      0.5rem + var(--wcag-ui-treeitem-indentation-size) * var(--wcag-ui-treeitem-depth) - var(--wcag-ui-treeitem-selected-bar-width)
    );
  }

  .wcag-ui-treeitem--highlighted > .wcag-ui-treeitem__content,
  .wcag-ui-treeitem--focused > .wcag-ui-treeitem__content,
  .wcag-ui-treeitem__content:hover {
    background-color: hsla(220, 20%, 65%, 0.08);
  }

  .wcag-ui-treeitem[aria-expanded="true"]
    > .wcag-ui-treeitem__content
    > .wcag-ui-treeitem__expand-btn
    > .wcag-ui-treeitem__expand-icon {
    transform: rotate(90deg);
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-treeitem__expand-icon {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-treeitem[aria-selected="true"] > .wcag-ui-treeitem__content {
      forced-color-adjust: none;
      background-color: Highlight;
      color: HighlightText;
    }

    .wcag-ui-treeitem:focus-visible,
    .wcag-ui-treeitem__expand-btn:focus-visible {
      outline-color: CanvasText;
    }
  }
</style>
