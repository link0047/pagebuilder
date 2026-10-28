import { WCAGUIPortal, type PortalTarget } from "./wcag-ui-portal";
import { WCAGUIFocusTrap, getDeepActiveElement } from "./wcag-ui-focus-trap";
import { WCAGUIInertScope } from "./wcag-ui-inert-scope";
import { WCAGUIScrollLock } from "./wcag-ui-scroll-lock";
import { WCAGUIModalStack, type WCAGUIModalEntry } from "./wcag-ui-modal-stack";
import { FLOATING_ATTRIBUTE } from "./wcag-ui-overlay-support";

/** What the modal needs to know about its trigger. WCAGUIDisclosureController and the Svelte Disclosure both fit. */
export type ModalDisclosure = {
  readonly element: HTMLElement | null;
  includes(path: EventTarget[]): boolean;
  sync?(open: boolean): void;
};

export type ModalControllerOptions = {
  /** The role="dialog" element; focus fallback, and "inside" for outside clicks. */
  surface: () => HTMLElement;
  /** Elements to search for focusable content, in tab order. */
  roots: () => Array<Element | null | undefined>;
  /** Called when Esc or an outside click asks the modal to close. */
  onRequestClose: () => void;
  /** Where to relocate the host. Return null to skip portaling. */
  portalTarget?: () => PortalTarget | null;
  initialFocus?: () => HTMLElement | null | undefined;
  /** Defaults to true. */
  closeOnEsc?: () => boolean;
  /** Defaults to true. */
  closeOnOutsideClick?: () => boolean;
  disclosure?: ModalDisclosure;
  /** Wait a frame before the initial focus. */
  deferFocus?: boolean;
};

/**
 * Coordinates the behaviors every modal overlay shares: portal, inert
 * background, scroll lock, focus trap, return focus, and the modal stack
 * (Esc / outside click). The host keeps ownership of its open state, template,
 * CSS and events; it just calls connect/disconnect and activate/deactivate.
 *
 * activate() and deactivate() are idempotent, so the host can call them from
 * wherever it syncs its open state without double-applying anything.
 */
export class WCAGUIModalController {
  #host: HTMLElement;
  #options: ModalControllerOptions;
  #trap: WCAGUIFocusTrap;
  #inert = new WCAGUIInertScope();
  #entry: WCAGUIModalEntry;
  #portal: WCAGUIPortal | null = null;
  #connected = false;
  #active = false;
  #scrollLocked = false;
  #returnTarget: Element | null = null;

  constructor(host: HTMLElement, options: ModalControllerOptions) {
    this.#host = host;
    this.#options = options;
    this.#trap = new WCAGUIFocusTrap({ roots: options.roots, surface: options.surface });
    this.#entry = {
      host,
      // The surface, the trigger, and any floating element (menu, popover) that was
      // portaled into this modal's host all count as "inside" an outside click.
      isInside: (path) =>
        path.includes(this.#options.surface()) ||
        (this.#options.disclosure?.includes(path) ?? false) ||
        path.some((node) => node instanceof Element && node.hasAttribute(FLOATING_ATTRIBUTE) && this.#host.contains(node)),
      allowsEsc: () => this.#options.closeOnEsc?.() ?? true,
      allowsOutsideClick: () => this.#options.closeOnOutsideClick?.() ?? true,
      requestClose: () => this.#options.onRequestClose(),
      handleTab: (event) => this.#trap.handleTab(event),
    };
  }

  /**
   * True once connect() has run. The host's connectedCallback should bail when
   * this is true: moving the host into the portal target re-fires it.
   */
  get connected(): boolean {
    return this.#connected;
  }

  get active(): boolean {
    return this.#active;
  }

  /** The element that had focus when the modal last opened. */
  get returnTarget(): Element | null {
    return this.#returnTarget;
  }

  connect(): void {
    if (this.#connected) return;
    // Set before mounting: appendChild fires connectedCallback re-entrantly.
    this.#connected = true;
    WCAGUIModalStack.register(this.#host);

    const target = this.#options.portalTarget?.() ?? null;
    if (target) {
      this.#portal = new WCAGUIPortal(this.#host, target);
      this.#portal.mount();
    }
  }

  /**
   * @param force Tear down even if the host is still connected. A framework that
   *   owns the host's lifecycle knows it is going away; a custom element doesn't,
   *   because moving into the portal target fires disconnectedCallback too.
   */
  disconnect(force = false): void {
    // The portal's move also fires disconnectedCallback but leaves the host
    // connected. Only tear down on a genuine removal from the document.
    if (!force && this.#host.isConnected) return;

    this.#active = false;
    WCAGUIModalStack.remove(this.#entry);
    this.#release();

    this.#portal?.destroy({ restore: false });
    this.#portal = null;
    WCAGUIModalStack.unregister(this.#host);
    this.#connected = false;
  }

  activate(): void {
    if (this.#active || !this.#connected) return;
    this.#active = true;

    // Capture BEFORE anything moves focus.
    this.#returnTarget = getDeepActiveElement();

    WCAGUIModalStack.push(this.#entry);
    this.#inert.apply(this.#host, { skip: (el) => WCAGUIModalStack.isIdleHost(el) });
    WCAGUIScrollLock.lock();
    this.#scrollLocked = true;
    this.#options.disclosure?.sync?.(true);

    this.#focusInitial();
  }

  deactivate(): void {
    if (!this.#active) return;
    this.#active = false;

    WCAGUIModalStack.remove(this.#entry);
    // Release inert BEFORE returning focus: inert elements can't take focus.
    this.#release();
    this.#options.disclosure?.sync?.(false);

    const target = this.#getReturnFocusTarget();
    if (target) {
      target.focus();
    } else {
      // Nothing valid to return to; land on the body rather than stranding
      // focus inside the closing modal.
      document.body?.focus?.();
    }
    this.#returnTarget = null;
  }

  #release(): void {
    this.#inert.release();
    if (this.#scrollLocked) {
      WCAGUIScrollLock.unlock();
      this.#scrollLocked = false;
    }
  }

  // Whatever had focus when the modal opened (covers modals opened by some
  // other control), falling back to the disclosure (covers browsers that don't
  // focus buttons on click).
  #getReturnFocusTarget(): HTMLElement | null {
    const candidates = [this.#returnTarget, this.#options.disclosure?.element];
    const found = candidates.find(
      (el) => el && el !== document.body && el.isConnected && typeof (el as HTMLElement).focus === "function",
    );
    return (found as HTMLElement | undefined) ?? null;
  }

  #focusInitial(): void {
    const surface = this.#options.surface();

    const start = () => {
      if (!this.#active) return;

      const pending = this.#trap.pendingDefinitions();
      if (pending.length) {
        // Put focus inside the modal now, then upgrade it to the first real
        // focusable once slotted custom elements have rendered.
        surface.focus({ preventScroll: true });
        Promise.all(pending).then(() => {
          if (this.#active && getDeepActiveElement() === surface) {
            this.#trap.focusInitial(this.#options.initialFocus?.());
          }
        });
        return;
      }

      this.#trap.focusInitial(this.#options.initialFocus?.());
    };

    if (this.#options.deferFocus) {
      requestAnimationFrame(start);
    } else {
      start();
    }
  }
}
