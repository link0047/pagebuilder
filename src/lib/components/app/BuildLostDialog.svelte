<script lang="ts">
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import type { LostBuild } from "#lib/components/app/handoff.svelte.ts";

  type Props = {
    lost: LostBuild;
    ondismiss: () => void;
  };

  let { lost, ondismiss }: Props = $props();

  // Rendered only while there is something to tell, so it opens as it mounts.
  let open = $state(true);
  let copied = $state<"idle" | "done" | "failed">("idle");

  $effect(() => {
    if (!open) ondismiss();
  });

  async function copyChanges() {
    if (!lost.unsaved) return;
    try {
      await navigator.clipboard.writeText(lost.unsaved);
      copied = "done";
    } catch {
      copied = "failed";
    }
  }
</script>

<Dialog title="{lost.byName} is now editing this build" bind:open>
  <div class="app-build-lost">
    {#if lost.kind === "taken_over"}
      <p class="app-build-lost__text">
        <strong>{lost.byName}</strong>, an admin, took this build over. You can still look around, comment and copy
        code. Their changes show up here as they make them.
      </p>
    {:else}
      <p class="app-build-lost__text">
        <strong>{lost.byName}</strong> started editing while you were away, so the build moved to them. You can still
        look around, comment and copy code.
      </p>
    {/if}

    {#if lost.unsaved}
      <p class="app-build-lost__text">
        You had changes that weren't saved. They aren't in the build, and what you see now is the saved version.
        Copy them to keep a record of what you did.
      </p>
      <div class="app-build-lost__copy">
        <Button variant="outlined" color="neutral" onclick={copyChanges}>Copy my unsaved changes</Button>
        <span class="app-build-lost__status" role="status">
          {#if copied === "done"}Copied.{:else if copied === "failed"}Couldn't copy. Select the text and copy it yourself.{/if}
        </span>
      </div>
    {/if}
  </div>

  {#snippet footer()}
    <div class="app-build-lost__actions">
      <Button color="primary" onclick={() => (open = false)}>OK</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  .app-build-lost {
    display: flex;
    flex-direction: column;
    gap: .75rem;
  }

  .app-build-lost__text {
    margin: 0;
  }

  .app-build-lost__copy {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .75rem;
  }

  .app-build-lost__status {
    font-size: .875rem;
  }

  .app-build-lost__actions {
    display: flex;
    justify-content: flex-end;
  }
</style>
