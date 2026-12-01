<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import Backdrop from "./Backdrop.svelte";
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import { modal, useDisclosure, type Disclosure } from "./attachments";

  type Placement = "left" | "right" | "top" | "bottom";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> & {
    header?: Snippet;
    footer?: Snippet;
    controls?: Snippet;
    children?: Snippet;
    title?: string;
    /** The edge of the screen the sheet slides in from. */
    placement?: Placement;
    /** From `createDisclosure()`: the element(s) that open this sheet, and where focus returns. */
    disclosure?: Disclosure;
    initialFocus?: HTMLElement;
    open?: boolean;
    hasBackdrop?: boolean;
    hasCloseButton?: boolean;
    closeLabel?: string;
    closeOnEsc?: boolean;
    closeOnOutsideClick?: boolean;
    ref?: HTMLElement;
  };

  let {
    header,
    footer,
    controls,
    children,
    title,
    placement = "bottom",
    disclosure,
    initialFocus,
    open = $bindable(false),
    hasBackdrop = true,
    hasCloseButton = true,
    closeLabel = "Close",
    closeOnEsc = true,
    closeOnOutsideClick = true,
    ref = $bindable(),
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const uid = $props.id();
  const id = $derived(idProp ?? `wcag-ui-sheet-${uid}`);
  const titleId = $derived(`${id}-title`);
  const contentId = $derived(`${id}-content`);

  const trigger = useDisclosure({
    disclosure: () => disclosure,
    target: {
      id: () => id,
      popup: () => "dialog",
      open: () => open,
      setOpen: (value) => (open = value),
    },
  });

  const attachModal = modal({
    open: () => open,
    surface: () => ref,
    onRequestClose: () => (open = false),
    closeOnEsc: () => closeOnEsc,
    closeOnOutsideClick: () => closeOnOutsideClick,
    initialFocus: () => initialFocus,
    disclosure: () => trigger.disclosure,
  });
</script>

<!-- The host is this component's only root node: modal() moves it to <body>. -->
<div class="wcag-ui-sheet-host" {@attach attachModal}>
  {#if hasBackdrop}
    <Backdrop {open} />
  {/if}
  <div
    class={["wcag-ui-sheet-wrapper", `wcag-ui-sheet-wrapper--placement-${placement}`, open && "wcag-ui-sheet-wrapper--open"]}
    inert={!open}
  >
    <div
      bind:this={ref}
      {id}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title || header ? titleId : undefined}
      aria-describedby={contentId}
      tabindex="-1"
      class={["wcag-ui-sheet", `wcag-ui-sheet--placement-${placement}`, open && "wcag-ui-sheet--open", className]}
      {...restProps}
    >
      {#if controls || hasCloseButton}
        <div class="wcag-ui-sheet__controls">
          {@render controls?.()}
          {#if hasCloseButton}
            <Button shape="circle" variant="ghost" aria-label={closeLabel} onclick={() => (open = false)}>
              <Icon>
                <use href="#close" />
              </Icon>
            </Button>
          {/if}
        </div>
      {/if}
      {#if header || title}
        <header class="wcag-ui-sheet__header">
          {@render header?.()}
          {#if title}
            <span class="wcag-ui-sheet__title" id={titleId}>{title}</span>
          {/if}
        </header>
      {/if}
      <div class="wcag-ui-sheet__content" id={contentId}>
        {@render children?.()}
      </div>
      {#if footer}
        <footer class="wcag-ui-sheet__footer">
          {@render footer()}
        </footer>
      {/if}
    </div>
  </div>
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-sheet-z-index: 519;
    --wcag-ui-sheet-bg-color: #fff;
    --wcag-ui-sheet-border-radius: .75rem;
    --wcag-ui-sheet-box-shadow: 0 6px 12px -2px rgba(50, 50, 93, 0.25), 0 3px 7px -3px rgba(0, 0, 0, 0.3);
    --wcag-ui-sheet-divider-color: #d1d1d1;
    --wcag-ui-sheet-title-color: #212121;
    /* Width of a sheet on the top and bottom edges, and of one on the left and right. */
    --wcag-ui-sheet-max-width: 560px;
    --wcag-ui-sheet-side-width: 22.5rem;
    --wcag-ui-sheet-max-height: 90vh;
    --wcag-ui-sheet-transition-duration: .3s;
  }

  /* ── Base ── */
  .wcag-ui-sheet-host {
    display: contents;
  }

  .wcag-ui-sheet-wrapper {
    position: fixed;
    inset: 0;
    z-index: var(--wcag-ui-sheet-z-index);
    display: flex;
    overflow-y: auto;
    visibility: hidden;
    pointer-events: none;
    transition: visibility 0s linear var(--wcag-ui-sheet-transition-duration);
  }

  .wcag-ui-sheet {
    position: relative;
    box-sizing: border-box;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    background-color: var(--wcag-ui-sheet-bg-color);
    box-shadow: var(--wcag-ui-sheet-box-shadow);
    contain: content;
    min-height: 0;
    will-change: transform;
    transition: transform var(--wcag-ui-sheet-transition-duration) cubic-bezier(0.2, 0, 0.2, 1);
    display: grid;
    grid-template-columns: minmax(0, auto) 1fr minmax(0, auto);
    grid-template-rows: auto minmax(0, 1fr) auto;
    grid-template-areas:
      "header header header"
      "content content content"
      "footer footer footer";
  }

  /* ── Elements ── */
  .wcag-ui-sheet__controls {
    display: flex;
    flex-flow: row nowrap;
    gap: .5rem;
    grid-area: header;
    z-index: 10;
    padding-block: .5rem;
    padding-inline-end: .75rem;
    align-self: center;
    justify-self: end;
  }

  .wcag-ui-sheet__header {
    box-sizing: border-box;
    grid-area: header;
    height: 3.5rem;
    display: flex;
    padding-block: .5rem;
    padding-inline: 1.5rem;
    align-items: center;
  }

  .wcag-ui-sheet__title {
    font-size: 1.25rem;
    font-weight: 500;
    color: var(--wcag-ui-sheet-title-color);
    margin: 0;
    line-height: 1;
  }

  .wcag-ui-sheet__content {
    grid-area: content;
    padding-inline: 1.5rem;
    padding-block: 0;
    overflow-y: auto;
  }

  .wcag-ui-sheet__footer {
    grid-area: footer;
    border-top: 1px solid var(--wcag-ui-sheet-divider-color);
  }

  /* ── Placement ── */
  .wcag-ui-sheet-wrapper--placement-bottom {
    align-items: flex-end;
    justify-content: center;
  }

  .wcag-ui-sheet-wrapper--placement-top {
    align-items: flex-start;
    justify-content: center;
  }

  .wcag-ui-sheet-wrapper--placement-left {
    align-items: stretch;
    justify-content: flex-start;
  }

  .wcag-ui-sheet-wrapper--placement-right {
    align-items: stretch;
    justify-content: flex-end;
  }

  .wcag-ui-sheet--placement-bottom,
  .wcag-ui-sheet--placement-top {
    width: 100%;
    max-width: var(--wcag-ui-sheet-max-width);
    height: fit-content;
    max-height: var(--wcag-ui-sheet-max-height);
  }

  .wcag-ui-sheet--placement-left,
  .wcag-ui-sheet--placement-right {
    width: 100%;
    max-width: var(--wcag-ui-sheet-side-width);
    height: 100%;
  }

  .wcag-ui-sheet--placement-bottom {
    border-start-start-radius: var(--wcag-ui-sheet-border-radius);
    border-start-end-radius: var(--wcag-ui-sheet-border-radius);
    transform: translate3d(0, 100%, 0);
  }

  .wcag-ui-sheet--placement-top {
    border-end-start-radius: var(--wcag-ui-sheet-border-radius);
    border-end-end-radius: var(--wcag-ui-sheet-border-radius);
    transform: translate3d(0, -100%, 0);
  }

  .wcag-ui-sheet--placement-left {
    border-start-end-radius: var(--wcag-ui-sheet-border-radius);
    border-end-end-radius: var(--wcag-ui-sheet-border-radius);
    transform: translate3d(-100%, 0, 0);
  }

  .wcag-ui-sheet--placement-right {
    border-start-start-radius: var(--wcag-ui-sheet-border-radius);
    border-end-start-radius: var(--wcag-ui-sheet-border-radius);
    transform: translate3d(100%, 0, 0);
  }

  /* ── States ── */
  .wcag-ui-sheet-wrapper--open {
    visibility: visible;
    pointer-events: initial;
    transition: visibility 0s linear 0s;
  }

  .wcag-ui-sheet--open {
    transform: translate3d(0, 0, 0);
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-sheet,
    .wcag-ui-sheet-wrapper {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-sheet {
      border: 1px solid CanvasText;
      box-shadow: none;
    }
  }
</style>
