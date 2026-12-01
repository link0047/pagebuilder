<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import Backdrop from "./Backdrop.svelte";
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import { modal, useDisclosure, type Disclosure } from "./attachments";

  type Variant = "default" | "fullscreen" | "lightbox";
  type Size = "sm" | "md" | "lg" | "xl";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> & {
    header?: Snippet;
    footer?: Snippet;
    controls?: Snippet;
    children?: Snippet;
    title?: string;
    /** From `createDisclosure()`: the element(s) that open this dialog, and where focus returns. */
    disclosure?: Disclosure;
    initialFocus?: HTMLElement;
    open?: boolean;
    hasBackdrop?: boolean;
    hasCloseButton?: boolean;
    closeLabel?: string;
    closeOnEsc?: boolean;
    closeOnOutsideClick?: boolean;
    size?: Size;
    variant?: Variant;
    ref?: HTMLElement;
  };

  let {
    header,
    footer,
    controls,
    children,
    title,
    disclosure,
    initialFocus,
    open = $bindable(false),
    hasBackdrop = true,
    hasCloseButton = true,
    closeLabel = "Close",
    closeOnEsc = true,
    closeOnOutsideClick = true,
    size = "md",
    variant = "default",
    ref = $bindable(),
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const uid = $props.id();
  const id = $derived(idProp ?? `wcag-ui-dialog-${uid}`);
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
<div class="wcag-ui-dialog-host" {@attach attachModal}>
  {#if hasBackdrop}
    <Backdrop {open} />
  {/if}
  <div class="wcag-ui-dialog-wrapper" class:wcag-ui-dialog-wrapper--open={open} inert={!open}>
    <div
      bind:this={ref}
      {id}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title || header ? titleId : undefined}
      aria-describedby={contentId}
      tabindex="-1"
      class={[
        "wcag-ui-dialog",
        open && "wcag-ui-dialog--open",
        variant === "fullscreen" && "wcag-ui-dialog--fullscreen",
        variant === "lightbox" && "wcag-ui-dialog--lightbox",
        size !== "md" && `wcag-ui-dialog--size-${size}`,
        className,
      ]}
      {...restProps}
    >
      {#if controls || hasCloseButton}
        <div class="wcag-ui-dialog__controls">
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
        <header class="wcag-ui-dialog__header">
          {@render header?.()}
          {#if title}
            <span class="wcag-ui-dialog__title" id={titleId}>{title}</span>
          {/if}
        </header>
      {/if}
      <div class="wcag-ui-dialog__content" id={contentId}>
        {@render children?.()}
      </div>
      {#if footer}
        <footer class="wcag-ui-dialog__footer">
          {@render footer()}
        </footer>
      {/if}
    </div>
  </div>
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-dialog-z-index: 519;
    --wcag-ui-dialog-bg-color: #fff;
    --wcag-ui-dialog-border-radius: .75rem;
    --wcag-ui-dialog-box-shadow: 0 6px 12px -2px rgba(50, 50, 93, 0.25), 0 3px 7px -3px rgba(0, 0, 0, 0.3);
    --wcag-ui-dialog-divider-color: #d1d1d1;
    --wcag-ui-dialog-title-color: #212121;
    --wcag-ui-dialog-max-width: 560px;
    --wcag-ui-dialog-transition-duration: .25s;
  }

  /* ── Base ── */
  .wcag-ui-dialog-host {
    display: contents;
  }

  .wcag-ui-dialog-wrapper {
    position: fixed;
    inset: 0;
    z-index: var(--wcag-ui-dialog-z-index);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow-y: auto;
    visibility: hidden;
    pointer-events: none;
    transition: visibility 0s linear var(--wcag-ui-dialog-transition-duration);
  }

  .wcag-ui-dialog {
    position: relative;
    box-sizing: border-box;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    background-color: var(--wcag-ui-dialog-bg-color);
    box-shadow: var(--wcag-ui-dialog-box-shadow);
    border-radius: var(--wcag-ui-dialog-border-radius);
    contain: content;
    height: fit-content;
    min-height: 0;
    width: 100%;
    max-width: var(--wcag-ui-dialog-max-width);
    opacity: 0;
    transform: scale(0.95);
    will-change: opacity, transform;
    transition:
      opacity var(--wcag-ui-dialog-transition-duration) ease-in-out,
      transform var(--wcag-ui-dialog-transition-duration) cubic-bezier(0.2, 0, 0.2, 1);
    display: grid;
    grid-template-columns: minmax(0, auto) 1fr minmax(0, auto);
    grid-template-areas:
      "header header header"
      "content content content"
      "footer footer footer";
  }

  /* ── Elements ── */
  .wcag-ui-dialog__controls {
    display: flex;
    flex-flow: row nowrap;
    gap: .5rem;
    grid-area: header;
    z-index: 10;
    padding-inline-end: .75rem;
    align-self: center;
    justify-self: end;
  }

  .wcag-ui-dialog__header {
    grid-area: header;
    height: 4rem;
    display: flex;
    padding-inline: 1.5rem;
    align-items: center;
    border-bottom: 1px solid var(--wcag-ui-dialog-divider-color);
  }

  .wcag-ui-dialog__title {
    font-size: 1.25rem;
    font-weight: 500;
    color: var(--wcag-ui-dialog-title-color);
    margin: 0;
    line-height: 1;
  }

  .wcag-ui-dialog__content,
  .wcag-ui-dialog__footer {
    padding-inline: 1.5rem;
    padding-block: 1rem;
  }

  .wcag-ui-dialog__content {
    grid-area: content;
  }

  .wcag-ui-dialog__footer {
    grid-area: footer;
    border-top: 1px solid var(--wcag-ui-dialog-divider-color);
  }

  /* ── Variants ── */
  .wcag-ui-dialog--fullscreen {
    width: 100vw;
    height: 100vh;
    max-width: 100vw;
    max-height: 100vh;
    box-shadow: none;
    border-radius: 0;
  }

  .wcag-ui-dialog--lightbox {
    width: calc(100vw - 1rem);
    max-width: 1400px;
    min-height: 400px;
    height: 80vh;
  }

  /* ── Sizes ── */
  .wcag-ui-dialog--size-sm {
    --wcag-ui-dialog-max-width: 280px;
  }

  .wcag-ui-dialog--size-lg {
    --wcag-ui-dialog-max-width: 840px;
  }

  .wcag-ui-dialog--size-xl {
    --wcag-ui-dialog-max-width: 1120px;
  }

  /* ── States ── */
  .wcag-ui-dialog-wrapper--open {
    visibility: visible;
    pointer-events: initial;
    transition: visibility 0s linear 0s;
  }

  .wcag-ui-dialog--open {
    opacity: 1;
    transform: scale(1);
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-dialog,
    .wcag-ui-dialog-wrapper {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-dialog {
      border: 1px solid CanvasText;
      box-shadow: none;
    }
  }
</style>
