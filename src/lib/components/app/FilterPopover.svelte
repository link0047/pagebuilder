<script lang="ts">
  import { tick, type Snippet } from "svelte";
  import { createDisclosure } from "#lib/components/wcag-ui/attachments/index.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import Popover from "#lib/components/wcag-ui/Popover.svelte";
  import Separator from "#lib/components/wcag-ui/Separator.svelte";

  type Props = {
    /** The filter's name: "Status". */
    label: string;
    /** What is applied, in words: "Draft, Ready". Undefined when nothing is. */
    applied?: string;
    /** Small print at the bottom left of the popover. */
    note?: string;
    /** The footer button's text. Defaults to "Clear status", "Clear updated" and so on. */
    clearLabel?: string;
    onclear: () => void;
    /** The options. Checkboxes or radios, so focus has somewhere to land. */
    children: Snippet;
  };

  let { label, applied, note, clearLabel, onclear, children }: Props = $props();

  const clearText = $derived(clearLabel ?? `Clear ${label.toLowerCase()}`);

  const disclosure = createDisclosure();

  let open = $state(false);
  let root = $state<HTMLElement>();
  let chip = $state<HTMLElement | null>(null);
  let body = $state<HTMLElement | null>(null);
  let popover = $state<HTMLElement>();

  /** Puts focus back on the trigger, for a parent that is rearranging things around it. */
  export function focus() {
    body?.focus();
  }

  // The chip's own button is the trigger, so the same element stays in place whether or not a filter is
  // applied. {@attach} on Chip would land on its outer span, which is why the Disclosure is wired by hand.
  $effect(() => {
    body = chip?.querySelector<HTMLElement>(".wcag-ui-chip__body") ?? null;
  });

  $effect(() => {
    if (body) return disclosure.trigger(body);
  });

  function firstOption(): HTMLElement | null {
    return (
      popover?.querySelector<HTMLElement>("input:checked:not(:disabled)") ??
      popover?.querySelector<HTMLElement>("input:not(:disabled), button:not(:disabled)") ??
      null
    );
  }

  // Opening moves focus into the popover, so a screen reader user lands on the options and not on nothing.
  $effect(() => {
    if (!open) return;
    tick().then(() =>
      requestAnimationFrame(() => {
        if (open) (firstOption() ?? popover)?.focus();
      }),
    );
  });

  // The popover is non-modal and its dismissal is manual, so tabbing out of it has to close it here.
  function handleFocusOut(event: FocusEvent) {
    if (!open) return;
    const next = event.relatedTarget;
    // No related target: a click on something that can't take focus. The outside-click handling closes it.
    if (!(next instanceof Node)) return;
    if (root?.contains(next) || popover?.contains(next)) return;
    open = false;
  }

  async function clear() {
    onclear();
    await tick();
    (firstOption() ?? popover)?.focus();
  }

  async function clearFromChip() {
    onclear();
    // The close button is about to disappear, so focus moves to the trigger before it is lost.
    await tick();
    body?.focus();
  }
</script>

<!-- focusout is not a mouse or keyboard handler, so this isn't a control; it only watches where focus goes. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span bind:this={root} class="app-filter-popover" onfocusout={handleFocusOut}>
  <Chip
    bind:ref={chip}
    size="md"
    variant="outlined"
    color={applied ? "primary" : "default"}
    class={["app-filter-popover__chip", applied && "app-filter-popover__chip--applied"]}
    closable={!!applied}
    closeLabel="Clear filter"
    onclick={() => {}}
    onclose={clearFromChip}
  >
    <span class="app-filter-popover__label">
      <span>{label}{#if applied}: {applied}{/if}</span>
      <svg class="app-filter-popover__chevron" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 10l5 5 5-5z" />
      </svg>
    </span>
  </Chip>

  <Popover
    bind:open
    bind:ref={popover}
    {disclosure}
    label="{label} filter"
    placement="bottom-end"
    elevation={3}
    tabindex={-1}
    class="app-filter-popover__popover"
  >
    <div class="app-filter-popover__body">
      {@render children()}
    </div>

    <Separator decorative gap="0.25rem" color="var(--app-build-border, #e3e5e8)" />

    <div class="app-filter-popover__footer">
      <span class="app-filter-popover__note">{note ?? ""}</span>
      <Button variant="ghost" color="primary" size="sm" onclick={clear}>{clearText}</Button>
    </div>
  </Popover>
</span>

<style>
  /* ── Variables ── */
  .app-filter-popover {
    --app-filter-popover-label-gap: .125rem;
    --app-filter-popover-chevron-size: 1.25rem;
    --app-filter-popover-chevron-offset: -.25rem;
    --app-filter-popover-chevron-transition-duration: .15s;
    --app-filter-popover-applied-color: #2a508f;
    --app-filter-popover-applied-strength: 12%;
    --app-filter-popover-body-padding-block: .25rem;
    --app-filter-popover-body-padding-inline: .5rem;
    --app-filter-popover-footer-gap: 1rem;
    --app-filter-popover-footer-padding: .25rem .75rem .25rem 1rem;
    --app-filter-popover-footer-font-size: .8125rem;
    --app-filter-popover-note-color: var(--app-build-text-muted, #5a6272);
  }

  /* Not scoped: with the portal fallback the popover moves out of this wrapper. */
  :global(.app-filter-popover__popover) {
    --app-filter-popover-min-width: 15rem;
    --app-filter-popover-border-radius: .625rem;
    --app-filter-popover-font-size: .875rem;

    --wcag-ui-popover-border-radius: var(--app-filter-popover-border-radius);
    --wcag-ui-popover-font-size: var(--app-filter-popover-font-size);
    min-width: var(--app-filter-popover-min-width);
  }

  /* ── Base ── */
  /* The wrapper only watches focus. It has no box of its own. */
  .app-filter-popover {
    display: contents;
  }

  /* ── Elements ── */
  .app-filter-popover__label {
    display: inline-flex;
    align-items: center;
    gap: var(--app-filter-popover-label-gap);
  }

  .app-filter-popover__chevron {
    flex: none;
    width: var(--app-filter-popover-chevron-size);
    height: var(--app-filter-popover-chevron-size);
    margin-inline-end: var(--app-filter-popover-chevron-offset);
    fill: currentColor;
  }

  .app-filter-popover__body {
    padding-block: var(--app-filter-popover-body-padding-block);
    padding-inline: var(--app-filter-popover-body-padding-inline);
  }

  .app-filter-popover__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--app-filter-popover-footer-gap);
    padding: var(--app-filter-popover-footer-padding);
    font-size: var(--app-filter-popover-footer-font-size);
  }

  .app-filter-popover__note {
    color: var(--app-filter-popover-note-color);
  }

  /* ── Variants ── */
  /* A filter that is applied reads as filled, so it stands out in a row of plain triggers. Three classes
     beat Chip's outlined background. */
  .app-filter-popover :global(.wcag-ui-chip.app-filter-popover__chip--applied) {
    background-color: color-mix(in srgb, var(--app-filter-popover-applied-color) var(--app-filter-popover-applied-strength), transparent);
  }

  /* ── States ── */
  /* The trigger's aria-expanded is the single source of truth for the arrow. */
  :global(.wcag-ui-chip__body[aria-expanded="true"]) .app-filter-popover__chevron {
    rotate: 180deg;
  }

  :global(.app-filter-popover__popover:focus) {
    outline: none;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: no-preference) {
    .app-filter-popover__chevron {
      transition: rotate var(--app-filter-popover-chevron-transition-duration) ease;
    }
  }
</style>
