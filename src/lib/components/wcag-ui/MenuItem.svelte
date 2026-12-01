<script lang="ts">
  import type { Attachment } from "svelte/attachments";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import Menu from "./Menu.svelte";
  import { getMenuState } from "./menu-state.svelte";

  type MenuKind = "menuitem" | "menuitemcheckbox" | "menuitemradio";
  type Size = "xs" | "sm" | "md" | "lg" | "xl";
  type ButtonType = "button" | "submit" | "reset";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children" | "onclick"> & {
    children?: Snippet;
    onclick?: (event: MouseEvent) => void;
    checked?: boolean;
    disabled?: boolean;
    type?: ButtonType;
    href?: string;
    kind?: MenuKind;
    size?: Size;
    as?: "button" | "a";
    shortcut?: string;
    /** A smaller line under the label that says what the item does. */
    description?: string;
    /** Overrides the menu's `closeOnSelect` for this item. */
    closeOnSelect?: boolean;
    leading?: Snippet;
    trailing?: Snippet;
    /**
     * Makes this item open a submenu. The snippet holds the submenu's MenuItems.
     * The item then opens it instead of acting, so it takes no `onclick` action of its own.
     */
    submenu?: Snippet;
    /** Pixels between the menu and its submenu. */
    submenuGap?: number;
  };

  // Hover opens a submenu after a short delay, and leaving closes it after a longer one,
  // so the pointer can cross the gap to the submenu without it closing.
  const HOVER_OPEN_DELAY_MS = 120;
  const HOVER_CLOSE_DELAY_MS = 300;

  let {
    as = "button",
    size = "md",
    kind = "menuitem",
    type = "button",
    checked = $bindable(false),
    disabled = false,
    closeOnSelect,
    children,
    onclick,
    shortcut,
    description,
    leading,
    trailing,
    submenu,
    submenuGap = 4,
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const uid = $props.id();
  const id = $derived(idProp ?? `wcag-ui-menuitem-${uid}`);
  const menu = getMenuState();

  let submenuOpen = $state(false);
  let submenuFocus = $state(true);
  let anchor = $state<HTMLElement | null>(null);
  let wrapper = $state<HTMLElement | null>(null);
  let itemElement = $state<HTMLElement | null>(null);
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;

  const hasSubmenu = $derived(!!submenu);

  // Closing the parent menu closes the submenu with it.
  $effect(() => {
    if (menu && !menu.isOpen) submenuOpen = false;
  });

  $effect(() => () => clearTimeout(hoverTimer));

  // The row can be narrower than its menu (the menu may have inline padding), and the submenu has to open
  // past the menu's edge, not the row's. So the anchor is stretched sideways to the menu's edges.
  function fitAnchor() {
    const menuElement = wrapper?.closest<HTMLElement>("[role='menu']");
    if (!wrapper || !anchor || !menuElement) return;

    const row = wrapper.getBoundingClientRect();
    const box = menuElement.getBoundingClientRect();
    anchor.style.left = `${box.left - row.left}px`;
    anchor.style.right = `${row.right - box.right}px`;
  }

  function openSubmenu(focus: boolean) {
    if (disabled) return;
    clearTimeout(hoverTimer);
    fitAnchor();
    submenuFocus = focus;
    submenuOpen = true;
  }

  function closeSubmenu(returnFocus: boolean) {
    clearTimeout(hoverTimer);
    submenuOpen = false;
    if (returnFocus) itemElement?.focus();
  }

  function handlePointerEnter(event: PointerEvent) {
    if (disabled || event.pointerType === "touch") return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => openSubmenu(false), HOVER_OPEN_DELAY_MS);
  }

  function handlePointerLeave(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    clearTimeout(hoverTimer);
    if (submenuOpen) hoverTimer = setTimeout(() => closeSubmenu(false), HOVER_CLOSE_DELAY_MS);
  }

  function handleClick(event: MouseEvent) {
    if (disabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (hasSubmenu) {
      onclick?.(event);
      openSubmenu(true);
      return;
    }

    if (kind === "menuitemcheckbox") checked = !checked;
    else if (kind === "menuitemradio") checked = true;

    onclick?.(event);
    if (closeOnSelect ?? menu?.closeOnSelect ?? true) menu?.closeAll();
  }

  const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl";

  // A link answers Enter on its own but not Space, which every menu item should.
  function handleKeydown(event: KeyboardEvent) {
    if (as === "a" && event.key === " ") {
      event.preventDefault();
      (event.currentTarget as HTMLElement).click();
      return;
    }

    // The arrow that points toward where the submenu opens.
    const forward = isRtl(event.currentTarget as Element) ? "ArrowLeft" : "ArrowRight";
    if (hasSubmenu && event.key === forward) {
      event.preventDefault();
      event.stopPropagation();
      openSubmenu(true);
    }
  }

  // Keys the submenu handles for itself must not also reach the parent menu's own handling,
  // which would move focus in the parent at the same time. Tab is left alone so it closes the stack.
  const ownKeys: Attachment<HTMLElement> = (node) => {
    function handle(event: KeyboardEvent) {
      const back = isRtl(node) ? "ArrowRight" : "ArrowLeft";

      if (event.key === back || event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeSubmenu(true);
        return;
      }

      const navigation = ["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key);
      const typeahead = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
      if (navigation || typeahead) event.stopPropagation();
    }

    node.addEventListener("keydown", handle);
    return () => node.removeEventListener("keydown", handle);
  };
</script>

{#snippet item()}
  <svelte:element
    this={as}
    bind:this={itemElement}
    {id}
    role={kind}
    type={as === "button" ? type : undefined}
    aria-checked={kind !== "menuitem" ? checked : undefined}
    aria-disabled={disabled || undefined}
    aria-haspopup={hasSubmenu ? "menu" : undefined}
    aria-expanded={hasSubmenu ? submenuOpen : undefined}
    class={[
      "wcag-ui-menuitem",
      kind === "menuitemradio" && "wcag-ui-menuitem--radio",
      kind === "menuitemcheckbox" && "wcag-ui-menuitem--checkbox",
      hasSubmenu && "wcag-ui-menuitem--has-submenu",
      size !== "md" && `wcag-ui-menuitem--size-${size}`,
      className,
    ]}
    tabindex="-1"
    disabled={as === "button" ? disabled : undefined}
    onclick={handleClick}
    onkeydown={handleKeydown}
    {...restProps}
  >
    {#if leading}
      <span class="wcag-ui-menuitem__leading">
        {@render leading()}
      </span>
    {/if}

    <span class="wcag-ui-menuitem__content">
      {@render children?.()}
      {#if description}
        <span class="wcag-ui-menuitem__description">{description}</span>
      {/if}
    </span>

    {#if shortcut}
      <span class="wcag-ui-menuitem__shortcut">
        {shortcut}
      </span>
    {/if}

    {#if trailing}
      <span class="wcag-ui-menuitem__trailing">
        {@render trailing()}
      </span>
    {/if}

    {#if hasSubmenu}
      <span class="wcag-ui-menuitem__submenu-indicator" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z" /></svg>
      </span>
    {/if}
  </svelte:element>
{/snippet}

{#if submenu}
  <!-- The submenu is a child of this wrapper so the pointer moving into it is still "inside" the item. -->
  <div
    role="none"
    bind:this={wrapper}
    class="wcag-ui-menuitem-wrapper"
    onpointerenter={handlePointerEnter}
    onpointerleave={handlePointerLeave}
  >
    {@render item()}
    <!-- Anchors the submenu to the row. It is inert, so the item itself never toggles the menu twice. -->
    <span bind:this={anchor} class="wcag-ui-menuitem__anchor" aria-hidden="true"></span>
    <Menu
      {anchor}
      bind:open={submenuOpen}
      autoFocus={submenuFocus}
      placement="right-start"
      gap={submenuGap}
      aria-labelledby={id}
      {@attach ownKeys}
    >
      {@render submenu()}
    </Menu>
  </div>
{:else}
  {@render item()}
{/if}

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-menuitem-disabled-opacity: 0.5;
    --wcag-ui-menuitem-disabled-cursor: not-allowed;
    --wcag-ui-menuitem-height: 2rem;
    --wcag-ui-menuitem-border-radius: 0;
    --wcag-ui-menuitem-padding-inline: 1rem;
    --wcag-ui-menuitem-font-size: 1rem;
    --wcag-ui-menuitem-bg-color: #fff;
    --wcag-ui-menuitem-hover-bg-color: #f2f2f2;
    --wcag-ui-menuitem-color: #212121;
    --wcag-ui-menuitem-shortcut-color: #5f5f5f;
    --wcag-ui-menuitem-focus-color: #0062d1;
  }

  /* ── Base ── */
  .wcag-ui-menuitem {
    box-sizing: border-box;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 1ch;
    height: var(--wcag-ui-menuitem-height);
    padding-inline: var(--wcag-ui-menuitem-padding-inline);
    border: none;
    border-radius: var(--wcag-ui-menuitem-border-radius);
    appearance: none;
    background-color: var(--wcag-ui-menuitem-bg-color);
    color: var(--wcag-ui-menuitem-color);
    font-family: inherit;
    font-size: var(--wcag-ui-menuitem-font-size);
    text-align: start;
    text-decoration: none;
    white-space: normal;
    word-break: break-word;
    user-select: none;
    cursor: pointer;
  }

  /* ── Elements ── */
  .wcag-ui-menuitem__content {
    flex: 1;
    min-width: 0;
  }

  .wcag-ui-menuitem__description {
    display: block;
    margin-block-start: .125rem;
    font-size: .8125em;
    line-height: 1.3;
    color: var(--wcag-ui-menuitem-shortcut-color);
  }

  .wcag-ui-menuitem__leading,
  .wcag-ui-menuitem__trailing {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
  }

  .wcag-ui-menuitem__shortcut {
    flex-shrink: 0;
    margin-inline-start: 1.5rem;
    font-size: .875em;
    color: var(--wcag-ui-menuitem-shortcut-color);
  }

  .wcag-ui-menuitem-wrapper {
    position: relative;
  }

  /* left and right are set from the menu's edges when the submenu opens */
  .wcag-ui-menuitem__anchor {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    right: 0;
    pointer-events: none;
  }

  .wcag-ui-menuitem__submenu-indicator {
    display: inline-flex;
    flex-shrink: 0;
    margin-inline-start: .5rem;
  }

  .wcag-ui-menuitem__submenu-indicator svg {
    width: 1.25em;
    height: 1.25em;
    fill: currentcolor;
  }

  .wcag-ui-menuitem__submenu-indicator:dir(rtl) svg {
    transform: scaleX(-1);
  }

  /* ── Variants ── */
  .wcag-ui-menuitem--checkbox::before,
  .wcag-ui-menuitem--radio::before {
    content: "";
    display: inline-block;
    width: 1em;
    flex-shrink: 0;
    text-align: center;
  }

  .wcag-ui-menuitem--checkbox[aria-checked="true"]::before {
    content: "✓";
  }

  .wcag-ui-menuitem--radio[aria-checked="true"]::before {
    content: "●";
    font-size: .6em;
  }

  /* ── Sizes ── */
  .wcag-ui-menuitem--size-xs {
    --wcag-ui-menuitem-height: 1.5rem;
    --wcag-ui-menuitem-padding-inline: .5rem;
    --wcag-ui-menuitem-font-size: .75rem;
  }

  .wcag-ui-menuitem--size-sm {
    --wcag-ui-menuitem-height: 1.75rem;
    --wcag-ui-menuitem-padding-inline: .75rem;
    --wcag-ui-menuitem-font-size: .875rem;
  }

  .wcag-ui-menuitem--size-lg {
    --wcag-ui-menuitem-height: 2.5rem;
    --wcag-ui-menuitem-padding-inline: 1.25rem;
    --wcag-ui-menuitem-font-size: 1.125rem;
  }

  .wcag-ui-menuitem--size-xl {
    --wcag-ui-menuitem-height: 3rem;
    --wcag-ui-menuitem-padding-inline: 1.5rem;
    --wcag-ui-menuitem-font-size: 1.25rem;
  }

  /* ── States ── */
  .wcag-ui-menuitem:hover,
  .wcag-ui-menuitem:focus-visible,
  .wcag-ui-menuitem--has-submenu[aria-expanded="true"] {
    background-color: var(--wcag-ui-menuitem-hover-bg-color);
  }

  .wcag-ui-menuitem:focus-visible {
    outline: 2px solid var(--wcag-ui-menuitem-focus-color);
    outline-offset: -2px;
  }

  .wcag-ui-menuitem[aria-disabled="true"] {
    opacity: var(--wcag-ui-menuitem-disabled-opacity);
    cursor: var(--wcag-ui-menuitem-disabled-cursor);
  }

  .wcag-ui-menuitem[aria-disabled="true"]:hover {
    background-color: var(--wcag-ui-menuitem-bg-color);
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .wcag-ui-menuitem:focus-visible {
      outline-color: Highlight;
    }

    .wcag-ui-menuitem[aria-disabled="true"] {
      color: GrayText;
      opacity: 1;
    }
  }
</style>
