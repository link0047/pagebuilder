import type { Attachment } from "svelte/attachments";
import { getDeepActiveElement } from "../core/wcag-ui-focus-trap";
import { Typeahead, indexForKey, type Orientation } from "../core/wcag-ui-collection-navigation";

export type NavigationOptions = {
  /** The items that can be moved to, in order. Skip disabled ones. */
  items: (container: HTMLElement) => HTMLElement[];
  /**
   * "focus" moves DOM focus between the items (a menu).
   * "activedescendant" leaves focus on the container and reports the active item (a listbox).
   */
  mode: "focus" | "activedescendant";
  orientation?: Orientation;
  wrap?: boolean;
  typeahead?: boolean;
  /** activedescendant: the id of the active item. */
  current?: () => string | null | undefined;
  /** focus: an item received focus from an arrow, Home or End key. Tabs select it; a tree syncs its focus state. */
  onMove?: (item: HTMLElement) => void;
  /** activedescendant: an item became active. */
  onActivate?: (item: HTMLElement) => void;
  /** activedescendant: Enter or Space on the active item. */
  onSelect?: (item: HTMLElement) => void;
  /** focus: Tab was pressed. A menu closes here and lets the key through. */
  onTab?: (event: KeyboardEvent) => void;
  /** The text typeahead matches against. Defaults to the item's text. */
  label?: (item: HTMLElement) => string;
};

/**
 * Arrow-key, Home/End and typeahead navigation over a collection of items found in
 * the DOM, so items need no registration and always follow document order.
 */
export function navigation(options: NavigationOptions): Attachment<HTMLElement> {
  return (container) => {
    const typeahead = new Typeahead();
    const controller = new AbortController();

    const currentIndex = (items: HTMLElement[]): number => {
      if (options.mode === "focus") {
        const active = getDeepActiveElement();
        const exact = items.findIndex((item) => item === active);
        if (exact >= 0) return exact;
        // Focus is inside an item (a button in a row). Items can nest, and the deepest one comes last.
        for (let i = items.length - 1; i >= 0; i--) if (items[i].contains(active)) return i;
        return -1;
      }
      const id = options.current?.();
      return id ? items.findIndex((item) => item.id === id) : -1;
    };

    const moveTo = (item: HTMLElement | undefined) => {
      if (!item) return;
      if (options.mode === "focus") {
        item.focus();
        options.onMove?.(item);
      } else {
        options.onActivate?.(item);
        item.scrollIntoView?.({ block: "nearest" });
      }
    };

    container.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;

      if (event.key === "Tab") {
        options.onTab?.(event);
        return;
      }

      const items = options.items(container);
      const current = currentIndex(items);

      if (options.mode === "activedescendant" && (event.key === "Enter" || event.key === " ")) {
        const item = items[current];
        if (item) {
          event.preventDefault();
          options.onSelect?.(item);
        }
        return;
      }

      const index = indexForKey(event.key, current, items.length, {
        orientation: options.orientation,
        wrap: options.wrap,
      });
      if (index !== null) {
        event.preventDefault();
        moveTo(items[index]);
        return;
      }

      if (options.typeahead && Typeahead.handles(event)) {
        const labels = items.map((item) => options.label?.(item) ?? item.textContent ?? "");
        const match = typeahead.push(event.key, labels, current);
        if (match >= 0) {
          event.preventDefault();
          moveTo(items[match]);
        }
      }
    }, { signal: controller.signal });

    return () => {
      controller.abort();
      typeahead.clear();
    };
  };
}
