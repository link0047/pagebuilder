<script lang="ts">
  import type { Snippet } from "svelte";

  export type Props = {
    children?: Snippet;
    label: string;
  };

  let { label, children }: Props = $props();

  const uid = $props.id();
  const headingId = `wcag-ui-menu-group-${uid}`;
</script>

<div role="group" aria-labelledby={headingId} class="wcag-ui-menu-group">
  <div id={headingId} role="presentation" class="wcag-ui-menu-group__heading">
    {label}
  </div>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-menu-group-heading-color: #5f5f5f;
  }

  /* ── Base ── */
  .wcag-ui-menu-group {
    display: flex;
    flex-flow: column nowrap;
  }

  /* ── Elements ── */
  .wcag-ui-menu-group__heading {
    padding-block: .5rem .25rem;
    padding-inline: 1rem;
    font-size: .75rem;
    font-weight: 600;
    letter-spacing: .04em;
    text-transform: uppercase;
    color: var(--wcag-ui-menu-group-heading-color);
  }
</style>
