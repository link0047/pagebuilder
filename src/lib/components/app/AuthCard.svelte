<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children" | "title"> & {
    icon?: Snippet;
    children: Snippet;
    footer?: Snippet;
    title?: string;
    subtitle?: string;
  };

  const id = $props.id();

  let {
    icon,
    children,
    footer,
    title,
    subtitle,
    class: className,
    ...restProps
  }: Props = $props();

  const titleId = $derived(`${id}-title`);
</script>

<!--
  A section only becomes a landmark once it has a name, so it points at the title when there is one.
  (aria-labelledby on a plain div is ignored, and a fixed id would repeat if two cards were ever on a page.)
-->
<section {...restProps} class={["app-auth-card", className]} aria-labelledby={title ? titleId : undefined}>
  <header class="app-auth-card__header">
    {@render icon?.()}
    {#if title}
      <h1 class="app-auth-card__title" id={titleId}>{title}</h1>
    {/if}
    {#if subtitle}
      <p class="app-auth-card__subtitle">{subtitle}</p>
    {/if}
  </header>
  <div class="app-auth-card__content">
    {@render children()}
  </div>
  {#if footer}
    <footer class="app-auth-card__footer">
      {@render footer()}
    </footer>
  {/if}
</section>

<style>
  /* ── Variables ── */
  .app-auth-card {
    --app-auth-card-margin-block-start: clamp(1rem, 6dvh, 4rem);
    --app-auth-card-margin-block-end: 2rem;
    --app-auth-card-max-width: 26.25rem;
    --app-auth-card-gap: 1rem;
    --app-auth-card-padding-block: 1rem;
    --app-auth-card-padding-inline: 1rem;
    --app-auth-card-bg-color: #fff;
    --app-auth-card-border-radius: .75rem;
    --app-auth-card-box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 12px 40px rgba(0, 0, 0, 0.12);

    --app-auth-card-header-gap: .5rem;
    --app-auth-card-header-margin-block-end: 1rem;
    --app-auth-card-content-gap: 1rem;

    --app-auth-card-title-font-size: 1.5rem;
    --app-auth-card-title-font-weight: 700;
    --app-auth-card-title-color: #1a1a1a;
    --app-auth-card-subtitle-font-size: .875rem;
    --app-auth-card-subtitle-color: #666;
  }

  /* ── Base ── */
  .app-auth-card {
    /*
      In the page's flow, not centred with absolute + translate. That kept the card centred, but on a window
      shorter than the card its top went above the page, where it can't be scrolled to. Now it starts near the top
      and the page scrolls. Auto inline margins centre it, which stays correct in RTL pages too.
    */
    position: relative;
    margin-inline: auto;
    margin-block: var(--app-auth-card-margin-block-start) var(--app-auth-card-margin-block-end);
    display: flex;
    flex-flow: column nowrap;
    gap: var(--app-auth-card-gap);
    width: 100%;
    max-width: min(100vw - 2rem, var(--app-auth-card-max-width));
    padding-block: var(--app-auth-card-padding-block);
    padding-inline: var(--app-auth-card-padding-inline);
    background-color: var(--app-auth-card-bg-color);
    border-radius: var(--app-auth-card-border-radius);
    box-shadow: var(--app-auth-card-box-shadow);
  }

  /* ── Elements ── */
  .app-auth-card__header {
    display: flex;
    flex-flow: column nowrap;
    align-items: center;
    gap: var(--app-auth-card-header-gap);
    margin-block-end: var(--app-auth-card-header-margin-block-end);
    text-align: center;
  }

  .app-auth-card__content {
    display: flex;
    flex-flow: column nowrap;
    gap: var(--app-auth-card-content-gap);
  }

  .app-auth-card__title,
  .app-auth-card__subtitle {
    margin: 0;
    user-select: none;
  }

  .app-auth-card__title {
    line-height: 1.1;
  }

  /* A subtitle can wrap onto a second line, so it needs room between lines. */
  .app-auth-card__subtitle {
    line-height: 1.4;
  }

  .app-auth-card__title {
    font-size: var(--app-auth-card-title-font-size);
    font-weight: var(--app-auth-card-title-font-weight);
    color: var(--app-auth-card-title-color);
  }

  .app-auth-card__subtitle {
    font-size: var(--app-auth-card-subtitle-font-size);
    color: var(--app-auth-card-subtitle-color);
  }

  .app-auth-card__footer {
    text-align: center;
  }

  /* ── Layouts ── */
  @media (min-width: 768px) {
    .app-auth-card {
      --app-auth-card-margin-block-start: clamp(2rem, 10dvh, 6rem);
      --app-auth-card-padding-block: 2.5rem;
      --app-auth-card-padding-inline: 2.5rem;
    }
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    /* Shadows are removed in forced-colors mode, so draw the edge with a border */
    .app-auth-card {
      border: 1px solid CanvasText;
    }
  }
</style>
