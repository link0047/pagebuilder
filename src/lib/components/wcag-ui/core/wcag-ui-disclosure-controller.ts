let counter = 0;

const ARIA_ATTRIBUTES = ["aria-haspopup", "aria-controls", "aria-expanded"];

/**
 * Wires a trigger element (the "disclosure") to an overlay host: toggles the
 * overlay on click, keeps aria-expanded in sync, and exposes a helper so the
 * host's outside-click handler can ignore clicks on the trigger.
 *
 * The target can be an HTMLElement or a selector string. Selectors that don't
 * resolve yet (trigger not in the DOM) are retried on attach().
 *
 * This is the version for custom elements. The Svelte components use the
 * Disclosure attachment, which fills the same role.
 */
export class WCAGUIDisclosureController {
  #host: HTMLElement;
  #onToggle: () => void;
  #element: HTMLElement | null = null;
  #selector: string | null = null;
  #expanded = false;
  #abortController: AbortController | null = null;

  constructor(host: HTMLElement, { onToggle }: { onToggle: () => void }) {
    this.#host = host;
    this.#onToggle = onToggle;
  }

  get element(): HTMLElement | null {
    return this.#element;
  }

  /** Replace the disclosure. Pass an HTMLElement, a selector string, or null/undefined to clear it. */
  set(target: HTMLElement | string | null | undefined): void {
    this.detach();
    this.#clearAria();
    this.#element = target instanceof HTMLElement ? target : null;
    this.#selector = typeof target === "string" && target.trim() !== "" ? target.trim() : null;
    this.attach();
  }

  /** (Re)wire the click listener and aria attributes. Call when the host connects; also resolves a pending selector. */
  attach(): void {
    if (!this.#element && this.#selector) {
      this.#element = document.querySelector<HTMLElement>(this.#selector);
      if (!this.#element && this.#host.isConnected) {
        console.warn(`WCAGUIDisclosureController: No element matched "${this.#selector}".`);
      }
    }
    this.#bind();
  }

  /** Remove the click listener but remember the element, so attach() can rewire it. */
  detach(): void {
    this.#abortController?.abort();
    this.#abortController = null;
  }

  /** Reflect the host's open state onto the trigger's aria-expanded. */
  sync(open: boolean): void {
    this.#expanded = Boolean(open);
    this.#element?.setAttribute("aria-expanded", String(this.#expanded));
  }

  /** Whether a click's composed path went through the trigger. */
  includes(path: EventTarget[]): boolean {
    return this.#element ? path.includes(this.#element) : false;
  }

  #bind(): void {
    this.detach();
    const element = this.#element;
    if (!element) return;

    // aria-controls can't reference an id inside the host's shadow root from the
    // light DOM, so point at the host itself.
    if (!this.#host.id) this.#host.id = `wcag-ui-overlay-${counter++}`;

    element.setAttribute("aria-haspopup", "dialog");
    element.setAttribute("aria-controls", this.#host.id);
    element.setAttribute("aria-expanded", String(this.#expanded));

    this.#abortController = new AbortController();
    element.addEventListener("click", () => this.#onToggle(), {
      signal: this.#abortController.signal,
    });
  }

  #clearAria(): void {
    for (const attribute of ARIA_ATTRIBUTES) this.#element?.removeAttribute(attribute);
  }
}
