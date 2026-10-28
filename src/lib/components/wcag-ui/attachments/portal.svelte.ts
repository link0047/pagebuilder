import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import { WCAGUIPortal, type PortalTarget } from "../core/wcag-ui-portal";

/**
 * Moves the element into `target` (default: document.body) for as long as it is mounted.
 * The target is read reactively: if it changes, the element moves again.
 *
 * Keep the element a component's only root node. Svelte removes a component's DOM
 * by walking from its first node to its last, and a moved element would send that
 * walk through the new parent's other children.
 */
export function portal(target?: () => PortalTarget | null | undefined): Attachment<HTMLElement> {
  return (element) => {
    const instance = new WCAGUIPortal(element, untrack(() => target?.()) ?? document.body);
    instance.mount();

    // Not on the first run: the portal was just created with this target.
    let first = true;
    $effect(() => {
      const next = target?.() ?? document.body;
      if (first) {
        first = false;
        return;
      }
      untrack(() => instance.retarget(next));
    });

    return () => {
      // The element is no longer where its component put it, so Svelte may not find it to remove it.
      element.remove();
      instance.destroy();
    };
  };
}
