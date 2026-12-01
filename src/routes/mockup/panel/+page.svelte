<script lang="ts">
  // Adjust these paths to where each piece lives in your project.
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import Tabs from "#lib/components/wcag-ui/Tabs.svelte";
  import TabList from "#lib/components/wcag-ui/TabList.svelte";
  import Tab from "#lib/components/wcag-ui/Tab.svelte";
  import TabPanel from "#lib/components/wcag-ui/TabPanel.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import ColorPicker from "#lib/components/wcag-ui/ColorPicker.svelte";
  import PropertiesPanelSection from "#lib/components/app/PropertiesPanelSection.svelte";
  import AnchorPicker, { type Anchor } from "#lib/components/app/AnchorPicker.svelte";
  import SpanControl from "#lib/components/app/SpanControl.svelte";
  import SwitchField from "#lib/components/app/SwitchField.svelte";

  const DEVICES = [
    { id: "mobile", label: "Mobile" },
    { id: "tablet", label: "Tablet" },
    { id: "desktop", label: "Desktop" },
  ] as const;

  type Device = (typeof DEVICES)[number]["id"];
  type Override = Exclude<Device, "mobile">;

  type Values = { width: number; height: number; hidden: boolean; anchor: Anchor; padding: string };
  type Key = keyof Values;

  // Mobile holds every value. Tablet and Desktop only hold what was changed for them, and fall back to Mobile for the rest.
  const base = $state<Values>({ width: 6, height: 1, hidden: false, anchor: "top-left", padding: "0.5rem" });
  const overrides = $state<Record<Override, Partial<Values>>>({
    tablet: {},
    desktop: { width: 4, padding: "1rem" },
  });

  let device = $state<string>("mobile");
  let background = $state("#ffffff");
  let textColor = $state("#212121");

  function get<K extends Key>(d: Device, key: K): Values[K] {
    return d === "mobile" ? base[key] : ((overrides[d][key] ?? base[key]) as Values[K]);
  }

  function set<K extends Key>(d: Device, key: K, value: Values[K]): void {
    if (d === "mobile") {
      base[key] = value;
    } else {
      overrides[d][key] = value;
    }
  }

  function isOverridden(d: Device, key: Key): boolean {
    return d !== "mobile" && key in overrides[d];
  }

  function hasOverrides(d: Device): boolean {
    return d !== "mobile" && Object.keys(overrides[d]).length > 0;
  }

  function reset(d: Device, key: Key): void {
    if (d !== "mobile") {
      delete overrides[d][key];
    }
  }

  function resetAll(d: Device): void {
    if (d !== "mobile") {
      overrides[d] = {};
    }
  }
</script>

