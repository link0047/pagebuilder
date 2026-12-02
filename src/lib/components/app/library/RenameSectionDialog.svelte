<script lang="ts">
  import { untrack } from "svelte";
  import { renameSavedSection } from "#lib/api/saved-sections.remote.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";

  type Props = {
    open: boolean;
    section: { id: string; name: string } | null;
    /** Called once the new name is saved. */
    onrenamed: (name: string) => void;
  };

  let { open = $bindable(false), section, onrenamed }: Props = $props();

  const formId = $props.id();

  let name = $state("");
  let error = $state("");
  let saving = $state(false);

  // Starts from the current name each time it opens.
  $effect(() => {
    if (!open) return;
    untrack(() => {
      name = section?.name ?? "";
      error = "";
    });
  });

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!section || saving) return;

    const next = name.trim();
    if (!next) {
      error = "Enter a name";
      return;
    }
    if (next === section.name) {
      open = false;
      return;
    }

    saving = true;
    error = "";
    try {
      await renameSavedSection({ id: section.id, name: next });
      open = false;
      onrenamed(next);
    } catch (failure) {
      console.error("Failed to rename the saved section:", failure);
      error = (failure as { body?: { message?: string } })?.body?.message ?? "Couldn't rename it. Try again.";
    } finally {
      saving = false;
    }
  }
</script>

<Dialog title="Rename saved section" bind:open closeOnEsc={!saving}>
  <form id={formId} onsubmit={save} novalidate>
    <Textfield
      label="Name"
      shape="curved"
      maxlength={120}
      value={name}
      oninput={(event: Event) => (name = (event.target as HTMLInputElement).value)}
      {error}
    />
  </form>

  {#snippet footer()}
    <div class="app-library-dialog__actions">
      <Button variant="ghost" onclick={() => (open = false)} disabled={saving}>Cancel</Button>
      <Button color="primary" type="submit" form={formId} loading={saving}>Save</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  .app-library-dialog__actions {
    display: flex;
    justify-content: flex-end;
    gap: .75rem;
  }
</style>
