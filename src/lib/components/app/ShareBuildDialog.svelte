<script lang="ts">
  import { renderSVG } from "uqr";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import { copyToClipboard } from "#lib/utils/clipboard.ts";
  import { attempt } from "#lib/utils/attempt.ts";

  type Props = {
    open: boolean;
    /** The build to share. Nothing is shown without one. */
    buildId: string | null;
    buildName: string;
  };

  let { open = $bindable(false), buildId, buildName }: Props = $props();

  let copied = $state<"idle" | "done" | "failed">("idle");
  let input = $state<HTMLInputElement | null>(null);

  // The preview page of the build, on the address this app is running on. Empty while rendering on the server.
  const url = $derived(buildId && typeof location !== "undefined" ? `${location.origin}/preview/${buildId}` : "");

  // A phone's camera reads the code on its own, so the colours stay black on white in every theme. Medium error
  // correction survives a smudged or glary screen. The markup is made here from the address, not from anything typed.
  const qr = $derived(url ? renderSVG(url, { ecc: "M", border: 2 }) : "");

  // Starts fresh each time it opens.
  $effect(() => {
    if (open) copied = "idle";
  });

  async function copy() {
    const [error, ok] = await attempt(copyToClipboard(url));
    copied = error || !ok ? "failed" : "done";
    // Left selected, so the copy still works by hand when the clipboard was refused.
    if (copied === "failed") input?.select();
  }

  function openPreview() {
    window.open(url, "_blank", "noopener");
  }
</script>

<Dialog title="Share this build" bind:open>
  <div class="app-share">
    <p class="app-share__text">
      Scan the code with your phone's camera to see “{buildName || "this build"}” on a phone, or copy the link.
    </p>

    {#if qr}
      <div class="app-share__qr" role="img" aria-label="QR code for the preview link">
        {@html qr}
      </div>
    {/if}

    <div class="app-share__link">
      <Textfield
        bind:ref={input}
        label="Preview link"
        value={url}
        readonly
        shape="curved"
        onfocus={(event) => event.currentTarget.select()}
      />
      <Button color="primary" onclick={copy}>{copied === "done" ? "Copied" : "Copy link"}</Button>
    </div>

    <p class="app-share__status" role="status">
      {#if copied === "done"}Link copied to the clipboard.{:else if copied === "failed"}Couldn't copy it. The link is selected, so you can copy it yourself.{/if}
    </p>
  </div>

  {#snippet footer()}
    <div class="app-share__actions">
      <Button variant="outlined" color="neutral" onclick={openPreview}>Open preview</Button>
      <Button variant="ghost" onclick={() => (open = false)}>Done</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  :root {
    --app-share-qr-size: 12rem;
    --app-share-qr-border-color: #d9dce3;
    --app-share-status-color: #5d5d5d;
  }

  .app-share {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .app-share__text {
    margin: 0;
  }

  /* Always light, so the code can be read in dark themes too. */
  .app-share__qr {
    align-self: center;
    box-sizing: content-box;
    inline-size: var(--app-share-qr-size);
    block-size: var(--app-share-qr-size);
    border: 1px solid var(--app-share-qr-border-color);
    border-radius: .75rem;
    background-color: #fff;
    overflow: hidden;
  }

  .app-share__qr :global(svg) {
    display: block;
    inline-size: 100%;
    block-size: 100%;
  }

  /* The button lines up with the field, not with its label above. */
  .app-share__link {
    display: flex;
    align-items: end;
    gap: .75rem;
  }

  .app-share__link :global(.wcag-ui-field) {
    flex: 1;
    min-inline-size: 0;
  }

  .app-share__status {
    min-block-size: 1.25rem;
    margin: 0;
    color: var(--app-share-status-color);
    font-size: .875rem;
  }

  .app-share__actions {
    display: flex;
    justify-content: flex-end;
    gap: .5rem;
  }
</style>
