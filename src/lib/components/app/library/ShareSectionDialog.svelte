<script lang="ts">
  import { untrack } from "svelte";
  import { setSavedSectionSharing } from "#lib/api/saved-sections.remote.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import type { BrandId, SavedSectionVisibility } from "#lib/types/builds.types.ts";
  import VisibilityChoice from "./VisibilityChoice.svelte";

  type Props = {
    open: boolean;
    section: { id: string; name: string; brand: BrandId; visibility: SavedSectionVisibility } | null;
    /** Called once the new setting is saved. */
    onchanged: (visibility: SavedSectionVisibility) => void;
  };

  let { open = $bindable(false), section, onchanged }: Props = $props();

  const uid = $props.id();

  let choice = $state<SavedSectionVisibility>("private");
  let error = $state("");
  let saving = $state(false);

  $effect(() => {
    if (!open) return;
    untrack(() => {
      choice = section?.visibility ?? "private";
      error = "";
    });
  });

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!section || saving) return;
    if (choice === section.visibility) {
      open = false;
      return;
    }

    saving = true;
    error = "";
    try {
      await setSavedSectionSharing({ id: section.id, visibility: choice });
      open = false;
      onchanged(choice);
    } catch (failure) {
      console.error("Failed to change who can use the saved section:", failure);
      error = (failure as { body?: { message?: string } })?.body?.message ?? "Couldn't change it. Try again.";
    } finally {
      saving = false;
    }
  }
</script>

<Dialog title="Sharing settings" bind:open closeOnEsc={!saving}>
  <form id="{uid}-form" class="app-share-section" onsubmit={save}>
    <p class="app-share-section__intro">
      Choose who can find <strong>{section?.name}</strong> in the library and insert it into their builds.
    </p>

    {#if section}
      <VisibilityChoice bind:value={choice} brand={section.brand} />
    {/if}

    <p class="app-share-section__note">
      People who already inserted it keep their copy whatever you choose.
    </p>

    {#if error}
      <p class="app-share-section__error" role="alert">{error}</p>
    {/if}
  </form>

  {#snippet footer()}
    <div class="app-share-section__actions">
      <Button variant="ghost" onclick={() => (open = false)} disabled={saving}>Cancel</Button>
      <Button color="primary" type="submit" form="{uid}-form" loading={saving}>Save</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  :root {
    --app-share-section-muted-color: #5d5d5d;
    --app-share-section-error-color: #b22327;
  }

  .app-share-section {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .app-share-section__intro,
  .app-share-section__note,
  .app-share-section__error {
    margin: 0;
    font-size: .875rem;
    line-height: 1.5;
  }

  .app-share-section__note {
    color: var(--app-share-section-muted-color);
    font-size: .8125rem;
  }

  .app-share-section__error {
    color: var(--app-share-section-error-color);
  }

  .app-share-section__actions {
    display: flex;
    justify-content: flex-end;
    gap: .75rem;
  }
</style>
