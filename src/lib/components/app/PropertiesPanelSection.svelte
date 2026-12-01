<script lang="ts">
  import type { Snippet } from "svelte";

  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import Collapse from "#lib/components/wcag-ui/Collapse.svelte";

  type Props = {
    children?: Snippet;
    label: string;
    icon?: string;
    /** Short description of the current values. Shown under the label while collapsed. */
    summary?: string;
    /** Flags the section, e.g. "Override" when it holds a value set on the active device. */
    badge?: string;
    open?: boolean;
  };

  let {
    children,
    label,
    icon,
    summary,
    badge,
    open = $bindable(true),
  }: Props = $props();
</script>

<Collapse
  bind:open
  expandIconPosition="end"
  class="wcag-ui-properties-section"
  style="--wcag-ui-collapse-header-height: 3.75rem; --wcag-ui-collapse-padding-inline: 0.75rem; --wcag-ui-collapse-padding-block: 0.5rem; --wcag-ui-collapse-border-color: #e4e4e7;"
>
  {#snippet title()}
    <span class="wcag-ui-properties-section__header">
      {#if icon}
        <span
          class="wcag-ui-properties-section__tile"
          class:wcag-ui-properties-section__tile--active={open}
          aria-hidden="true"
        >
          <Icon size="1.25rem">
            <use href="#{icon}" />
          </Icon>
        </span>
      {/if}
      <span class="wcag-ui-properties-section__text">
        <span class="wcag-ui-properties-section__heading">
          <span class="wcag-ui-properties-section__label">{label}</span>
          {#if badge}
            <span class="wcag-ui-properties-section__badge">{badge}</span>
          {/if}
        </span>
        {#if summary && !open}
          <span class="wcag-ui-properties-section__summary">{summary}</span>
        {/if}
      </span>
    </span>
  {/snippet}
  <div class="wcag-ui-properties-section__content">
    {@render children?.()}
  </div>
</Collapse>

<style>
  .wcag-ui-properties-section__header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-width: 0;
  }

  .wcag-ui-properties-section__tile {
    flex: none;
    display: grid;
    place-items: center;
    inline-size: 2.25rem;
    block-size: 2.25rem;
    border-radius: 0.5625rem;
    background-color: var(--wcag-ui-properties-section-tile-bg, #eef0f2);
    color: var(--wcag-ui-properties-section-tile-color, #404040);
    transition: background-color 0.2s ease, color 0.2s ease;
  }

  .wcag-ui-properties-section__tile--active {
    background-color: var(--wcag-ui-properties-section-accent-bg, #e0e9fb);
    color: var(--wcag-ui-properties-section-accent, #1e40af);
  }

  .wcag-ui-properties-section__text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.0625rem;
    white-space: normal;
  }

  .wcag-ui-properties-section__heading {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
  }

  .wcag-ui-properties-section__label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.9375rem;
    font-weight: 700;
    line-height: 1.2;
    color: var(--wcag-ui-properties-section-title-color, #171717);
    user-select: none;
  }

  .wcag-ui-properties-section__badge {
    flex: none;
    padding-inline: 0.375rem;
    border-radius: 999px;
    background-color: var(--wcag-ui-properties-section-accent-bg, #dbe7fd);
    color: var(--wcag-ui-properties-section-badge-color, #1e3a8a);
    font-size: 0.6875rem;
    font-weight: 600;
    line-height: 1.5;
  }

  .wcag-ui-properties-section__summary {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    font-size: 0.8125rem;
    font-weight: 400;
    line-height: 1.4;
    color: var(--wcag-ui-properties-section-summary-color, #525252);
    user-select: none;
  }

  .wcag-ui-properties-section__content {
    --wcag-ui-textfield-label-color: #4d4d4d;

    display: flex;
    gap: 1rem;
    flex-flow: column nowrap;
    padding: 0.25rem 0.75rem 1rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-properties-section__tile {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-properties-section__tile,
    .wcag-ui-properties-section__badge {
      border: 1px solid CanvasText;
    }

    .wcag-ui-properties-section__tile--active {
      border-color: Highlight;
    }
  }
</style>
