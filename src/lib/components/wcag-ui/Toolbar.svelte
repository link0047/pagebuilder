<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import type { HTMLAttributes } from "svelte/elements";
  import { navigation } from "./attachments";
  import { setToolbarContext, type ToolbarOrientation } from "./toolbar-context";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role" | "aria-label"> & {
    /** The toolbar's name, read by screen readers when focus enters it. */
    label: string;
    orientation?: ToolbarOrientation;
    children?: Snippet;
    ref?: HTMLElement;
  };

  let {
    label,
    orientation = "horizontal",
    children,
    ref = $bindable(),
    class: className,
    ...restProps
  }: Props = $props();

  setToolbarContext({
    get orientation() { return orientation; },
  });

  const ITEM = "[data-wcag-ui-toolbar-item]";

  // Disabled items are skipped. An aria-disabled one stays reachable, so people can find out why it is off.
  const items = (container: HTMLElement): HTMLElement[] =>
    Array.from(container.querySelectorAll<HTMLElement>(ITEM)).filter((item) => !item.matches(":disabled") && !item.closest("[inert]"));

  // The item that is the toolbar's one tab stop.
  let current: HTMLElement | null = null;

  function rove(container: HTMLElement, active?: HTMLElement | null): void {
    const all = items(container);
    if (active && all.includes(active)) current = active;
    if (!current || !all.includes(current)) current = all[0] ?? null;
    for (const item of all) item.tabIndex = item === current ? 0 : -1;
  }

  // Keeps the tab stop right at the start and when items are added, removed or disabled.
  const roving: Attachment<HTMLElement> = (container) => {
    rove(container);

    const observer = new MutationObserver(() => rove(container));
    observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "hidden"] });

    // Clicking an item, or arrowing to it, makes it the tab stop.
    const onFocusIn = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement && event.target.matches(ITEM)) rove(container, event.target);
    };
    container.addEventListener("focusin", onFocusIn);

    return () => {
      observer.disconnect();
      container.removeEventListener("focusin", onFocusIn);
    };
  };
</script>

<div
  {...restProps}
  bind:this={ref}
  role="toolbar"
  aria-label={label}
  aria-orientation={orientation}
  class={["wcag-ui-toolbar", orientation === "vertical" && "wcag-ui-toolbar--vertical", className]}
  {@attach roving}
  {@attach navigation({ items, mode: "focus", orientation, wrap: false })}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-toolbar-bg-color: #f6f7f9;
    --wcag-ui-toolbar-border-color: #e3e5e8;
    --wcag-ui-toolbar-gap: .125rem;
    --wcag-ui-toolbar-padding: .25rem;
  }

  /* ── Base ── */
  .wcag-ui-toolbar {
    box-sizing: border-box;
    display: flex;
    flex-flow: row wrap;
    align-items: center;
    gap: var(--wcag-ui-toolbar-gap);
    padding: var(--wcag-ui-toolbar-padding);
    background-color: var(--wcag-ui-toolbar-bg-color);
    border-block-end: 1px solid var(--wcag-ui-toolbar-border-color);
  }

  /* ── Variants ── */
  .wcag-ui-toolbar--vertical {
    flex-flow: column nowrap;
    align-items: stretch;
    border-block-end: none;
    border-inline-end: 1px solid var(--wcag-ui-toolbar-border-color);
  }
</style>
