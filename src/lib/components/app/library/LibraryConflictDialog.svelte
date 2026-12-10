<script lang="ts">
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import type { LibraryItem } from "#lib/components/app/app-state.svelte.ts";

  type Props = {
    open: boolean;
    kind: LibraryItem["kind"];
    /** What is running: a save as new, or loading the latest. Both buttons wait while one works. */
    busy?: "copy" | "reload" | null;
    /** Saves what is in the editor as a new item and opens that. */
    onsaveasnew: () => void;
    /** Throws away the editor's changes and opens what is in the Library now. */
    onreload: () => void;
  };

  let { open = $bindable(false), kind, busy = null, onsaveasnew, onreload }: Props = $props();

  const label = $derived(kind === "section" ? "saved section" : "template");
</script>

<Dialog
  title="Someone else changed this {label}"
  bind:open
  closeOnOutsideClick={false}
  closeOnEsc={!busy}
  hasBackdrop={true}
  hasCloseButton={false}
>
  <div class="app-library-conflict">
    <p class="app-library-conflict__text">
      It was saved by someone else after you opened it, so your save wasn't made. Nothing in the Library has changed.
    </p>
    <p class="app-library-conflict__text">
      You can keep your changes as a new {label}, or open the latest version and lose them.
    </p>
  </div>

  {#snippet footer()}
    <div class="app-library-conflict__actions">
      <Button color="primary" loading={busy === "copy"} disabled={busy !== null} onclick={onsaveasnew}>
        Save as a new {label}
      </Button>
      <Button color="danger" variant="outlined" loading={busy === "reload"} disabled={busy !== null} onclick={onreload}>
        Open the latest and discard mine
      </Button>
      <Button variant="ghost" disabled={busy !== null} onclick={() => (open = false)}>Keep editing</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  .app-library-conflict {
    display: flex;
    flex-direction: column;
    gap: .75rem;
  }

  .app-library-conflict__text {
    margin: 0;
  }

  .app-library-conflict__actions {
    display: flex;
    flex-direction: row-reverse;
    flex-wrap: wrap;
    gap: .75rem;
  }
</style>
