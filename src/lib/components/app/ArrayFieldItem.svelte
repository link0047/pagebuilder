<script lang="ts">
  import { tick, type Snippet } from "svelte";
  import Collapse from "#lib/components/wcag-ui/Collapse.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";

  type Props = {
    /** Row header label, already resolved by the parent. */
    label: string;
    /** Small pill after the label, e.g. "H2". Omit for none. */
    badge?: string;
    /**
     * Whether the body is expanded. Bound both ways: Collapse flips it when
     * the header is clicked, and ArrayField writes it to close other rows.
     */
    open?: boolean;
    /** Delete button text, e.g. "Delete heading". */
    removeLabel?: string;
    canRemove?: boolean;
    onRemove?: () => void;
    /** The item's sub-form. */
    children?: Snippet;
  };

  let {
    label,
    badge,
    open = $bindable(false),
    removeLabel = "Delete",
    canRemove = true,
    onRemove,
    children,
  }: Props = $props();

  /** The footer swaps in place to ask before deleting, so nothing appears elsewhere. */
  let confirming = $state(false);
  let footerRef = $state<HTMLDivElement | null>(null);

  // A closed row can't be mid-question.
  $effect(() => {
    if (!open) confirming = false;
  });

  /** The footer's first button: Cancel while asking, Delete otherwise. */
  async function focusFirstButton() {
    await tick();
    footerRef?.querySelector("button")?.focus();
  }

  function ask() {
    confirming = true;
    void focusFirstButton();
  }

  function cancel() {
    confirming = false;
    void focusFirstButton();
  }

  function onFooterKeydown(event: KeyboardEvent) {
    if (!confirming || event.key !== "Escape") return;
    event.stopPropagation();
    cancel();
  }
</script>

