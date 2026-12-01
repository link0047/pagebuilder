<script lang="ts">
  import { uploadAvatar, removeAvatar } from "#lib/api/account.remote.js";
  import { AVATAR_ACCEPT, AVATAR_MAX_SOURCE_BYTES, avatarUrl, photoToSquareDataUrl } from "#lib/utils/avatar.ts";
  import Avatar from "#lib/components/wcag-ui/Avatar.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";

  type Props = {
    /** The saved photo address, or empty when there is none. */
    image?: string | null;
    /** Shown in the circle while there is no photo. */
    initials: string;
    disabled?: boolean;
    /** Called with the new address after a photo is saved, or null after it is removed. */
    onsaved?: (image: string | null) => void;
  };

  let { image = null, initials, disabled = false, onsaved }: Props = $props();

  const hintId = $props.id();

  let input = $state<HTMLInputElement>();
  let busy = $state<"upload" | "remove" | null>(null);
  // Stays until the next action, so it is there for anyone who looks away or reads with a screen reader.
  let status = $state<{ text: string; error: boolean } | null>(null);

  // The photo can fail to load (the file was deleted, the network dropped). The initials show instead.
  let failedSrc = $state<string | null>(null);
  const shownSrc = $derived(image && failedSrc !== image ? avatarUrl(image, 64) : undefined);

  async function choose(event: Event) {
    const field = event.currentTarget as HTMLInputElement;
    const file = field.files?.[0];
    // Clearing the field lets the same file be chosen again after an error.
    field.value = "";
    if (!file) return;

    if (!AVATAR_ACCEPT.split(",").includes(file.type)) {
      status = { text: "Use a PNG, JPEG or WebP photo.", error: true };
      return;
    }
    if (file.size > AVATAR_MAX_SOURCE_BYTES) {
      status = { text: "That file is too large. Choose a photo under 25 MB.", error: true };
      return;
    }

    busy = "upload";
    status = { text: "Saving your photo…", error: false };
    try {
      const base64 = await photoToSquareDataUrl(file);
      const result = await uploadAvatar({ base64 });
      if (result.ok && result.image) {
        status = { text: "Your photo was saved.", error: false };
        onsaved?.(result.image);
      } else {
        status = { text: result.error ?? "Couldn't save your photo. Try again.", error: true };
      }
    } catch (error) {
      console.error("Failed to upload profile photo", error);
      status = { text: "Couldn't read that photo. Try a different one.", error: true };
    } finally {
      busy = null;
    }
  }

  async function remove() {
    busy = "remove";
    status = { text: "Removing your photo…", error: false };
    try {
      const result = await removeAvatar();
      if (result.ok) {
        status = { text: "Your photo was removed.", error: false };
        onsaved?.(null);
      } else {
        status = { text: result.error ?? "Couldn't remove your photo. Try again.", error: true };
      }
    } catch (error) {
      console.error("Failed to remove profile photo", error);
      status = { text: "Couldn't remove your photo. Try again.", error: true };
    } finally {
      busy = null;
    }
  }
</script>

<div class="app-avatar-uploader">
  <!-- Decorative: the name is on the page beside it, and the status below says what changed. -->
  <div class="app-avatar-uploader__preview" onerrorcapture={() => (failedSrc = image)}>
    <Avatar size="xl" shape="circle" src={shownSrc} text={initials} />
  </div>

  <div class="app-avatar-uploader__body">
    <div class="app-avatar-uploader__actions">
      <Button
        variant="outlined"
        size="sm"
        disabled={disabled || busy !== null}
        loading={busy === "upload"}
        aria-describedby={hintId}
        onclick={() => input?.click()}
      >
        {image ? "Change photo" : "Upload photo"}
      </Button>
      {#if image}
        <Button variant="ghost" size="sm" disabled={disabled || busy !== null} loading={busy === "remove"} onclick={remove}>
          Remove
        </Button>
      {/if}
    </div>

    <p id={hintId} class="app-avatar-uploader__hint">PNG, JPEG or WebP. It is cropped to a square.</p>

    <!-- Always in the page, so a screen reader announces the text when it changes. -->
    <p class="app-avatar-uploader__status" class:app-avatar-uploader__status--error={status?.error} role="status">
      {status?.text ?? ""}
    </p>
  </div>

  <!-- Opened by the button, so it stays out of the tab order. -->
  <input bind:this={input} type="file" accept={AVATAR_ACCEPT} hidden onchange={choose} />
</div>

<style>
  .app-avatar-uploader {
    --app-avatar-uploader-hint-color: #5d5d5d;
    --app-avatar-uploader-error-color: #b42318;
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .app-avatar-uploader__preview {
    flex: none;
    display: flex;
  }

  .app-avatar-uploader__body {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    min-width: 0;
  }

  .app-avatar-uploader__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .app-avatar-uploader__hint,
  .app-avatar-uploader__status {
    margin: 0;
    font-size: 0.875rem;
    color: var(--app-avatar-uploader-hint-color);
  }

  .app-avatar-uploader__status:empty {
    display: none;
  }

  .app-avatar-uploader__status--error {
    color: var(--app-avatar-uploader-error-color);
  }
</style>
