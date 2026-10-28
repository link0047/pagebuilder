import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";

export type PopupKind = "dialog" | "menu" | "listbox";

/** What an overlay tells its Disclosure about itself. Every member reads live state. */
export type DisclosureTarget = {
  id: () => string;
  /** The aria-haspopup value for the trigger. Undefined for a plain group. */
  popup: () => PopupKind | undefined;
  open: () => boolean;
  setOpen: (value: boolean) => void;
};

const ARIA_ATTRIBUTES = ["aria-haspopup", "aria-controls", "aria-expanded"] as const;

/**
 * Connects trigger elements to an overlay: toggles it on click, and keeps the
 * trigger's aria-haspopup, aria-controls and aria-expanded in step with it.
 *
 *   const menu = createDisclosure();
 *   <button {@attach menu.trigger}>Options</button>
 *   <Menu disclosure={menu}>...</Menu>
 *
 * Dialog, Sheet, Popover and Menu take it as their `disclosure` prop. The
 * overlay supplies the open state, so `bind:open` keeps working beside it.
 */
export class Disclosure {
  #target = $state.raw<DisclosureTarget | null>(null);
  #triggers = $state.raw<HTMLElement[]>([]);
  #lastUsed = $state.raw<HTMLElement | null>(null);
  #pressedWhileOpen: boolean | null = null;
  #openEdge: "first" | "last" = "first";

  /** Called by the overlay. Returns the function that unbinds it. */
  bind(target: DisclosureTarget): () => void {
    this.#target = target;
    return () => {
      if (this.#target === target) this.#target = null;
    };
  }

  get open(): boolean {
    return this.#target?.open() ?? false;
  }

  /** The trigger that was last used, or else the first one. Focus returns here. */
  get element(): HTMLElement | null {
    return this.#lastUsed?.isConnected ? this.#lastUsed : (this.#triggers[0] ?? null);
  }

  get triggers(): readonly HTMLElement[] {
    return this.#triggers;
  }

  /** Was this event inside one of the triggers? */
  includes(path: EventTarget[]): boolean {
    return this.#triggers.some((trigger) => path.includes(trigger));
  }

  /** aria-expanded follows `open` on its own; this exists so a modal controller can take a Disclosure. */
  sync(): void {}

  /** Which end of a menu to start on: "last" after ArrowUp on the trigger. Reading it resets it. */
  takeOpenEdge(): "first" | "last" {
    const edge = this.#openEdge;
    this.#openEdge = "first";
    return edge;
  }

  show = (): void => this.#target?.setOpen(true);
  hide = (): void => this.#target?.setOpen(false);
  toggle = (): void => this.#target?.setOpen(!this.open);

  /** Use as `{@attach disclosure.trigger}`, or call `disclosure.trigger(element)` inside an effect. */
  trigger: Attachment<HTMLElement> = (element) => {
    untrack(() => {
      this.#triggers = [...this.#triggers, element];
    });

    const controller = new AbortController();
    const { signal } = controller;

    // A light dismiss closes a popover on pointer-down, before the click arrives,
    // and toggling then would reopen it. What the overlay was doing at pointer-down
    // says what the user meant. A keyboard click has no pointer-down.
    element.addEventListener("pointerdown", () => {
      this.#pressedWhileOpen = this.open;
    }, { signal });

    element.addEventListener("click", (event) => {
      const wasOpen = event.detail > 0 && this.#pressedWhileOpen !== null ? this.#pressedWhileOpen : this.open;
      this.#pressedWhileOpen = null;
      this.#lastUsed = element;
      this.#target?.setOpen(!wasOpen);
    }, { signal });

    // A menu's trigger also opens it with the arrow keys.
    element.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
      if (this.#target?.popup() !== "menu") return;

      event.preventDefault();
      this.#lastUsed = element;
      this.#openEdge = event.key === "ArrowUp" ? "last" : "first";
      this.#target.setOpen(true);
    }, { signal });

    $effect(() => {
      const target = this.#target;
      if (!target) {
        for (const name of ARIA_ATTRIBUTES) element.removeAttribute(name);
        return;
      }

      const popup = target.popup();
      if (popup) element.setAttribute("aria-haspopup", popup);
      else element.removeAttribute("aria-haspopup");
      element.setAttribute("aria-controls", target.id());
      element.setAttribute("aria-expanded", String(target.open()));
    });

    return () => {
      controller.abort();
      untrack(() => {
        this.#triggers = this.#triggers.filter((trigger) => trigger !== element);
      });
      if (this.#lastUsed === element) this.#lastUsed = null;
      for (const name of ARIA_ATTRIBUTES) element.removeAttribute(name);
    };
  };
}

export function createDisclosure(): Disclosure {
  return new Disclosure();
}

export type UseDisclosureOptions = {
  /** The Disclosure the consumer passed in, if any. */
  disclosure: () => Disclosure | undefined;
  /** An element to use as trigger and anchor when no Disclosure is passed (the older `anchor` prop). */
  anchor?: () => HTMLElement | null | undefined;
  target: DisclosureTarget;
};

/**
 * For overlay components, during initialization. Binds the overlay to the
 * consumer's Disclosure (or to a private one when only `anchor` is given) and
 * returns the Disclosure and the element the overlay should anchor to.
 */
export function useDisclosure(options: UseDisclosureOptions): { readonly disclosure: Disclosure; readonly anchor: HTMLElement | null } {
  const own = new Disclosure();
  const disclosure = $derived(options.disclosure() ?? own);
  const anchor = $derived(options.anchor?.() ?? disclosure.element);

  $effect(() => disclosure.bind(options.target));

  // The `anchor` prop: that element toggles the overlay, as it always did.
  $effect(() => {
    const element = options.anchor?.();
    if (element && !options.disclosure()) return own.trigger(element);
  });

  return {
    get disclosure() { return disclosure; },
    get anchor() { return anchor; },
  };
}
