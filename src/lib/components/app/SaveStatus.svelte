<script lang="ts">
  import Icon from "#lib/components/wcag-ui/Icon.svelte";

  export type SaveState = "saved" | "saving" | "unsaved" | "error" | "conflict";

  type Props = {
    state: SaveState;
    /** When the last save finished. Null until something is saved in this session. */
    savedAt?: Date | null;
  };

  let { state, savedAt = null }: Props = $props();

  const time = $derived(
    savedAt ? savedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : null,
  );

  const text = $derived(
    state === "saving" ? "Saving…"
    : state === "unsaved" ? "Unsaved changes"
    : state === "error" ? "Couldn't save"
    : state === "conflict" ? "Someone else changed this build. Reload to see their version."
    : time ? `Saved · ${time}`
    : "All changes saved",
  );

  // An error has to be announced at once. The rest can wait for a pause.
  const urgent = $derived(state === "error" || state === "conflict");
</script>

<span
  class="app-save-status app-save-status--{state}"
  role={urgent ? "alert" : "status"}
  aria-live={urgent ? undefined : "polite"}
>
  {#if state === "saved"}
    <Icon size="1rem">
      <use href="#check" />
    </Icon>
  {/if}
  {text}
</span>

<style>
  /* ── Variables ── */
  :root {
    --app-save-status-color: #5a6272;
    --app-save-status-saved-color: #1f6b3a;
    --app-save-status-error-color: #b22327;
  }

  /* ── Base ── */
  .app-save-status {
    display: inline-flex;
    align-items: center;
    gap: .375rem;
    font-size: .875rem;
    line-height: 1.3;
    white-space: nowrap;
    color: var(--app-save-status-color);
  }

  /* ── Variants ── */
  .app-save-status--saved {
    color: var(--app-save-status-saved-color);
  }

  .app-save-status--error,
  .app-save-status--conflict {
    color: var(--app-save-status-error-color);
    white-space: normal;
  }
</style>
