<script lang="ts">
  import Icon from "#lib/components/wcag-ui/Icon.svelte";

  type Props = {
    /** Shown as "Locked to you". Pass a name for someone else's lock. */
    holder?: string;
  };

  let { holder }: Props = $props();
</script>

<span class="app-lock-status">
  <Icon size="1rem">
    <use href="#lock" />
  </Icon>
  Locked to {holder ?? "you"}
</span>

<style>
  /* ── Variables ── */
  :root {
    --app-lock-status-bg-color: #fdecc0;
    --app-lock-status-color: #6b4a00;
  }

  /* ── Base ── */
  .app-lock-status {
    display: inline-flex;
    align-items: center;
    gap: .375rem;
    padding: .25rem .75rem;
    border-radius: 9999px;
    background: var(--app-lock-status-bg-color);
    color: var(--app-lock-status-color);
    font-size: .875rem;
    font-weight: 600;
    white-space: nowrap;
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .app-lock-status {
      border: 1px solid CanvasText;
    }
  }
</style>
