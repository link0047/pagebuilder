<script lang="ts">
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import Tabs from "#lib/components/wcag-ui/Tabs.svelte";
  import TabList from "#lib/components/wcag-ui/TabList.svelte";
  import Tab from "#lib/components/wcag-ui/Tab.svelte";
  import TabPanel from "#lib/components/wcag-ui/TabPanel.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import AnchorPicker, { ANCHORS, type Anchor } from "#lib/components/app/AnchorPicker.svelte";
  import SpanControl from "#lib/components/app/SpanControl.svelte";
  import SwitchField from "#lib/components/app/SwitchField.svelte";
  import type { DeviceLayoutPaths } from "./control-schema";

  const DEVICES = [
    { id: "mobile", label: "Mobile" },
    { id: "tablet", label: "Tablet" },
    { id: "desktop", label: "Desktop" },
  ] as const;

  type Device = (typeof DEVICES)[number]["id"];
  type Key = keyof DeviceLayoutPaths;

  /** What each key holds once decoded from the stored value. */
  type Values = { columns: number; rows: number; hidden: boolean; placement: Anchor; padding: string };

  type Props = {
    /** Where each setting lives, without the device. "props.spanColumn" reads "props.spanColumn.tablet". */
    paths: DeviceLayoutPaths;
    columns?: number;
    maxRows?: number;
    disabled?: boolean;
    read: (path: string) => unknown;
    write: (path: string, value: unknown) => void;
    /** Removes the stored value, so the device inherits again. */
    clear: (path: string) => void;
  };

  const uid = $props.id();

  let { paths, columns = 12, maxRows = 2, disabled = false, read, write, clear }: Props = $props();

  let device = $state<string>("mobile");

  // Mobile is the base, so these are what it shows before anything is stored.
  const FALLBACKS: Values = { columns: 6, rows: 1, hidden: false, placement: "top-left", padding: "" };
  const PADDING_PLACEHOLDER = "0.5rem";

  // The saved content calls the middle-left and middle-right cells "inline-left" and "inline-right".
  const STORED_TO_ANCHOR: Record<string, Anchor> = { "inline-left": "middle-left", "inline-right": "middle-right" };
  const ANCHOR_TO_STORED: Record<string, string> = { "middle-left": "inline-left", "middle-right": "inline-right" };

  /** Stored value to what the controls use. undefined means nothing is stored for that device. */
  function decode<K extends Key>(key: K, raw: unknown): Values[K] | undefined {
    switch (key) {
      case "columns":
      case "rows": {
        // Stored as "span 6"; a bare number is accepted too.
        const n = typeof raw === "number" ? raw : typeof raw === "string" ? Number(/\d+/.exec(raw)?.[0]) : NaN;
        return (Number.isFinite(n) && n > 0 ? n : undefined) as Values[K] | undefined;
      }
      case "hidden":
        return (typeof raw === "boolean" ? raw : undefined) as Values[K] | undefined;
      case "placement": {
        if (typeof raw !== "string" || raw === "") return undefined;
        const anchor = STORED_TO_ANCHOR[raw] ?? raw;
        return ((ANCHORS as readonly string[]).includes(anchor) ? anchor : undefined) as Values[K] | undefined;
      }
      default:
        return (typeof raw === "string" && raw.trim() !== "" ? raw : undefined) as Values[K] | undefined;
    }
  }

  function encode<K extends Key>(key: K, value: Values[K]): unknown {
    if (key === "columns" || key === "rows") return `span ${value}`;
    if (key === "placement") return ANCHOR_TO_STORED[value as string] ?? value;
    return value;
  }

  function pathOf(d: Device, key: Key): string {
    return `${paths[key]}.${d}`;
  }

  /** The value stored for this device, if any. */
  function own<K extends Key>(d: Device, key: K): Values[K] | undefined {
    return decode(key, read(pathOf(d, key)));
  }

  // A card with no spanColumn at all renders 6 / 4 / 3 columns. Once any size is stored, the others inherit.
  const DEFAULT_COLUMNS: Record<Device, number> = { mobile: 6, tablet: 4, desktop: 3 };

  type Source = Device | "default";

  /**
   * What the device shows, mirroring EditorialCard: its own value, else the nearest one below it
   * (Desktop falls back to Tablet, then Mobile). Two exceptions the card makes itself:
   * visibility never inherits, and columns use the 6 / 4 / 3 defaults until one is stored.
   */
  function resolve<K extends Key>(d: Device, key: K): { value: Values[K]; source: Source } {
    if (key === "hidden") {
      const value = own(d, key);
      return { value: value ?? FALLBACKS[key], source: value === undefined ? "default" : d };
    }

    if (key === "columns" && !DEVICES.some((item) => own(item.id, key) !== undefined)) {
      return { value: DEFAULT_COLUMNS[d] as unknown as Values[K], source: "default" };
    }

    for (let i = DEVICES.findIndex((item) => item.id === d); i >= 0; i--) {
      const value = own(DEVICES[i].id, key);
      if (value !== undefined) return { value, source: DEVICES[i].id };
    }

    return { value: FALLBACKS[key], source: "mobile" };
  }

  function set<K extends Key>(d: Device, key: K, value: Values[K]): void {
    // An empty padding means "inherit", so it removes the value instead of storing "".
    if (key === "padding" && value === "") {
      clear(pathOf(d, key));
      return;
    }

    // The first stored column span would make the other sizes inherit it instead of using their
    // 6 / 4 / 3 defaults, so they keep what they show now by storing it with this one.
    if (key === "columns" && !DEVICES.some((item) => own(item.id, key) !== undefined)) {
      for (const item of DEVICES) {
        if (item.id !== d) write(pathOf(item.id, key), encode("columns", DEFAULT_COLUMNS[item.id]));
      }
    }

    write(pathOf(d, key), encode(key, value));
  }

  function reset(d: Device, key: Key): void {
    clear(pathOf(d, key));
  }

  const KEYS = Object.keys(FALLBACKS) as Key[];

  function hasOverrides(d: Device): boolean {
    return d !== "mobile" && KEYS.some((key) => own(d, key) !== undefined);
  }

  function resetAll(d: Device): void {
    for (const key of KEYS) reset(d, key);
  }

  function labelOf(d: Device): string {
    return DEVICES.find((item) => item.id === d)?.label ?? d;
  }

  /** The device a Tablet or Desktop value is measured against. */
  function parentOf(d: Device): Device {
    return d === "desktop" ? "tablet" : "mobile";
  }
