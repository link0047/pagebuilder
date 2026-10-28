import { getContext, setContext } from "svelte";

const LISTBOX_KEY = Symbol("LISTBOX");

/** A string, or in a `multiple` listbox an array of them. */
export type ListboxValue = string | string[] | undefined;

/** What a listbox shares with its options. Options are found in the DOM, so none of them register. */
export class ListboxState {
  readonly id: string;
  #getValue: () => ListboxValue;
  #setValue: (value: ListboxValue) => void;
  #getActive: () => string | null;
  #setActive: (id: string | null) => void;
  #multiple: () => boolean;
  #onSelect: (value: string) => void;

  constructor(options: {
    id: string;
    value: () => ListboxValue;
    setValue: (value: ListboxValue) => void;
    active: () => string | null;
    setActive: (id: string | null) => void;
    multiple: () => boolean;
    onSelect: (value: string) => void;
  }) {
    this.id = options.id;
    this.#getValue = options.value;
    this.#setValue = options.setValue;
    this.#getActive = options.active;
    this.#setActive = options.setActive;
    this.#multiple = options.multiple;
    this.#onSelect = options.onSelect;
  }

  /** The id of the option that is active (highlighted); focus stays on the listbox. */
  get activeId(): string | null {
    return this.#getActive();
  }

  set activeId(id: string | null) {
    this.#setActive(id);
  }

  get multiple(): boolean {
    return this.#multiple();
  }

  get value(): ListboxValue {
    return this.#getValue();
  }

  isSelected(key: string): boolean {
    const current = this.#getValue();
    return Array.isArray(current) ? current.includes(key) : current === key;
  }

  /** Chooses an option; in a multiple listbox it toggles it. */
  select(key: string): void {
    if (this.#multiple()) {
      const current = this.#getValue();
      const list = Array.isArray(current) ? current : current === undefined ? [] : [current];
      this.#setValue(list.includes(key) ? list.filter((v) => v !== key) : [...list, key]);
    } else {
      this.#setValue(key);
    }
    this.#onSelect(key);
  }
}

export function setListboxState(state: ListboxState): ListboxState {
  return setContext(LISTBOX_KEY, state);
}

export function getListboxState(): ListboxState | undefined {
  return getContext<ListboxState | undefined>(LISTBOX_KEY);
}
