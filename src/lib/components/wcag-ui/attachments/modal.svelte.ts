import type { Attachment } from "svelte/attachments";
import { WCAGUIModalController, type ModalDisclosure } from "../core/wcag-ui-modal-controller";
import type { PortalTarget } from "../core/wcag-ui-portal";
import { MODAL_HOST_ATTRIBUTE } from "../core/wcag-ui-overlay-support";

export type ModalOptions = {
  open: () => boolean;
  /** The role="dialog" element. */
  surface: () => HTMLElement | null | undefined;
  onRequestClose: () => void;
  closeOnEsc?: () => boolean;
  closeOnOutsideClick?: () => boolean;
  initialFocus?: () => HTMLElement | null | undefined;
  disclosure?: () => ModalDisclosure | null | undefined;
  /** Defaults to document.body. Return null to leave the host where it is. */
  portalTarget?: () => PortalTarget | null;
};

/**
 * Makes an element a modal host: portals it, and while `open` is true inerts the
 * rest of the page, locks scroll, traps focus, answers Esc and outside clicks (as
 * part of the modal stack), and returns focus on close.
 *
 * The host contains the backdrop and the dialog surface. It must be the only root
 * node of its component (see `portal`).
 *
 * Options are read lazily, so nothing here re-runs the attachment when they change.
 */
export function modal(options: ModalOptions): Attachment<HTMLElement> {
  return (host) => {
    host.setAttribute(MODAL_HOST_ATTRIBUTE, "");

    // Read each time rather than captured, so the disclosure can arrive after the modal.
    const disclosure: ModalDisclosure = {
      get element() {
        return options.disclosure?.()?.element ?? null;
      },
      includes: (path) => options.disclosure?.()?.includes(path) ?? false,
      sync: (open) => options.disclosure?.()?.sync?.(open),
    };

    const controller = new WCAGUIModalController(host, {
      surface: () => options.surface() ?? host,
      roots: () => [options.surface()],
      onRequestClose: options.onRequestClose,
      closeOnEsc: options.closeOnEsc,
      closeOnOutsideClick: options.closeOnOutsideClick,
      initialFocus: options.initialFocus,
      portalTarget: () => (options.portalTarget ? options.portalTarget() : document.body),
      disclosure,
      // The dialog fades in via `visibility`, so give it a frame before focusing.
      deferFocus: true,
    });

    controller.connect();

    $effect(() => {
      if (options.open()) controller.activate();
      else controller.deactivate();
    });

    return () => {
      controller.deactivate();
      controller.disconnect(true);
      // Moved to <body>, so Svelte may not find it to remove it.
      host.remove();
    };
  };
}
