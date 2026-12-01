<script lang="ts">
  import { tick, type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { floating, navigation, useDisclosure, type Disclosure } from "./attachments";
  import { parsePlacement, type OverlayStrategy, type Placement } from "./core";
  import { MenuState, getMenuState, setMenuState } from "./menu-state.svelte";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: Snippet;
    /** From `createDisclosure()`. Its trigger toggles the menu and is what it anchors to. */
    disclosure?: Disclosure;
    /** Without a `disclosure`: an element that toggles the menu and is what it anchors to. */
    anchor?: HTMLElement | null;
    /** Pixels between the anchor and the menu. */
    gap?: number;
    open?: boolean;
    placement?: Placement;
    /** "portal" skips the Popover API and portals the menu instead. For testing the fallback. */
    strategy?: OverlayStrategy;
    /** Close the menu when an item is chosen. An item can override this. */
    closeOnSelect?: boolean;
    /** Names the menu. Without one, the trigger names it. */
    label?: string;
    /** Move focus into the menu when it opens. A submenu opened by hover turns this off. */
    autoFocus?: boolean;
    ref?: HTMLElement;
  };

  let {
    children,
    disclosure,
    anchor = null,
    gap = 8,
    open = $bindable(false),
    placement: rawPlacement = "bottom-start",
    strategy,
    closeOnSelect = true,
    label,
    autoFocus = true,
    ref = $bindable(),
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const uid = $props.id();
  const id = $derived(idProp ?? `wcag-ui-menu-${uid}`);
  const placement = $derived(parsePlacement(rawPlacement));

  let labelledBy = $state<string | undefined>();

  const trigger = useDisclosure({
    disclosure: () => disclosure,
    anchor: () => anchor,
    target: {
      id: () => id,
      popup: () => "menu",
      open: () => open,
      setOpen: (value) => (open = value),
    },
  });

  // Set when this menu sits inside another menu's item: it is a submenu.
  const parentMenu = getMenuState();

  const menuState = setMenuState(new MenuState({
    parent: parentMenu,
    open: () => open,
    setOpen: (value) => (open = value),
    closeOnSelect: () => closeOnSelect,
    focusTrigger: () => trigger.anchor?.focus(),
  }));

  $effect(() => () => menuState.destroy());

  // The trigger names the menu, so it needs an id to point at.
  $effect(() => {
    const element = trigger.anchor;
    if (element && !element.id) element.id = `${id}-trigger`;
    labelledBy = element?.id || undefined;
  });

  // Only this menu's own items. A submenu sits inside its parent's element, so its items are skipped.
  const items = (container: HTMLElement) =>
    Array.from(container.querySelectorAll<HTMLElement>("[role^='menuitem']:not([aria-disabled='true'])"))
      .filter((item) => item.closest("[role='menu']") === container);

  // Opening moves focus into the menu: to the first item, or the last after ArrowUp on the trigger.
  $effect(() => {
    if (!open) return;
    const edge = trigger.disclosure.takeOpenEdge();
    if (!autoFocus) return;

    tick().then(() => requestAnimationFrame(() => {
      if (!open || !ref) return;
      const all = items(ref);
      (edge === "last" ? all[all.length - 1] : all[0] ?? ref)?.focus();
    }));
  });

  const attachFloating = floating({
    open: () => open,
    setOpen: (value) => (open = value),
    anchor: () => trigger.anchor,
    placement: () => placement,
    gap: () => gap,
    strategy: () => strategy,
    isTrigger: (path) => trigger.disclosure.includes(path),
  });

  const attachNavigation = navigation({
    mode: "focus",
    items,
    typeahead: true,
    // Tab leaves the menu: close it and let the key move focus on.
    onTab: () => menuState.close(false),
    label: (item) => item.querySelector(".wcag-ui-menuitem__content")?.textContent ?? item.textContent ?? "",
  });
</script>

<div
  bind:this={ref}
  {id}
  role="menu"
  tabindex="-1"
  aria-label={label}
  aria-labelledby={label ? undefined : labelledBy}
  class={["wcag-ui-menu", className]}
  data-open={open || undefined}
  {@attach attachFloating}
  {@attach attachNavigation}
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-menu-z-index: 999;
    --wcag-ui-menu-bg-color: #fff;
    --wcag-ui-menu-border-radius: .25rem;
    --wcag-ui-menu-border-width: 0;
    --wcag-ui-menu-border-style: solid;
    --wcag-ui-menu-border-color: transparent;
    --wcag-ui-menu-padding-block: .25rem;
    --wcag-ui-menu-padding-inline: 0;
    --wcag-ui-menu-min-width: 8rem;
    --wcag-ui-menu-max-width: 37.5rem;
    --wcag-ui-menu-max-height: 70vh;
    --wcag-ui-menu-box-shadow: 0px 8px 10px 1px rgba(0,0,0,0.14), 0px 3px 14px 2px rgba(0,0,0,0.12), 0px 5px 5px -3px rgba(0,0,0,0.2);
  }

  /* ── Base ── */
  .wcag-ui-menu {
    /* floating() positions it: by CSS anchor positioning, or with a transform. */
    position: fixed;
    inset: 0 auto auto 0;
    margin: 0;
    z-index: var(--wcag-ui-menu-z-index);
    box-sizing: border-box;
    padding-block: var(--wcag-ui-menu-padding-block);
    padding-inline: var(--wcag-ui-menu-padding-inline);
    min-width: var(--wcag-ui-menu-min-width);
    width: max-content;
    max-width: var(--wcag-ui-menu-max-width);
    max-height: var(--wcag-ui-menu-max-height);
    overflow: hidden auto;
    border: var(--wcag-ui-menu-border-width) var(--wcag-ui-menu-border-style) var(--wcag-ui-menu-border-color);
    border-radius: var(--wcag-ui-menu-border-radius);
    background-color: var(--wcag-ui-menu-bg-color);
    box-shadow: var(--wcag-ui-menu-box-shadow);
    overflow-wrap: break-word;
    word-break: keep-all;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    will-change: transform, opacity;
    transition: opacity .12s ease-out;
  }

  .wcag-ui-menu:focus {
    outline: none;
  }

  /* ── States ── */
  .wcag-ui-menu[data-open] {
    opacity: 1;
    visibility: visible;
    pointer-events: initial;
  }

  @starting-style {
    .wcag-ui-menu[data-open] {
      opacity: 0;
    }
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-menu {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-menu {
      border: 1px solid CanvasText;
      box-shadow: none;
    }
  }
</style>
