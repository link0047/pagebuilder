const FOCUSABLE_SELECTOR = ":is(input:not([type='hidden']):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), summary:not([disabled]), a[href], [tabindex]:not([tabindex='-1']), iframe, object, embed, area[href], audio[controls], video[controls], [contenteditable]:not([contenteditable='false'])):not([inert])";

export function getDeepActiveElement(): Element | null {
  let activeElement = document.activeElement;
  while (activeElement?.shadowRoot?.activeElement) {
    activeElement = activeElement.shadowRoot.activeElement;
  }
  return activeElement;
}

function isVisible(element: HTMLElement): boolean {
  if (typeof element.checkVisibility !== "function") return true;
  // Deliberately no opacity check: modals fade in, so opacity is 0 when focus moves.
  return element.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true } as CheckVisibilityOptions);
}

export type FocusTrapOptions = {
  /** Elements to search, in tab order. Each is considered itself, then its descendants. */
  roots: () => Array<Element | null | undefined>;
  /** The dialog container: the focus fallback when nothing inside is focusable. */
  surface: () => HTMLElement;
};

/**
 * Collects tabbable elements (piercing shadow roots) and traps Tab inside a modal.
 */
export class WCAGUIFocusTrap {
  #getRoots: FocusTrapOptions["roots"];
  #getSurface: FocusTrapOptions["surface"];

  constructor({ roots, surface }: FocusTrapOptions) {
    this.#getRoots = roots;
    this.#getSurface = surface;
  }

  isFocusable(element: HTMLElement): boolean {
    if (element.inert || (element as HTMLButtonElement).disabled || element.hidden) return false;
    if (element.tagName.includes("-") && typeof element.focus === "function") return true;
    return element.matches(FOCUSABLE_SELECTOR) && isVisible(element);
  }

  collect(): HTMLElement[] {
    const found: HTMLElement[] = [];
    for (const root of this.#getRoots()) {
      if (root) this.#collectFrom(root, found);
    }
    // De-dupe while preserving order: a node can be reached both via a slot's
    // assigned elements and via a shadow-root traversal.
    return [...new Set(found)];
  }

  /**
   * Promises for slotted custom elements that aren't defined yet, so their
   * shadow content can be collected once they upgrade.
   */
  pendingDefinitions(): Promise<CustomElementConstructor>[] {
    return this.#getRoots()
      .filter((el): el is Element => el instanceof Element && el.tagName.includes("-") && !customElements.get(el.tagName.toLowerCase()))
      .map((el) => customElements.whenDefined(el.tagName.toLowerCase()));
  }

  /** Focus `preferred` if it's usable, else the first focusable, else the surface. */
  focusInitial(preferred?: Element | null): void {
    if (preferred instanceof HTMLElement && this.isFocusable(preferred)) {
      preferred.focus({ preventScroll: true });
      return;
    }
    const target = this.collect()[0] ?? this.#getSurface();
    target.focus({ preventScroll: true });
  }

  /** Call from a keydown handler for Tab. */
  handleTab(event: KeyboardEvent): void {
    const surface = this.#getSurface();
    const items = this.collect();

    if (!items.length) {
      event.preventDefault();
      surface.focus({ preventScroll: true });
      return;
    }

    const current = getDeepActiveElement() as HTMLElement | null;
    const first = items[0];
    const last = items[items.length - 1];
    const backwards = event.shiftKey;

    // Focus is on the container, or has escaped the collected set: pull it back
    // in at the end the user was heading toward.
    if (current === surface || !current || !items.includes(current)) {
      event.preventDefault();
      (backwards ? last : first).focus();
      return;
    }

    if (backwards && current === first) {
      event.preventDefault();
      last.focus();
    } else if (!backwards && current === last) {
      event.preventDefault();
      first.focus();
    }
  }

  #collectFrom(root: Element | ShadowRoot, found: HTMLElement[]): void {
    const consider = (node: HTMLElement) => {
      if (node.shadowRoot) {
        this.#collectFrom(node.shadowRoot, found);
      } else if (this.isFocusable(node)) {
        found.push(node);
      }
    };

    // TreeWalker skips its root, so handle the root explicitly. This matters for
    // slotted elements that are themselves the focusable thing.
    if (root instanceof HTMLElement) {
      if (root.inert || root.hidden) return;
      consider(root);
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (node) => {
        const element = node as HTMLElement;
        return element.inert || element.hidden ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      },
    });

    let node: Node | null;
    while ((node = walker.nextNode())) consider(node as HTMLElement);
  }
}