<!-- What sits next to a label: "Same as Mobile", or the override chip with a Reset button. -->
{#snippet status(d: Device, key: Key, subject: string, deviceLabel: string)}
  {#if d !== "mobile"}
    {#if isOverridden(d, key)}
      <Chip size="xs" class="layout-demo__chip layout-demo__chip--override">
        {#snippet start()}<span class="layout-demo__dot"></span>{/snippet}
        {deviceLabel} override
      </Chip>
      <button
        type="button"
        class="layout-demo__reset"
        aria-label="Reset {subject} to Mobile"
        onclick={() => reset(d, key)}
      >
        Reset
      </button>
    {:else}
      <Chip size="xs" color="secondary" class="layout-demo__chip">Same as Mobile</Chip>
    {/if}
  {/if}
{/snippet}

<div class="layout-demo">
  <PropertiesPanelSection label="Layout" icon="layout">
    <Tabs
      bind:value={device}
      variant="enclosed"
      size="sm"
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
          <div class="layout-demo__stack">
            {#if d.id === "mobile"}
              <p class="layout-demo__intro">
                Set the layout for Mobile first. Tablet and Desktop use the Mobile layout until you change them.
              </p>
            {:else if hasOverrides(d.id)}
              <p class="layout-demo__notice">
                {d.label} matches Mobile except for the settings marked override. Change any setting to override it for
                {d.label} only.
              </p>
            {:else}
              <p class="layout-demo__notice">
                Nothing is changed for {d.label}, so it matches Mobile. Change any setting to override it for
                {d.label} only.
              </p>
            {/if}

            <SpanControl
              columns={12}
              maxRows={2}
              heightDescription="Rows it spans. Taller than neighbours in the same row."
              bind:value={
                () => ({ width: get(d.id, "width"), height: get(d.id, "height") }),
                (next) => {
                  if (next.width !== get(d.id, "width")) set(d.id, "width", next.width);
                  if (next.height !== get(d.id, "height")) set(d.id, "height", next.height);
                }
              }
            >
              {#snippet widthLabelTrailing()}{@render status(d.id, "width", "Width", d.label)}{/snippet}
              {#snippet heightLabelTrailing()}{@render status(d.id, "height", "Height", d.label)}{/snippet}
            </SpanControl>

            <div role="group" aria-labelledby="visibility-{d.id}" class="layout-demo__group">
              <div class="layout-demo__heading">
                <span id="visibility-{d.id}">Visibility</span>
                <span class="layout-demo__status">{@render status(d.id, "hidden", "Visibility", d.label)}</span>
              </div>

              <SwitchField
                label="Hide on {d.label}"
                description="Removes the card at this size without deleting it."
                bind:checked={() => get(d.id, "hidden"), (next) => set(d.id, "hidden", next)}
              />
            </div>

            <AnchorPicker
              label="Overlay position"
              bind:value={() => get(d.id, "anchor"), (next) => set(d.id, "anchor", next)}
            >
              {#snippet labelTrailing()}{@render status(d.id, "anchor", "Overlay position", d.label)}{/snippet}
            </AnchorPicker>

            <Textfield
              label="Overlay padding"
              description="Space inside the overlay area."
              shape="curved"
              variant={isOverridden(d.id, "padding") ? "outlined" : "filled"}
              bind:value={() => get(d.id, "padding"), (next) => set(d.id, "padding", String(next ?? ""))}
            >
              {#snippet labelTrailing()}{@render status(d.id, "padding", "Overlay padding", d.label)}{/snippet}
            </Textfield>

            {#if hasOverrides(d.id)}
              <button type="button" class="layout-demo__reset layout-demo__reset--all" onclick={() => resetAll(d.id)}>
                Reset everything to Mobile
              </button>
            {/if}
          </div>
        </TabPanel>
      {/each}
    </Tabs>
  </PropertiesPanelSection>

  <PropertiesPanelSection label="Appearance" icon="palette" summary="White, dark text" open={false}>
    <ColorPicker label="Background" bind:value={background} />
    <ColorPicker label="Text" bind:value={textColor} />
  </PropertiesPanelSection>
</div>

<style>
  .layout-demo {
    /* One value styles every label in the panel: Field, InlineField and the color picker legend all read it */
    --wcag-ui-field-label-font-weight: 600;
    /* Border of the text input, matching the lighter border used elsewhere */
    --wcag-ui-textfield-input-border-color: #c9cdd2;

    /* Two tiers: related controls sit close, separate settings get more room */
    --layout-demo-section-gap: 1.5rem;
    --layout-demo-group-gap: .5rem;

    box-sizing: border-box;
    width: min(100%, 23rem);
    border: 1px solid #e4e4e7;
    border-radius: .75rem;
    background: #fff;
    font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
    color: #212121;
  }

  /* Tab corners sit inside the .75rem list: .75rem minus its .25rem padding. */
  .layout-demo :global(.wcag-ui-tabs__tab--enclosed) {
    border-radius: .5rem;
  }

  .layout-demo__stack {
    display: flex;
    flex-flow: column nowrap;
    gap: var(--layout-demo-section-gap);
  }

  /* The note belongs to the settings under it, so it sits closer to them than they do to each other */
  .layout-demo__intro,
  .layout-demo__notice {
    margin: 0 0 calc(var(--layout-demo-section-gap) * -.4);
    font-size: .875rem;
    line-height: 1.4;
  }

  .layout-demo__intro {
    color: #5d5d5d;
  }

  .layout-demo__notice {
    padding: .625rem .875rem;
    border: 1px solid #bcd0f0;
    border-radius: .75rem;
    background-color: #eaf1fc;
    color: #1e3a6a;
  }

  /* ── Visibility ── */
  .layout-demo__group {
    display: flex;
    flex-flow: column nowrap;
    gap: var(--layout-demo-group-gap);
  }

  .layout-demo__heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: .5rem;
    font-size: .875rem;
    /* Same weight as every other label in the panel */
    font-weight: var(--wcag-ui-field-label-font-weight, 600);
    line-height: 1.4;
  }

  .layout-demo__status {
    display: flex;
    align-items: center;
    gap: .5rem;
  }

  /* ── Chips ── */
  /* The extra class lifts these above Chip's own rules */
  .layout-demo :global(.wcag-ui-chip.layout-demo__chip) {
    font-weight: 600;
  }

  .layout-demo :global(.wcag-ui-chip.layout-demo__chip--override) {
    --wcag-ui-chip-bg-color: #e4eaf7;
    --wcag-ui-chip-color: #2a508f;
  }

  .layout-demo__dot {
    inline-size: .375rem;
    block-size: .375rem;
    border-radius: 50%;
    background-color: currentColor;
  }

  /* ── Reset ── */
  .layout-demo__reset {
    padding: 0;
    border: 0;
    background: none;
    color: #2a508f;
    font: inherit;
    font-size: .8125rem;
    font-weight: 600;
    cursor: pointer;
  }

  .layout-demo__reset:hover {
    text-decoration: underline;
  }

  .layout-demo__reset:focus-visible {
    outline: 2px solid var(--wcag-ui-focus-color, #007acc);
    outline-offset: 2px;
    border-radius: .125rem;
  }

  .layout-demo__reset--all {
    align-self: flex-start;
    font-size: .9375rem;
  }
</style>
