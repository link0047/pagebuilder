<script lang="ts">
  import { deleteSavedSection } from "#lib/api/saved-sections.remote.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import { plural } from "#lib/utils/format.ts";

  type Props = {
    open: boolean;
    section: { id: string; name: string } | null;
    /** How many builds hold a copy of it. */
    usedIn: number;
    /** Called once it is deleted. */
    ondeleted: () => void;
  };

  let { open = $bindable(false), section, usedIn, ondeleted }: Props = $props();

  let error = $state("");
  let deleting = $state(false);

  // A message from an earlier try doesn't come back with the dialog.
  $effect(() => {
    if (open) error = "";
  });

  async function confirm() {
    if (!section || deleting) return;

    deleting = true;
    error = "";
    try {
      await deleteSavedSection({ id: section.id });
      open = false;
      ondeleted();
    } catch (failure) {
      console.error("Failed to delete the saved section:", failure);
      error = (failure as { body?: { message?: string } })?.body?.message ?? "Couldn't delete it. Try again.";
    } finally {
      deleting = false;
    }
  }
</script>

<Dialog title={`Delete “${section?.name ?? ""}”?`} bind:open closeOnEsc={!deleting}>
  <div class="app-delete-section">
    {#if usedIn > 0}
      <p class="app-delete-section__text">
        It was inserted into <strong>{plural(usedIn, "build")}</strong>. Those builds keep their copy as a normal
        section, and nothing in them changes.
      </p>
    {:else}
      <p class="app-delete-section__text">No build has used it yet.</p>
    {/if}
    <p class="app-delete-section__text app-delete-section__text--muted">
      This cannot be undone. Only the owner and admins can delete a saved section.
    </p>

    {#if error}
      <p class="app-delete-section__error" role="alert">{error}</p>
    {/if}
  </div>

  {#snippet footer()}
    <div class="app-delete-section__actions">
      <Button variant="ghost" onclick={() => (open = false)} disabled={deleting}>Cancel</Button>
      <Button color="danger" onclick={confirm} loading={deleting}>Delete saved section</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  .app-delete-section {
    display: flex;
    flex-direction: column;
    gap: .75rem;
  }

  .app-delete-section__text,
  .app-delete-section__error {
    margin: 0;
    font-size: .875rem;
    line-height: 1.5;
  }

  .app-delete-section__text--muted {
    color: #5d5d5d;
  }

  .app-delete-section__error {
    color: #b22327;
  }

  .app-delete-section__actions {
    display: flex;
    justify-content: flex-end;
    gap: .75rem;
  }
</style>
