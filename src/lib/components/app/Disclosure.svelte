<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";

  type Props = {
    label: string;
    /** One line shown beside the label while closed, e.g. the current values. */
    summary?: string;
    /** A notice shown at the top of the open body. */
    note?: string;
    children: Snippet;
  };

  let { label, summary, note, children }: Props = $props();

  let open = $state(false);
  const bodyId = $props.id();
</script>

<div class="app-disclosure">
  <button type="button" class="app-disclosure__toggle" aria-expanded={open} aria-controls={bodyId} onclick={() => (open = !open)}>
    <span class="app-disclosure__label">{label}</span>
    {#if summary}<span class="app-disclosure__summary">{summary}</span>{/if}
    <span class={["app-disclosure__chevron", open && "app-disclosure__chevron--open"]}><Icon size={16}><use href="#chevron-down" /></Icon></span>
  </button>
  <div id={bodyId} class="app-disclosure__body" hidden={!open}>
    {#if note}<p class="app-disclosure__note" role="status">{note}</p>{/if}
    {@render children()}
  </div>
</div>

<style>
  .app-disclosure { border: 1px solid #e3e5e8; border-radius: 0.5rem; }
  .app-disclosure__toggle {
    display: flex; align-items: center; gap: 0.5rem; width: 100%; padding: 0.5rem 0.75rem;
    border: 0; border-radius: 0.5rem; background: none; font: inherit; color: inherit; cursor: pointer; text-align: start;
  }
  .app-disclosure__toggle:focus-visible { outline: 2px solid #1f6feb; outline-offset: 2px; }
  .app-disclosure__label { font-size: 0.875rem; font-weight: 500; }
  .app-disclosure__summary { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; color: #5b6068; }
  .app-disclosure__chevron { display: inline-flex; margin-inline-start: auto; transition: transform 0.15s; }
  .app-disclosure__chevron--open { transform: rotate(180deg); }
  .app-disclosure__body { display: flex; flex-direction: column; gap: 0.75rem; padding: 0 0.75rem 0.75rem; }
  .app-disclosure__body[hidden] { display: none; }
  .app-disclosure__note { margin: 0; padding: 0.5rem 0.75rem; border-radius: 0.375rem; background: #fff4d6; color: #5c4400; font-size: 0.8125rem; }
</style>
