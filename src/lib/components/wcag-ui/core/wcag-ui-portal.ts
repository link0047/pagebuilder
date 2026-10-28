export type PortalTarget = Element | string;

export class WCAGUIPortal {
  #content: Element | null;
  #target: Element | null = null;
  #placeholder = document.createComment("wcag-ui-portal");
  #mounted = false;

  /**
   * @param content The element to relocate.
   * @param target  Destination (element or selector). Defaults to document.body.
   */
  constructor(content: Element, target: PortalTarget = document.body) {
    if (!(content instanceof Element)) {
      throw new TypeError("WCAGUIPortal: content must be an Element.");
    }
    this.#content = content;
    this.#target = this.#resolveTarget(target);
  }

  get content(): Element | null {
    return this.#content;
  }

  get target(): Element | null {
    return this.#target;
  }

  get mounted(): boolean {
    return this.#mounted;
  }

  mount(): this {
    if (this.#mounted) return this;
    // Destroyed instance: nothing to move, nothing to dispatch on.
    if (!this.#content || !this.#target) return this;
    // Already sitting in the target (e.g. a reconnection echo triggered this
    // call): mark mounted and stop, so we don't re-append and re-fire the
    // content's connectedCallback — which for a self-portalling custom element
    // would recurse until the stack overflows.
    if (this.#content.parentNode === this.#target) {
      this.#mounted = true;
      return this;
    }
    // Leave a placeholder so we can restore the exact original position later.
    if (this.#content.parentNode) {
      this.#content.parentNode.insertBefore(this.#placeholder, this.#content);
    }
    this.#target.appendChild(this.#content);
    this.#mounted = true;
    this.#content.dispatchEvent(new CustomEvent("wcag-ui-portal-mounted", {
      bubbles: true,
      detail: { content: this.#content, target: this.#target },
    }));
    return this;
  }

  unmount(): this {
    if (!this.#mounted || !this.#content) return this;
    this.#content.dispatchEvent(new CustomEvent("wcag-ui-portal-unmounted", {
      bubbles: true,
      detail: { content: this.#content, target: this.#target },
    }));
    // Restore to the original spot if the placeholder is still in the tree;
    // otherwise the original location no longer exists, so just detach.
    if (this.#placeholder.parentNode) {
      this.#placeholder.parentNode.insertBefore(this.#content, this.#placeholder);
      this.#placeholder.remove();
    } else {
      this.#content.remove();
    }
    this.#mounted = false;
    return this;
  }

  /** Move to a different target without losing the original-position bookmark. */
  retarget(target: PortalTarget): this {
    const next = this.#resolveTarget(target);
    if (this.#content?.contains(next)) {
      console.warn("WCAGUIPortal: target cannot be inside the portaled content.");
      return this;
    }
    if (next === this.#target) return this;
    this.#target = next;
    if (this.#mounted && this.#content) {
      this.#target.appendChild(this.#content);
      this.#content.dispatchEvent(new CustomEvent("wcag-ui-portal-mounted", {
        bubbles: true,
        detail: { content: this.#content, target: this.#target },
      }));
    }
    return this;
  }

  /**
   * Idempotent teardown.
   * @param restore Put the content back at its original position instead of
   *   leaving it detached. Defaults to false.
   */
  destroy({ restore = false }: { restore?: boolean } = {}): void {
    if (restore) {
      this.unmount();
    } else if (this.#mounted && this.#content) {
      this.#content.dispatchEvent(new CustomEvent("wcag-ui-portal-unmounted", {
        bubbles: true,
        detail: { content: this.#content, target: this.#target },
      }));
    }
    this.#placeholder.remove();
    this.#mounted = false;
    this.#content = null;
    this.#target = null;
  }

  #resolveTarget(target: unknown): Element {
    if (target instanceof Element) return target;
    if (typeof target === "string") {
      const selector = target.trim();
      if (selector === "") {
        console.warn("WCAGUIPortal: Empty target selector. Falling back to document.body.");
        return document.body;
      }
      const found = document.querySelector(selector);
      if (found) return found;
      console.warn(`WCAGUIPortal: No element matched "${selector}". Falling back to document.body.`);
      return document.body;
    }
    console.warn(`WCAGUIPortal: Invalid target (${typeof target}). Falling back to document.body.`);
    return document.body;
  }
}
