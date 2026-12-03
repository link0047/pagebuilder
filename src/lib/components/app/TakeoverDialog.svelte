<script lang="ts">
  /** god */
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";

  type Props = {
    open: boolean;
    /** Who is editing now. */
    holder: string;
    /** When they were last seen, as an ISO time. */
    lastSeen: string | null;
    taking: boolean;
    onconfirm: () => void;
  };

  let { open = $bindable(false), holder, lastSeen, taking, onconfirm }: Props = $props();

  const relative = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });

  function ago(iso: string | null): string {
    if (!iso) return "a moment ago";
    const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
    if (Math.abs(seconds) < 60) return "just now";
    if (Math.abs(seconds) < 3600) return relative.format(Math.round(seconds / 60), "minute");
    return relative.format(Math.round(seconds / 3600), "hour");
  }

  const name = $derived(holder || "Someone");
</script>

<Dialog title="Take over this build?" bind:open closeOnEsc={!taking}>
  <div class="app-take-over">
    <p class="app-take-over__text">
      <strong>{name}</strong> is editing it and was last active {ago(lastSeen)}.
    </p>
    <p class="app-take-over__text">
      If they are still working, anything they haven't saved is lost, and they are told that you took the build over.
      Asking them first, with Request to edit, keeps their changes.
    </p>
  </div>

  {#snippet footer()}
    <div class="app-take-over__actions">
      <Button variant="ghost" disabled={taking} onclick={() => (open = false)}>Cancel</Button>
      <Button color="danger" loading={taking} onclick={onconfirm}>Take over</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  .app-take-over {
    display: flex;
    flex-direction: column;
    gap: .75rem;
  }

  .app-take-over__text {
    margin: 0;
  }

  .app-take-over__actions {
    display: flex;
    justify-content: flex-end;
    gap: .5rem;
  }
</style>
