<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    icon: "build" | "filter" | "search" | "archive" | "trash";
    title: string;
    /** The explanation under the title. */
    children?: Snippet;
    /** Buttons that get the person out of this state. */
    actions?: Snippet;
  };

  let { icon, title, children, actions }: Props = $props();
</script>

<!-- The title is the only heading in the list area, so the page outline stays Builds > this. -->
<div class="app-build-empty">
  <span class="app-build-empty__icon" aria-hidden="true">
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      {#if icon === "build"}
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <path d="M3.27 6.96 12 12.01l8.73-5.05M12 22.08V12" />
      {:else if icon === "filter"}
        <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />
      {:else if icon === "search"}
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.35-4.35" />
      {:else if icon === "archive"}
        <path d="M21 8v13H3V8M1 3h22v5H1zM10 12h4" />
      {:else}
        <path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      {/if}
    </svg>
  </span>

  <h2 class="app-build-empty__title">{title}</h2>

  {#if children}
    <p class="app-build-empty__text">{@render children()}</p>
  {/if}

  {#if actions}
    <div class="app-build-empty__actions">
      {@render actions()}
    </div>
  {/if}
</div>

<style>
  /* ── Variables ── */
  .app-build-empty {
    --app-build-empty-gap: .5rem;
    --app-build-empty-padding-block: 4.5rem;
    --app-build-empty-icon-size: 3.5rem;
    --app-build-empty-icon-glyph-size: 1.5rem;
    --app-build-empty-icon-bg-color: #edf1fa;
    --app-build-empty-icon-color: #2a508f;
    --app-build-empty-title-font-size: 1.25rem;
    --app-build-empty-title-margin-block-start: .5rem;
    --app-build-empty-text-max-width: 44ch;
    --app-build-empty-text-color: var(--app-build-text-muted, #5a6272);
    --app-build-empty-actions-gap: .75rem;
    --app-build-empty-actions-margin-block-start: .75rem;
  }

  /* ── Base ── */
  .app-build-empty {
    display: grid;
    justify-items: center;
    gap: var(--app-build-empty-gap);
    padding-block: var(--app-build-empty-padding-block);
    text-align: center;
  }

  /* ── Elements ── */
  .app-build-empty__icon {
    display: grid;
    place-items: center;
    width: var(--app-build-empty-icon-size);
    height: var(--app-build-empty-icon-size);
    border-radius: 50%;
    background: var(--app-build-empty-icon-bg-color);
    color: var(--app-build-empty-icon-color);
  }

  .app-build-empty__icon svg {
    width: var(--app-build-empty-icon-glyph-size);
    height: var(--app-build-empty-icon-glyph-size);
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .app-build-empty__title {
    margin: var(--app-build-empty-title-margin-block-start) 0 0;
    font-size: var(--app-build-empty-title-font-size);
    line-height: 1.3;
  }

  .app-build-empty__text {
    margin: 0;
    max-width: var(--app-build-empty-text-max-width);
    color: var(--app-build-empty-text-color);
    text-wrap: balance;
  }

  .app-build-empty__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--app-build-empty-actions-gap);
    margin-block-start: var(--app-build-empty-actions-margin-block-start);
  }

  /* ── Accessibility ── */
  /* The tint is gone in forced colors, so the circle keeps a border. */
  @media (forced-colors: active) {
    .app-build-empty__icon {
      border: 1px solid CanvasText;
    }
  }
</style>
