import { getContext, setContext } from "svelte";

type ExternalClickSource = (close: () => void) => () => void;

const MENU_KEY = Symbol("MENU");
const externalClickSources = new Set<ExternalClickSource>();
const activeMenus = new Set<MenuState>();

/**
 * Lets something outside the menu (a custom context-menu trigger, say) close
 * every menu. `source` receives a menu's close function and returns its cleanup.
 */
export function registerMenuClickSource(source: ExternalClickSource): () => void {
  externalClickSources.add(source);

  // Apply to all currently active menus
  const cleanups: Array<() => void> = [];
  for (const menu of activeMenus) cleanups.push(source(menu.close));

  return () => {
    externalClickSources.delete(source);
    for (const cleanup of cleanups) cleanup();
  };
}

/** What a menu shares with its items. Open state and positioning live in Menu itself. */
export class MenuState {
  #getOpen: () => boolean;
  #setOpen: (value: boolean) => void;
  #getCloseOnSelect: () => boolean;
  #focusTrigger: () => void;
  #parent: MenuState | undefined;
  #externalCleanups: Array<() => void> = [];

  constructor(options: {
    open: () => boolean;
    setOpen: (value: boolean) => void;
    closeOnSelect: () => boolean;
    focusTrigger: () => void;
    /** The menu this one opens from, when it is a submenu. */
    parent?: MenuState;
  }) {
    this.#getOpen = options.open;
    this.#setOpen = options.setOpen;
    this.#getCloseOnSelect = options.closeOnSelect;
    this.#focusTrigger = options.focusTrigger;
    this.#parent = options.parent;

    activeMenus.add(this);
    for (const source of externalClickSources) this.#externalCleanups.push(source(this.close));
  }

  get isOpen(): boolean {
    return this.#getOpen();
  }

  get closeOnSelect(): boolean {
    return this.#getCloseOnSelect();
  }

  /** Close the menu. Pass `false` to leave focus where it is. */
  close = (returnFocus = true): void => {
    if (!this.#getOpen()) return;
    this.#setOpen(false);
    if (returnFocus) this.#focusTrigger();
  };

  /**
   * Close this menu and every menu it opened from. Choosing an item calls this, so a submenu
   * choice closes the whole stack and focus lands on the first trigger. `close` alone closes one level.
   */
  closeAll = (returnFocus = true): void => {
    if (!this.#parent) {
      this.close(returnFocus);
      return;
    }
    this.close(false);
    this.#parent.closeAll(returnFocus);
  };

  destroy(): void {
    activeMenus.delete(this);
    for (const cleanup of this.#externalCleanups) cleanup();
    this.#externalCleanups = [];
  }
}

export function setMenuState(state: MenuState): MenuState {
  return setContext(MENU_KEY, state);
}

export function getMenuState(): MenuState | undefined {
  return getContext<MenuState | undefined>(MENU_KEY);
}
