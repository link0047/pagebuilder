import type { Attachment } from "svelte/attachments";

export type TooltipTriggerOptions = {
  id: () => string;
  setOpen: (value: boolean) => void;
  /** The tooltip element. The pointer can move onto it without closing it. */
  tooltip: () => HTMLElement | null | undefined;
  /** Milliseconds the tooltip waits to close after the pointer leaves. Default 100. */
  closeDelay?: number;
};

/**
 * Makes an element the trigger of a tooltip: opens it on hover and on keyboard focus,
 * closes it on leave and blur, and keeps `aria-describedby` pointing at it.
 *
 * Follows WCAG 1.4.13: the tooltip stays while the pointer is over it, and Escape
 * (handled by `floating`) dismisses it without moving the pointer or focus. Clicking the trigger closes it too.
 * Touch doesn't open it.
 */
export function tooltipTrigger(options: TooltipTriggerOptions): Attachment<HTMLElement> {
  return (anchor) => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let watched: HTMLElement | null = null;

    const cancelClose = () => clearTimeout(timer);
    const open = () => {
      cancelClose();
      watchTooltip();
      options.setOpen(true);
    };
    const closeSoon = () => {
      cancelClose();
      timer = setTimeout(() => options.setOpen(false), options.closeDelay ?? 100);
    };

    // Once the tooltip exists, hovering it counts as hovering the trigger.
    function watchTooltip() {
      const tooltip = options.tooltip();
      if (!tooltip || tooltip === watched) return;
      watched = tooltip;
      tooltip.addEventListener("pointerenter", cancelClose, { signal });
      tooltip.addEventListener("pointerleave", (event) => {
        if (event.pointerType !== "touch") closeSoon();
      }, { signal });
    }

    anchor.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") open();
    }, { signal });

    anchor.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "touch") closeSoon();
    }, { signal });

    // Activating the trigger answers what the tooltip was for, and what it opens (a menu, a popover) would sit under it.
    // It stays closed until the pointer leaves and comes back, or keyboard focus returns.
    anchor.addEventListener("click", () => {
      cancelClose();
      options.setOpen(false);
    }, { signal });

    anchor.addEventListener("focusin", (event) => {
      // Only keyboard focus: a click on a button shouldn't leave a tooltip behind.
      if (event.target instanceof Element && event.target.matches(":focus-visible")) open();
    }, { signal });

    anchor.addEventListener("focusout", (event) => {
      if (event.relatedTarget instanceof Node && anchor.contains(event.relatedTarget)) return;
      cancelClose();
      // Chrome also fires this when the focused trigger is removed from the page, in the middle of Svelte
      // updating it, where changing state throws (state_unsafe_mutation). A microtask runs right after.
      queueMicrotask(() => options.setOpen(false));
    }, { signal });

    // Add this tooltip's id to aria-describedby, keeping whatever else is there.
    $effect(() => {
      const id = options.id();
      const tokens = (anchor.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
      if (!tokens.includes(id)) anchor.setAttribute("aria-describedby", [...tokens, id].join(" "));

      return () => {
        const rest = (anchor.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((token) => token && token !== id);
        if (rest.length) anchor.setAttribute("aria-describedby", rest.join(" "));
        else anchor.removeAttribute("aria-describedby");
      };
    });

    return () => {
      controller.abort();
      cancelClose();
      options.setOpen(false);
    };
  };
}
