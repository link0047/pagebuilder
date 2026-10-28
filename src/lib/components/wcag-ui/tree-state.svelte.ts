import { getContext, setContext } from "svelte";
import { SvelteMap, SvelteSet } from "svelte/reactivity";

const TREE_KEY = Symbol("TREE");
export const LEVEL_KEY = Symbol("TREE_LEVEL");

type TreeItemData = {
  level: number;
  hasChildren: boolean;
  /** What `selected` holds for this item. */
  value: string;
};

/** One item whose selection changed because of something the user did. */
export type TreeSelectionChange = { value: string; selected: boolean };

class TreeState {
  #items = new SvelteMap<HTMLElement, TreeItemData>();
  #focusedItem = $state<HTMLElement | null>(null);
  #selectedItems = new SvelteSet<HTMLElement>();
  #expandedItems = new SvelteSet<HTMLElement>();
  #firstRootItem = $state<HTMLElement | null>(null);
  #multiselect: boolean;
  #onChange: (changes: TreeSelectionChange[]) => void;

  constructor(multiselect: boolean = false, onChange: (changes: TreeSelectionChange[]) => void = () => {}) {
    this.#multiselect = multiselect;
    this.#onChange = onChange;
  }

  // --- Getters ---

  get items() {
    return this.#items;
  }

  // Proper getter: read-only external access to the reactive private field.
  // Components can read and react to this in $derived/$effect, but cannot
  // assign it — all mutations go through focusOn*() methods.
  get focusedItem(): HTMLElement | null {
    return this.#focusedItem;
  }

  // --- Registration ---

  registerItem(element: HTMLElement, data: TreeItemData) {
    this.#items.set(element, data);

    if (data.level === 1 && !this.#firstRootItem) {
      this.#firstRootItem = element;
    }
  }

  unregisterItem(element: HTMLElement) {
    this.#items.delete(element);
    this.#selectedItems.delete(element);
    this.#expandedItems.delete(element);

    if (this.#focusedItem === element) {
      this.#focusedItem = null;
    }

    if (this.#firstRootItem === element) {
      this.#firstRootItem = null;
      for (const [el, data] of this.#items) {
        if (data.level === 1) {
          this.#firstRootItem = el;
          break;
        }
      }
    }
  }

  getItem(element: HTMLElement) {
    return this.#items.get(element);
  }

  updateItem<K extends keyof TreeItemData>(element: HTMLElement, key: K, value: TreeItemData[K]) {
    const item = this.#items.get(element);
    if (item) {
      item[key] = value;
    }
  }

  // --- Focus ---

  // Moves the roving focus position to an item: a click, or an arrow key that moved DOM focus.
  focusItem(element: HTMLElement) {
    this.#focusOn(element);
  }

  // Called on focusin: ensures the tree has a focus position when first tabbed into.
  focusOnEntry() {
    if (!this.#focusedItem) {
      this.#focusOn(this.#firstRootItem);
    }
  }

