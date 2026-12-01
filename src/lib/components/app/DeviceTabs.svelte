<script lang="ts">
  import type { Snippet } from "svelte";

  import Tabs from "#lib/components/wcag-ui/Tabs.svelte";
  import TabList from "#lib/components/wcag-ui/TabList.svelte";
  import Tab from "#lib/components/wcag-ui/Tab.svelte";
  import TabPanel from "#lib/components/wcag-ui/TabPanel.svelte";
  import { DEVICES, labelOf, parentOf, type Device } from "./device-field";

  type Props = {
    /** What the field is called in the notice, e.g. "size" or "position". */
    noun: string;
    /** Whether this device stores any value of its own. Drives the notice text. */
    hasOverrides?: (device: Device) => boolean;
    /** The content of one device's tab. */
    panel: Snippet<[Device]>;
  };

  let { noun, hasOverrides = () => false, panel }: Props = $props();

  let device = $state<string>("mobile");
</script>

<div class="app-device-tabs">
  <Tabs
    bind:value={device}
    variant="enclosed"
    size="md"
    fullWidth
    style="--wcag-ui-tabs-container-radius: .75rem; --wcag-ui-tabs-panel-padding-inline: 0; --wcag-ui-tabs-panel-padding-block: 0; gap: .75rem;"
  >
    <TabList aria-label="Device">
      {#each DEVICES as d (d.id)}
        <Tab value={d.id}>{d.label}</Tab>
      {/each}
    </TabList>

    {#each DEVICES as d (d.id)}
      <TabPanel value={d.id}>
        <div class="app-device-tabs__stack">
          {#if d.id === "mobile"}
            <p class="app-device-tabs__intro">
              Set the {noun} for Mobile first. Tablet and Desktop carry it over until you change them.
            </p>
          {:else if hasOverrides(d.id)}
            <p class="app-device-tabs__notice">
              {d.label} carries over the {noun} from {labelOf(parentOf(d.id))} except for the settings marked
              override.
            </p>
          {:else}
            <p class="app-device-tabs__notice">
              {d.label} uses the {noun} from {labelOf(parentOf(d.id))} until you change it.
            </p>
          {/if}

          {@render panel(d.id)}
        </div>
      </TabPanel>
    {/each}
  </Tabs>
</div>

<style>
  /* ── Variables ── */
  .app-device-tabs {
    /* One value styles every label in the field: Field and InlineField both read it */
    --wcag-ui-field-label-font-weight: 600;
    --wcag-ui-textfield-input-border-color: #c9cdd2;

    --app-device-tabs-gap: 1rem;
    --app-device-tabs-notice-bg-color: #eaf1fc;
    --app-device-tabs-notice-border-color: #bcd0f0;
    --app-device-tabs-notice-color: #1e3a6a;
    --app-device-tabs-intro-color: #5d5d5d;
  }

  /* ── Base ── */
  .app-device-tabs {
    min-width: 0;
    font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
    color: #212121;
  }

  /* Tab corners sit inside the .75rem list: .75rem minus its .25rem padding. */
  .app-device-tabs :global(.wcag-ui-tabs__tab--enclosed) {
    border-radius: .5rem;
  }

  .app-device-tabs__stack {
    display: flex;
    flex-flow: column nowrap;
    gap: var(--app-device-tabs-gap);
  }

  .app-device-tabs__intro,
  .app-device-tabs__notice {
    margin: 0;
    font-size: .875rem;
    line-height: 1.4;
  }

  .app-device-tabs__intro {
    color: var(--app-device-tabs-intro-color);
  }

  .app-device-tabs__notice {
    padding: .625rem .875rem;
    border: 1px solid var(--app-device-tabs-notice-border-color);
    border-radius: .75rem;
    background-color: var(--app-device-tabs-notice-bg-color);
    color: var(--app-device-tabs-notice-color);
  }

  @media (forced-colors: active) {
    .app-device-tabs__notice {
      border-color: CanvasText;
      background-color: Canvas;
      color: CanvasText;
    }
  }
</style>
