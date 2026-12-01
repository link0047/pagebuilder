<script lang="ts">
  type Props = {
    onnewbuild?: () => void;
    /** Leave out when there are no templates to start from. The card is then not shown. */
    onfromtemplate?: () => void;
  };

  let { onnewbuild, onfromtemplate }: Props = $props();
</script>

<!-- The grid view's first-run state: the two ways to start a build, laid out where the cards will go. -->
<section class="app-build-empty-grid" aria-labelledby="app-build-empty-grid-title">
  <h2 id="app-build-empty-grid-title" class="app-build-empty-grid__title">No builds yet</h2>
  <p class="app-build-empty-grid__text">Start your first homepage here. Cards for your builds show up in this grid.</p>

  <ul class="app-build-empty-grid__list">
    <li>
      <button type="button" class="app-build-empty-grid__card" onclick={() => onnewbuild?.()}>
        <span class="app-build-empty-grid__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 5v14M5 12h14" /></svg>
        </span>
        <span class="app-build-empty-grid__card-title">New build</span>
        <span class="app-build-empty-grid__card-text">Start from a blank page</span>
      </button>
    </li>
    {#if onfromtemplate}
      <li>
        <button type="button" class="app-build-empty-grid__card" onclick={() => onfromtemplate?.()}>
          <span class="app-build-empty-grid__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <path d="M3.27 6.96 12 12.01l8.73-5.05M12 22.08V12" />
            </svg>
          </span>
          <span class="app-build-empty-grid__card-title">Start from a template</span>
          <span class="app-build-empty-grid__card-text">Pick a ready-made layout</span>
        </button>
      </li>
    {/if}
  </ul>
</section>

<style>
  /* ── Variables ── */
  .app-build-empty-grid {
    --app-build-empty-grid-gap: .5rem;
    --app-build-empty-grid-padding-block: 1.25rem;
    --app-build-empty-grid-title-font-size: 1.25rem;
    --app-build-empty-grid-text-color: var(--app-build-text-muted, #5a6272);
    --app-build-empty-grid-list-gap: 1.5rem 1rem;
    --app-build-empty-grid-list-margin-block-start: .75rem;
    --app-build-empty-grid-accent-color: #2a508f;

    /* Same column width as a build card, so the two starters sit where the first cards will. */
    --app-build-empty-grid-card-min-width: 16rem;
    --app-build-empty-grid-card-gap: .375rem;
    --app-build-empty-grid-card-padding: 2rem 1rem;
    --app-build-empty-grid-card-border-width: 1px;
    --app-build-empty-grid-card-border-color: #a9afbb;
    --app-build-empty-grid-card-border-radius: .75rem;
    --app-build-empty-grid-card-hover-bg-color: var(--app-build-surface-hover, #f4f6fb);
    --app-build-empty-grid-card-text-font-size: .8125rem;
    --app-build-empty-grid-icon-size: 2.75rem;
    --app-build-empty-grid-icon-glyph-size: 1.25rem;
    --app-build-empty-grid-icon-bg-color: #edf1fa;
    --app-build-empty-grid-focus-color: var(--wcag-ui-focus-color, #007acc);
  }

  /* ── Base ── */
  .app-build-empty-grid {
    display: grid;
    gap: var(--app-build-empty-grid-gap);
    padding-block: var(--app-build-empty-grid-padding-block);
  }

  /* ── Elements ── */
  .app-build-empty-grid__title {
    margin: 0;
    font-size: var(--app-build-empty-grid-title-font-size);
  }

  .app-build-empty-grid__text {
    margin: 0;
    color: var(--app-build-empty-grid-text-color);
  }

  .app-build-empty-grid__list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(var(--app-build-empty-grid-card-min-width), 1fr));
    gap: var(--app-build-empty-grid-list-gap);
    margin: var(--app-build-empty-grid-list-margin-block-start) 0 0;
    padding: 0;
    list-style: none;
  }

  .app-build-empty-grid__card {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: var(--app-build-empty-grid-card-gap);
    box-sizing: border-box;
    width: 100%;
    min-height: 13.5rem;
    padding: var(--app-build-empty-grid-card-padding);
    border: var(--app-build-empty-grid-card-border-width) dashed var(--app-build-empty-grid-card-border-color);
    border-radius: var(--app-build-empty-grid-card-border-radius);
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: center;
    cursor: pointer;
  }

  .app-build-empty-grid__icon {
    display: grid;
    place-items: center;
    width: var(--app-build-empty-grid-icon-size);
    height: var(--app-build-empty-grid-icon-size);
    margin-block-end: .25rem;
    border-radius: 50%;
    background: var(--app-build-empty-grid-icon-bg-color);
    color: var(--app-build-empty-grid-accent-color);
  }

  .app-build-empty-grid__icon svg {
    width: var(--app-build-empty-grid-icon-glyph-size);
    height: var(--app-build-empty-grid-icon-glyph-size);
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .app-build-empty-grid__card-title {
    font-weight: 600;
    color: var(--app-build-empty-grid-accent-color);
  }

  .app-build-empty-grid__card-text {
    font-size: var(--app-build-empty-grid-card-text-font-size);
    color: var(--app-build-empty-grid-text-color);
  }

  /* ── States ── */
  .app-build-empty-grid__card:hover {
    border-style: solid;
    background: var(--app-build-empty-grid-card-hover-bg-color);
  }

  .app-build-empty-grid__card:focus-visible {
    outline: 2px solid var(--app-build-empty-grid-focus-color);
    outline-offset: 2px;
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .app-build-empty-grid__card {
      border-color: ButtonText;
    }

    .app-build-empty-grid__icon {
      border: 1px solid CanvasText;
    }
  }
</style>