  // Internal: the single place #focusedItem is written.
  // Does NOT call element.focus() — that side-effect lives in TreeItem's $effect.
  #focusOn(element: HTMLElement | null) {
    this.#focusedItem = element;
  }

  isFocused(element: HTMLElement) {
    return this.#focusedItem === element;
  }

  // --- Selection ---

  /**
   * A user selects an item. With `multiselect` that toggles it. Without, it selects
   * the item and deselects the previous one; `toggle` (Ctrl/Cmd) lets a second
   * selection of the selected item clear it.
   */
  selectItem(element: HTMLElement, toggle = false) {
    const wasSelected = this.#selectedItems.has(element);
    const changes: TreeSelectionChange[] = [];
    const record = (el: HTMLElement, selected: boolean) => {
      const value = this.#items.get(el)?.value;
      if (value !== undefined) changes.push({ value, selected });
    };

    if (this.#multiselect) {
      if (wasSelected) this.#selectedItems.delete(element);
      else this.#selectedItems.add(element);
      record(element, !wasSelected);
    } else if (wasSelected) {
      if (!toggle) return;
      this.#selectedItems.delete(element);
      record(element, false);
    } else {
      for (const previous of this.#selectedItems) record(previous, false);
      this.#selectedItems.clear();
      this.#selectedItems.add(element);
      record(element, true);
    }

    if (changes.length) this.#onChange(changes);
  }

  /** The values of the selected items, in the order they were selected. */
  get selectedValues(): string[] {
    const values: string[] = [];
    for (const element of this.#selectedItems) {
      const value = this.#items.get(element)?.value;
      if (value !== undefined) values.push(value);
    }
    return values;
  }

  /** Make exactly these values the selection (from a bound `selected`). Silent: nothing is reported. */
  setSelectedValues(values: readonly string[]) {
    const wanted = new Set(this.#multiselect ? values : values.slice(0, 1));
    const next: HTMLElement[] = [];
    for (const [element, data] of this.#items) {
      if (wanted.has(data.value)) next.push(element);
    }

    const same = next.length === this.#selectedItems.size && next.every((element) => this.#selectedItems.has(element));
    if (same) return;

    this.#selectedItems.clear();
    for (const element of next) this.#selectedItems.add(element);
  }

  isSelected(element: HTMLElement) {
    return this.#selectedItems.has(element);
  }

  isSelectionEmpty() {
    return this.#selectedItems.size === 0;
  }

  isFirstRootItem(element: HTMLElement) {
    return this.#firstRootItem === element;
  }

  // --- Expansion ---

  expand(element: HTMLElement) {
    this.#expandedItems.add(element);
  }

  collapse(element: HTMLElement) {
    this.#expandedItems.delete(element);
  }

  isExpanded(element: HTMLElement) {
    return this.#expandedItems.has(element);
  }

  expandFocused() {
    if (this.#focusedItem) this.expand(this.#focusedItem);
  }

  collapseFocused() {
    if (this.#focusedItem) this.collapse(this.#focusedItem);
  }

  // True when the focused item has children and is currently collapsed.
  isFocusedItemCollapsed() {
    if (!this.#focusedItem) return false;
    const data = this.#items.get(this.#focusedItem);
    return (data?.hasChildren ?? false) && !this.isExpanded(this.#focusedItem);
  }

  // True when the focused item has children and is currently expanded.
  isFocusedItemExpanded() {
    if (!this.#focusedItem) return false;
    const data = this.#items.get(this.#focusedItem);
    return (data?.hasChildren ?? false) && this.isExpanded(this.#focusedItem);
  }

  // --- Private DOM helpers ---
  // All traversal uses role attribute selectors — transparent to wrapper elements
  // and Svelte transition nodes.

  /** Direct [role=treeitem] children of a container. */
  #directTreeItems(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>(":scope > [role='treeitem']"));
  }

  /** The [role=group] child of a treeitem, if present. */
  #getGroup(element: HTMLElement): HTMLElement | null {
    return element.querySelector<HTMLElement>(":scope > [role='group']");
  }

  /** The treeitem ancestor that owns the group this element lives in, if any. */
  #parentTreeItem(element: HTMLElement): HTMLElement | null {
    const group = element.closest<HTMLElement>("[role='group']");
    if (!group) return null;
    return group.closest<HTMLElement>("[role='treeitem']") ?? null;
  }

  // --- Keyboard navigation ---

  focusParent() {
    if (!this.#focusedItem) return;
    const parent = this.#parentTreeItem(this.#focusedItem);
    if (parent) this.#focusOn(parent);
  }

  // Expand all siblings of the focused item at the same level (* key)
  expandSiblings() {
    if (!this.#focusedItem) return;

    const parentGroup = this.#focusedItem.parentElement;
    if (!parentGroup) return;

    for (const sibling of this.#directTreeItems(parentGroup)) {
      if (this.#items.get(sibling)?.hasChildren) {
        this.expand(sibling);
      }
    }
  }
}

export function setTreeState(multiselect: boolean = false, onChange?: (changes: TreeSelectionChange[]) => void): TreeState {
  return setContext(TREE_KEY, new TreeState(multiselect, onChange));
}

export function getTreeState(): TreeState {
  return getContext(TREE_KEY);
}
