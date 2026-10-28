import { getContext, setContext, tick } from "svelte";
import type { ChoiceColor, ChoiceSize } from "./choice.types";

const CHIP_GROUP_KEY = Symbol("CHIP_GROUP");

export type ChipVariant = "filled" | "outlined";
export type ChipSelectionMode = "none" | "single" | "multiple";
export type ChipGroupValue = string | string[] | undefined;

/** What a chip tells its group about itself. Reads are live, so the group never holds stale values. */
export type ChipItem = {
  id: string;
  readonly value: string;
  readonly root: HTMLElement | null;
  /** The element that takes focus: the chip's body when it is interactive, else its close button. */
  readonly target: HTMLElement | null;
  readonly disabled: boolean;
  readonly closable: boolean;
  /** Runs the chip's `onclose`. */
  close: (event: Event) => void;
};

export type ChipGroupOptions = {
  getSelectionMode: () => ChipSelectionMode;
  getValue: () => ChipGroupValue;
  setValue: (value: ChipGroupValue) => void;
  getDefaults: () => { variant?: ChipVariant; color?: ChoiceColor; size?: ChoiceSize };
};

class ChipGroupState {
  #options: ChipGroupOptions;

  /** In document order. */
  items = $state.raw<ChipItem[]>([]);
  /** The chip that was focused last. It keeps the group's single tab stop. */
  activeId = $state<string | null>(null);

  constructor(options: ChipGroupOptions) {
    this.#options = options;
  }

  get selectionMode(): ChipSelectionMode {
    return this.#options.getSelectionMode();
  }

  get defaults() {
    return this.#options.getDefaults();
  }

  // --- Registry ---

  register(item: ChipItem) {
    this.items = [...this.items, item].sort((a, b) => {
      if (!a.root || !b.root) return 0;
      return a.root.compareDocumentPosition(b.root) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    return () => {
      this.items = this.items.filter((i) => i !== item);
    };
  }

  /** The chips as they are in the document now. Reordering moves them without re-registering. */
  #ordered(): ChipItem[] {
    return this.items.slice().sort((a, b) => {
      if (!a.root || !b.root || a.root === b.root) return 0;
      return a.root.compareDocumentPosition(b.root) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
  }

  #focusable(item: ChipItem) {
    return !!item.target && !item.disabled;
  }

  /** The one chip in the group that is in the tab order. */
  get tabStopId(): string | null {
    const active = this.items.find((i) => i.id === this.activeId && this.#focusable(i));
    return (active ?? this.#ordered().find((i) => this.#focusable(i)))?.id ?? null;
  }

  itemFor(node: EventTarget | null): ChipItem | undefined {
    return node instanceof Node ? this.items.find((i) => i.root?.contains(node)) : undefined;
  }

  // --- Selection ---

  isSelected(value: string): boolean {
    const current = this.#options.getValue();
    return Array.isArray(current) ? current.includes(value) : current === value;
  }

  toggle(value: string) {
    const mode = this.selectionMode;
    const current = this.#options.getValue();
    if (mode === "single") {
      this.#options.setValue(current === value ? undefined : value);
    } else if (mode === "multiple") {
      const list = Array.isArray(current) ? current : current === undefined ? [] : [current];
      this.#options.setValue(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
    }
  }

  // --- Focus ---

  /** Moves focus along the chips that can take it. `by` is a step, or "first" / "last". */
  move(from: ChipItem | undefined, by: 1 | -1 | "first" | "last") {
    const list = this.#ordered().filter((i) => this.#focusable(i));
    if (list.length === 0) return;
    const index = from ? list.indexOf(from) : -1;
    let next: ChipItem | undefined;
    if (by === "first") next = list[0];
    else if (by === "last") next = list[list.length - 1];
    else next = list[Math.min(list.length - 1, Math.max(0, (index === -1 ? 0 : index) + by))];
    next?.target?.focus();
  }

  /**
   * Closes a chip. If focus was inside it, it moves to a neighbor once the chip has gone, so it
   * doesn't fall to the page.
   */
  async close(item: ChipItem, event: Event) {
    const hadFocus = !!item.root && item.root.contains(document.activeElement);
    const list = this.#ordered().filter((i) => this.#focusable(i));
    const index = list.indexOf(item);
    const neighbors = [list[index + 1], list[index - 1]].filter((i): i is ChipItem => !!i);
    item.close(event);
    if (!hadFocus) return;
    await tick();
    if (item.root?.isConnected) return;
    for (const neighbor of neighbors) {
      if (neighbor.target?.isConnected) {
        neighbor.target.focus();
        return;
      }
    }
  }
}

export type { ChipGroupState };

export function setChipGroupState(options: ChipGroupOptions) {
  const state = new ChipGroupState(options);
  setContext(CHIP_GROUP_KEY, state);
  return state;
}

export function getChipGroupState(): ChipGroupState | undefined {
  return getContext<ChipGroupState | undefined>(CHIP_GROUP_KEY);
}
