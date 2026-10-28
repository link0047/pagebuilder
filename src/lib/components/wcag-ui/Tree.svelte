<script lang="ts">
  import { type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { navigation } from "./attachments";
  import { setTreeState, type TreeSelectionChange } from "./tree-state.svelte";

  export type Props = Omit<HTMLAttributes<HTMLUListElement>, "children" | "onselect"> & {
    children?: Snippet;
    multiselect?: boolean;
    label?: string;
    /**
     * The `value` of the selected item, or with `multiselect` an array of them.
     * Items without a `value` select visually but don't appear here.
     */
    selected?: string | string[];
    /** A user selected or deselected an item. Not called when `selected` is changed from outside. */
    onselect?: (value: string, selected: boolean) => void;
  };

  let {
    children,
    multiselect = false,
    label,
    selected = $bindable(),
    onselect,
    ...restProps
  }: Props = $props();

  function handleSelectionChange(changes: TreeSelectionChange[]) {
    const values = treeState.selectedValues;
    selected = multiselect ? values : values[0];
    for (const change of changes) onselect?.(change.value, change.selected);
  }

  // `multiselect` is intentionally read once at initialisation. Changing it
  // after mount is not supported — it would require rebuilding the entire
  // TreeState, discarding all selection, focus, and expansion state.
  // svelte-ignore state_referenced_locally
  const treeState = setTreeState(multiselect, handleSelectionChange);

  // A bound `selected` that changes from outside, or items that register later.
  $effect(() => {
    const wanted = selected === undefined ? [] : Array.isArray(selected) ? selected : [selected];
    void treeState.items.size; // re-run as items register
    treeState.setSelectedValues(wanted);
  });

  function handleKeydown(event: KeyboardEvent) {
    const { key } = event;

    switch (key) {
      case "Enter":
      case " ": {
        const focused = treeState.focusedItem;
        if (focused) {
          event.preventDefault();
          treeState.selectItem(focused, event.ctrlKey || event.metaKey);
        }
        break;
      }
      case "ArrowLeft":
        event.preventDefault();
        if (treeState.isFocusedItemExpanded()) {
          treeState.collapseFocused();
        } else {
          treeState.focusParent();
        }
        break;
      case "ArrowRight":
        event.preventDefault();
        if (treeState.isFocusedItemCollapsed()) {
          treeState.expandFocused();
        }
        // Already expanded or leaf: do nothing (spec-correct)
        break;
      case "*":
        event.preventDefault();
        treeState.expandSiblings();
        break;
      default:
        break;
    }
  }

  // Up, Down, Home and End walk the visible items in document order. Items inside a collapsed group are hidden.
  const attachNavigation = navigation({
    mode: "focus",
    orientation: "vertical",
    wrap: false,
    items: (tree) =>
      [...tree.querySelectorAll<HTMLElement>("[role='treeitem']")].filter(
        (item) => !item.parentElement?.closest("[role='group'][hidden]"),
      ),
    onMove: (item) => treeState.focusItem(item),
  });

  function handleFocusin() {
    treeState.focusOnEntry();
  }
</script>

<ul
  class="wcag-ui-tree"
  role="tree"
  aria-multiselectable={multiselect}
  aria-label={label}
  onkeydown={handleKeydown}
  onfocusin={handleFocusin}
  {@attach attachNavigation}
  {...restProps}
>
  {@render children?.()}
</ul>

<style>
  /* ── Base ── */
  .wcag-ui-tree {
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