<div class="app-array-field-item">
  <!--
    The whole header is the drag handle (ArrayField's draggable uses the
    summary), so the grip is decoration only: aria-hidden, not a button. It's an inline
    svg rather than <Icon> so it always paints filled, whatever Icon's defaults.
    Keyboard reordering is Alt + arrow keys on the focused summary.
    The chevron goes at the end so the grip can lead.
  -->
  <Collapse
    variant="filled"
    size="lg"
    expandIconPosition="end"
    bind:open
  >
    {#snippet title()}
      <span class="app-array-field-item__title">
        <span class="app-array-field-item__grip" aria-hidden="true">
          <svg
            class="app-array-field-item__grip-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="currentColor"
            stroke="none"
            aria-hidden="true"
            focusable="false"
          >
            <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
            <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
            <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
          </svg>
        </span>
        <span class="app-array-field-item__label">{label}</span>
        {#if badge}
          <span class="app-array-field-item__badge">{badge}</span>
        {/if}
      </span>
    {/snippet}

    <div class="app-array-field-item__controls">
      {@render children?.()}
    </div>

    <!-- Delete lives with the controls it destroys, and only exists once the
         row is open. Labelled rather than a bare icon: it's the one
         destructive action here and there's room for the word. -->
    {#if canRemove}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div
        bind:this={footerRef}
        class="app-array-field-item__footer"
        class:app-array-field-item__footer--confirming={confirming}
        role="group"
        aria-label={confirming ? `Confirm delete ${label}` : undefined}
        onkeydown={onFooterKeydown}
      >
        {#if confirming}
          <span class="app-array-field-item__confirm-text">Delete “{label}”?</span>
          <Button size="sm" variant="ghost" onclick={cancel}>Cancel</Button>
          <Button size="sm" color="danger" onclick={() => onRemove?.()}>Delete</Button>
        {:else}
          <Button size="sm" variant="ghost" color="danger" onclick={ask}>
            <!-- Outline glyph: Icon fills by default, so switch it to a stroke. -->
            <Icon
              size="0.875rem"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              style="--wcag-ui-icon-fill: none; --wcag-ui-icon-stroke: currentColor;"
            >
              <path d="M4 7l16 0 M10 11l0 6 M14 11l0 6 M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12 M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3" />
            </Icon>
            {removeLabel}
          </Button>
        {/if}
      </div>
    {/if}
  </Collapse>
</div>

<style>
  /* ── Variables ── */
  .app-array-field-item {
    --app-array-field-item-title-gap: .5rem;
    --app-array-field-item-border-color: #d5d9e0;
    --app-array-field-item-open-border-color: #8a93a6;
    --app-array-field-item-bg-color: #fff;
    --app-array-field-item-open-bg-color: #f5f6f8;
    --app-array-field-item-title-color: #1c2230;
    --app-array-field-item-grip-color: #7c8599;
    --app-array-field-item-grip-hover-color: #3a4254;
    --app-array-field-item-badge-bg-color: #e4e7ec;
    --app-array-field-item-badge-color: #3a4254;
    --app-array-field-item-controls-gap: .75rem;
    --app-array-field-item-controls-padding-inline: .5rem;
    --app-array-field-item-controls-padding-block-start: .5rem;
    --app-array-field-item-controls-padding-block-end: 1rem;
    --app-array-field-item-footer-padding-block: .75rem;
    --app-array-field-item-footer-padding-inline: .5rem;
    --app-array-field-item-footer-gap: .5rem;
    --app-array-field-item-footer-border-color: hsl(from #0b0b0b h s l / 10%);
    --app-array-field-item-footer-confirm-bg-color: #fdf3f2;
  }

  /* ── Base ── */
  .app-array-field-item {
    min-width: 0;
  }

  /* The list's gap spaces rows; Collapse's own bottom margin would double it,
     and the lifted copy of a row would carry the extra space along. */
  .app-array-field-item :global(.wcag-ui-collapse) {
    margin-block-end: 0;
  }

  /* Closed rows are white with a light edge; the open row is picked out by a
     darker edge and a grey header, and its title is bolder. */
  .app-array-field-item :global(.wcag-ui-collapse) {
    --wcag-ui-collapse-border-color: var(--app-array-field-item-border-color);
    --wcag-ui-collapse-bg-color-filled: var(--app-array-field-item-bg-color);
    --wcag-ui-collapse-bg-color-active: var(--app-array-field-item-open-bg-color);
    /* The library tints an open, focused title blue; the board keeps it dark. */
    --wcag-ui-collapse-accent-color: var(--app-array-field-item-title-color);
  }

  .app-array-field-item :global(.wcag-ui-collapse[data-open="true"]) {
    --wcag-ui-collapse-border-color: var(--app-array-field-item-open-border-color);
    --wcag-ui-collapse-bg-color-filled: var(--app-array-field-item-open-bg-color);
  }

  .app-array-field-item :global(.wcag-ui-collapse[data-open="true"] .app-array-field-item__label) {
    font-weight: 600;
  }

  /* The header is what you pick a row up by. */
  .app-array-field-item :global(.wcag-ui-collapse__header) {
    cursor: grab;
  }

  /* ── Elements ── */
  .app-array-field-item__title {
    display: flex;
    align-items: center;
    gap: var(--app-array-field-item-title-gap);
    min-width: 0;
  }

  .app-array-field-item__grip {
    display: flex;
    flex: none;
    color: var(--app-array-field-item-grip-color);
  }

  :global(.wcag-ui-collapse__header:hover) .app-array-field-item__grip {
    color: var(--app-array-field-item-grip-hover-color);
  }

  .app-array-field-item__label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .app-array-field-item__badge {
    flex: none;
    padding: .1875rem .5625rem;
    border-radius: 999px;
    background-color: var(--app-array-field-item-badge-bg-color);
    color: var(--app-array-field-item-badge-color);
    font-size: .75rem;
    font-weight: 600;
  }

  .app-array-field-item__controls {
    display: flex;
    flex-flow: column;
    gap: var(--app-array-field-item-controls-gap);
    padding-inline: var(--app-array-field-item-controls-padding-inline);
    padding-block: var(--app-array-field-item-controls-padding-block-start) var(--app-array-field-item-controls-padding-block-end);
  }

  .app-array-field-item__footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--app-array-field-item-footer-gap);
    padding-block: var(--app-array-field-item-footer-padding-block);
    padding-inline: var(--app-array-field-item-footer-padding-inline);
    border-block-start: 1px solid var(--app-array-field-item-footer-border-color);
  }

  .app-array-field-item__confirm-text {
    flex: 1;
    min-width: 0;
    font-size: .8125rem;
    font-weight: 500;
  }

  /* ── States ── */
  .app-array-field-item__footer--confirming {
    background-color: var(--app-array-field-item-footer-confirm-bg-color);
  }
</style>
