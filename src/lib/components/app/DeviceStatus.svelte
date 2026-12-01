<script lang="ts">
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import { labelOf, parentOf, type Device, type Source } from "./device-field";

  type Props = {
    device: Device;
    /** True when this device stores its own value. */
    overridden: boolean;
    /** Where the shown value comes from when it is not overridden. */
    source?: Source;
    /** Names the thing being reset, for the Reset button's accessible name. */
    subject: string;
    disabled?: boolean;
    onreset: () => void;
  };

  let { device, overridden, source = "default", subject, disabled = false, onreset }: Props = $props();
</script>

<!-- Mobile is the base, so it has nothing to inherit and shows no status. -->
{#if device !== "mobile"}
  <span class="app-device-status">
    {#if overridden}
      <Chip size="xs" class="app-device-status__chip app-device-status__chip--override">
        {#snippet start()}<span class="app-device-status__dot"></span>{/snippet}
        {labelOf(device)} override
      </Chip>
      {#if !disabled}
        <button
          type="button"
          class="app-device-status__reset"
          aria-label="Reset {subject} to {labelOf(parentOf(device))}"
          onclick={onreset}
        >
          Reset
        </button>
      {/if}
    {:else}
      <Chip size="xs" color="secondary" class="app-device-status__chip">
        {source === "default" ? "Default" : `Same as ${labelOf(source)}`}
      </Chip>
    {/if}
  </span>
{/if}

<style>
  /* ── Variables ── */
  .app-device-status {
    --app-device-status-accent-color: #2a508f;
    --app-device-status-override-bg-color: #e4eaf7;
  }

  /* ── Base ── */
  .app-device-status {
    display: inline-flex;
    align-items: center;
    gap: .5rem;
  }

  /* ── Elements ── */
  /* The extra class lifts these above Chip's own rules */
  .app-device-status :global(.wcag-ui-chip.app-device-status__chip) {
    font-weight: 600;
  }

  .app-device-status :global(.wcag-ui-chip.app-device-status__chip--override) {
    --wcag-ui-chip-bg-color: var(--app-device-status-override-bg-color);
    --wcag-ui-chip-color: var(--app-device-status-accent-color);
  }

  .app-device-status__dot {
    inline-size: .375rem;
    block-size: .375rem;
    border-radius: 50%;
    background-color: currentColor;
  }

  .app-device-status__reset {
    padding: 0;
    border: 0;
    background: none;
    color: var(--app-device-status-accent-color);
    font: inherit;
    font-size: .8125rem;
    font-weight: 600;
    cursor: pointer;
  }

  .app-device-status__reset:hover {
    text-decoration: underline;
  }

  .app-device-status__reset:focus-visible {
    outline: 2px solid var(--wcag-ui-focus-color, #007acc);
    outline-offset: 2px;
    border-radius: .125rem;
  }

  @media (forced-colors: active) {
    .app-device-status__reset {
      color: LinkText;
    }
  }
</style>
