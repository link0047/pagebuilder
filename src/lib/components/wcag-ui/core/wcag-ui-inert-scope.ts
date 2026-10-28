const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "LINK", "TEMPLATE", "META", "TITLE", "NOSCRIPT"]);

type Hold = { count: number; wasInert: boolean };

// element -> { count, wasInert }. Shared across scopes so overlapping modals
// never un-inert something another modal (or the page) still needs inert.
const holds = new Map<HTMLElement, Hold>();

export type InertOptions = {
  /** Return true for elements that must not be inerted. */
  skip?: (element: HTMLElement) => boolean;
};

/**
 * Makes everything outside a host inert, and puts it back exactly as found.
 *
 * Walks from the host up to <body>, inerting the siblings at every level
 * (crossing shadow-root boundaries), so the host doesn't have to be a direct
 * child of <body> for the background to be blocked.
 */
export class WCAGUIInertScope {
  #held = new Set<HTMLElement>();

  apply(host: HTMLElement, { skip }: InertOptions = {}): void {
    this.release();

    let node: Node | null = host;
    while (node && node !== document.body) {
      const parent: ParentNode | null = node.parentNode;
      if (!parent) return;

      for (const sibling of Array.from(parent.children ?? [])) {
        if (sibling === node || !(sibling instanceof HTMLElement)) continue;
        if (SKIP_TAGS.has(sibling.tagName) || skip?.(sibling)) continue;
        this.#acquire(sibling);
      }

      node = parent instanceof ShadowRoot ? parent.host : parent;
    }
  }

  release(): void {
    for (const element of this.#held) {
      const hold = holds.get(element);
      if (!hold) continue;
      if (--hold.count === 0) {
        element.inert = hold.wasInert;
        holds.delete(element);
      }
    }
    this.#held.clear();
  }

  #acquire(element: HTMLElement): void {
    const hold = holds.get(element);
    if (hold) {
      hold.count++;
    } else {
      holds.set(element, { count: 1, wasInert: element.inert });
      element.inert = true;
    }
    this.#held.add(element);
  }
}