</script>

<!-- What sits next to a label: "Same as Mobile", or the override chip with a Reset button. -->
{#snippet status(d: Device, key: Key, subject: string)}
  {#if d !== "mobile"}
    {#if own(d, key) !== undefined}
      <Chip size="xs" class="app-device-layout__chip app-device-layout__chip--override">
        {#snippet start()}<span class="app-device-layout__dot"></span>{/snippet}
        {labelOf(d)} override
      </Chip>
      {#if !disabled}
        <button
          type="button"
          class="app-device-layout__reset"
          aria-label="Reset {subject} to {labelOf(parentOf(d))}"
          onclick={() => reset(d, key)}
        >
          Reset
        </button>
      {/if}
    {:else}
      {@const source = resolve(d, key).source}
      <Chip size="xs" color="secondary" class="app-device-layout__chip">
        {source === "default" ? "Default" : `Same as ${labelOf(source)}`}
      </Chip>
    {/if}
  {/if}
{/snippet}

<div class="app-device-layout">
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
        <div class="app-device-layout__stack">
          {#if d.id === "mobile"}
            <p class="app-device-layout__intro">
              Set the layout for Mobile first. Tablet and Desktop carry it over until you change them.
            </p>
          {:else if hasOverrides(d.id)}
            <p class="app-device-layout__notice">
              {d.label} carries over {labelOf(parentOf(d.id))} except for the settings marked override. Change any
              setting to override it for {d.label} only.
            </p>
          {:else}
            <p class="app-device-layout__notice">
              Settings you don't change here carry over from {labelOf(parentOf(d.id))}. Change any setting to override
              it for {d.label} only.
            </p>
          {/if}

          <SpanControl
            {columns}
            {maxRows}
            {disabled}
            heightDescription="Rows it spans. Taller than neighbours in the same row."
            bind:value={
              () => ({ width: resolve(d.id, "columns").value, height: resolve(d.id, "rows").value }),
              (next) => {
                if (next.width !== resolve(d.id, "columns").value) set(d.id, "columns", next.width);
                if (next.height !== resolve(d.id, "rows").value) set(d.id, "rows", next.height);
              }
            }
          >
            {#snippet widthLabelTrailing()}{@render status(d.id, "columns", "Width")}{/snippet}
            {#snippet heightLabelTrailing()}{@render status(d.id, "rows", "Height")}{/snippet}
          </SpanControl>

          <div role="group" aria-labelledby="{uid}-visibility-{d.id}" class="app-device-layout__group">
            <div class="app-device-layout__heading">
              <span id="{uid}-visibility-{d.id}">Visibility</span>
              <span class="app-device-layout__status">{@render status(d.id, "hidden", "Visibility")}</span>
            </div>

            <SwitchField
              label="Hide on {d.label}"
              description={d.id === "mobile"
                ? "Removes the card at this size without deleting it."
                : `Removes the card at this size without deleting it. Hiding on ${labelOf(parentOf(d.id))} does not hide it here.`}
              {disabled}
              bind:checked={() => resolve(d.id, "hidden").value, (next) => set(d.id, "hidden", next)}
            />
          </div>

          <AnchorPicker
            label="Overlay placement"
            {disabled}
            bind:value={() => resolve(d.id, "placement").value, (next) => set(d.id, "placement", next)}
          >
            {#snippet labelTrailing()}{@render status(d.id, "placement", "Overlay placement")}{/snippet}
          </AnchorPicker>

          <Textfield
            label="Overlay padding"
            description="Space inside the overlay area."
            shape="curved"
            {disabled}
            placeholder={resolve(d.id, "padding").value || PADDING_PLACEHOLDER}
            variant={own(d.id, "padding") !== undefined ? "outlined" : "filled"}
            value={own(d.id, "padding") ?? ""}
            oninput={(event: Event) => set(d.id, "padding", (event.target as HTMLInputElement).value.trim())}
          >
            {#snippet labelTrailing()}{@render status(d.id, "padding", "Overlay padding")}{/snippet}
          </Textfield>

          {#if hasOverrides(d.id) && !disabled}
            <button
              type="button"
              class="app-device-layout__reset app-device-layout__reset--all"
              onclick={() => resetAll(d.id)}
            >
              Reset everything to {labelOf(parentOf(d.id))}
            </button>
          {/if}
        </div>
      </TabPanel>
    {/each}
  </Tabs>
</div>

<style>
  /* ── Variables ── */
  .app-device-layout {
    /* One value styles every label in the field: Field and InlineField both read it */
    --wcag-ui-field-label-font-weight: 600;
    /* Border of the text input, matching the lighter border used elsewhere */
    --wcag-ui-textfield-input-border-color: #c9cdd2;

    /* Two tiers: related controls sit close, separate settings get more room */
    --app-device-layout-section-gap: 1.5rem;
    --app-device-layout-group-gap: .5rem;

    --app-device-layout-notice-bg-color: #eaf1fc;
    --app-device-layout-notice-border-color: #bcd0f0;
    --app-device-layout-notice-color: #1e3a6a;
    --app-device-layout-intro-color: #5d5d5d;
    --app-device-layout-accent-color: #2a508f;
    --app-device-layout-override-bg-color: #e4eaf7;
  }

  /* ── Base ── */
  .app-device-layout {
    min-width: 0;
    font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
    color: #212121;
  }

  /* Tab corners sit inside the .75rem list: .75rem minus its .25rem padding. */
  .app-device-layout :global(.wcag-ui-tabs__tab--enclosed) {
    border-radius: .5rem;
  }

  .app-device-layout__stack {
    display: flex;
    flex-flow: column nowrap;
    gap: var(--app-device-layout-section-gap);
  }

  /* The note belongs to the settings under it, so it sits closer to them than they do to each other */
  .app-device-layout__intro,
  .app-device-layout__notice {
    margin: 0 0 calc(var(--app-device-layout-section-gap) * -.4);
    font-size: .875rem;
    line-height: 1.4;
  }

  .app-device-layout__intro {
    color: var(--app-device-layout-intro-color);
  }

  .app-device-layout__notice {
    padding: .625rem .875rem;
    border: 1px solid var(--app-device-layout-notice-border-color);
    border-radius: .75rem;
    background-color: var(--app-device-layout-notice-bg-color);
    color: var(--app-device-layout-notice-color);
  }

  /* ── Visibility ── */
  .app-device-layout__group {
    display: flex;
    flex-flow: column nowrap;
    gap: var(--app-device-layout-group-gap);
  }

  .app-device-layout__heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: .5rem;
    font-size: .875rem;
    /* Same weight as every other label in the field */
    font-weight: var(--wcag-ui-field-label-font-weight, 600);
    line-height: 1.4;
  }

  .app-device-layout__status {
    display: flex;
    align-items: center;
    gap: .5rem;
  }

  /* ── Chips ── */
  /* The extra class lifts these above Chip's own rules */
  .app-device-layout :global(.wcag-ui-chip.app-device-layout__chip) {
    font-weight: 600;
  }

  .app-device-layout :global(.wcag-ui-chip.app-device-layout__chip--override) {
    --wcag-ui-chip-bg-color: var(--app-device-layout-override-bg-color);
    --wcag-ui-chip-color: var(--app-device-layout-accent-color);
  }

  .app-device-layout__dot {
    inline-size: .375rem;
    block-size: .375rem;
    border-radius: 50%;
    background-color: currentColor;
  }

  /* ── Reset ── */
  .app-device-layout__reset {
    padding: 0;
    border: 0;
    background: none;
    color: var(--app-device-layout-accent-color);
    font: inherit;
    font-size: .8125rem;
    font-weight: 600;
    cursor: pointer;
  }

  .app-device-layout__reset:hover {
    text-decoration: underline;
  }

  .app-device-layout__reset:focus-visible {
    outline: 2px solid var(--wcag-ui-focus-color, #007acc);
    outline-offset: 2px;
    border-radius: .125rem;
  }

  .app-device-layout__reset--all {
    align-self: flex-start;
    font-size: .9375rem;
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .app-device-layout__notice {
      border-color: CanvasText;
      background-color: Canvas;
      color: CanvasText;
    }

    .app-device-layout__reset {
      color: LinkText;
    }
  }
</style>
