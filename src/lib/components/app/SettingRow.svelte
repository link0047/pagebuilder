<script lang="ts">
  import type { Snippet } from "svelte";
  import type { SaveStatus } from "./settings-saver.svelte.ts";

  type Props = {
    /** Shown on the left with the description. Leave out when the control draws its own label, like a switch. */
    title?: string;
    description?: string;
    /** The save status of this row, from the saver. */
    status?: SaveStatus | null;
    /** The id the description gets, so the control can point to it with aria-describedby. */
    descriptionId?: string;
    children: Snippet;
  };

  let { title, description, status = null, descriptionId, children }: Props = $props();
</script>

<div class="app-setting-row">
  <div class="app-setting-row__main">
    {#if title}
      <div class="app-setting-row__text">
        <!-- The control carries the name for assistive technology, so this isn't read a second time. -->
        <span class="app-setting-row__title" aria-hidden="true">{title}</span>
        {#if description}
          <span id={descriptionId} class="app-setting-row__description">{description}</span>
        {/if}
      </div>
    {/if}
    <div class="app-setting-row__control">
      {@render children()}
    </div>
  </div>

  <!-- Always in the page, so a screen reader announces the text when it changes. -->
  <p
    class="app-setting-row__status"
    class:app-setting-row__status--error={status?.kind === "error"}
    role={status?.kind === "error" ? "alert" : "status"}
  >
    {status?.text ?? ""}
  </p>
</div>

<style>
  .app-setting-row {
    --app-setting-row-border: 1px solid #e3e5ea;
    --app-setting-row-description-color: #5d5d5d;
    --app-setting-row-error-color: #b42318;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding-block: 0.875rem;
    border-block-end: var(--app-setting-row-border);
  }

  .app-setting-row__main {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.5rem;
  }

  .app-setting-row__text {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 0;
  }

  .app-setting-row__title {
    font-weight: 600;
  }

  .app-setting-row__description {
    font-size: 0.875rem;
    color: var(--app-setting-row-description-color);
  }

  /* A row with a switch has no title here, so the switch takes the whole width. */
  .app-setting-row__control {
    flex: none;
  }
  .app-setting-row__main:not(:has(.app-setting-row__text)) .app-setting-row__control {
    flex: 1;
  }

  .app-setting-row__status {
    margin: 0;
    font-size: 0.875rem;
    color: var(--app-setting-row-description-color);
  }

  .app-setting-row__status:empty {
    display: none;
  }

  .app-setting-row__status--error {
    color: var(--app-setting-row-error-color);
  }
</style>
