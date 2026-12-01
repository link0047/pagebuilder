<script lang="ts">
  import Banner from "#lib/components/wcag-ui/Banner.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import { getAppState } from "./app-state.svelte";

  const appState = getAppState();
  const preview = $derived(appState.versionPreview);

  // Shown until something else replaces it, like the messages in the sheets.
  let failure = $state<string | null>(null);
  let working = $state(false);

  const resetsStatus = $derived(["In Review", "Approved", "Ready"].includes(appState.buildStatus ?? ""));
  const blocked = $derived(appState.isViewOnly || appState.isDirty);

  const when = $derived(
    preview
      ? new Date(preview.at).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
      : "",
  );

  async function restore() {
    if (!preview || working) return;
    working = true;
    failure = null;
    try {
      await preview.restore();
    } catch (error) {
      failure = (error as Error).message;
    } finally {
      working = false;
    }
  }
</script>

{#if preview}
  <Banner class="app-version-preview-banner">
    {#snippet icon()}
      <Icon size={24}><use href="#eye" /></Icon>
    {/snippet}

    <div class="app-version-preview-banner__body">
      <p class="app-version-preview-banner__text">
        <strong>Viewing “{preview.title}” from {when}.</strong>
        This is an earlier version, so nothing here can be edited.
        {#if appState.isDirty}
          You have unsaved changes. Go back to the current version, save them, then restore.
        {:else if appState.isViewOnly}
          Someone else is editing, so it can't be restored now.
        {:else if resetsStatus}
          Restoring moves this build from {appState.buildStatus} back to Draft.
        {/if}
      </p>
      <p class={["app-version-preview-banner__failure"]} role="status">{failure ?? ""}</p>
      <div class="app-version-preview-banner__actions">
        <Button size="sm" color="primary" loading={working} disabled={blocked} onclick={restore}>Restore this version</Button>
        <Button size="sm" variant="outlined" color="neutral" disabled={working} onclick={() => appState.endVersionPreview()}>Back to current</Button>
        <Button size="sm" variant="ghost" color="neutral" disabled={working} onclick={() => preview.browse()}>Choose another version</Button>
      </div>
    </div>
  </Banner>
{/if}

<style>
  /* The class is passed to Banner, so it has to be global to reach the element. */
  :global(.app-version-preview-banner) {
    --wcag-ui-banner-bg-color: #fff4d6;
    --wcag-ui-banner-color: #4a3600;
    --wcag-ui-banner-padding-block: .625rem;
    --wcag-ui-banner-padding-inline: 1rem;
    --wcag-ui-banner-gap: .75rem;
    border-block-end: 1px solid #f0dca0;
  }

  .app-version-preview-banner__body {
    display: flex;
    flex-direction: column;
    gap: .375rem;
  }

  .app-version-preview-banner__text {
    margin: 0;
  }

  /* Always takes its line, so an error appearing doesn't move the buttons. */
  .app-version-preview-banner__failure {
    min-height: 1.25rem;
    margin: 0;
    color: #b22327;
    font-weight: 600;
  }

  .app-version-preview-banner__actions {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem;
  }
</style>
