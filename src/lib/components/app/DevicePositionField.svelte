<script lang="ts">
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import DeviceStatus from "./DeviceStatus.svelte";
  import DeviceTabs from "./DeviceTabs.svelte";
  import SwitchField from "./SwitchField.svelte";
  import { parentOf, resolveChain, type Device } from "./device-field";

  type Key = "x" | "y";

  type Props = {
    /** Where the settings live: "props.freeform" holds enabled and "props.freeform.tablet.x". */
    path: string;
    disabled?: boolean;
    read: (path: string) => unknown;
    write: (path: string, value: unknown) => void;
    clear: (path: string) => void;
  };

  let { path, disabled = false, read, write, clear }: Props = $props();

  // What a CTA shows before anything is stored: centered, to match CtaLink
  const FALLBACKS: Record<Key, number> = { x: 50, y: 50 };
  const KEYS = Object.keys(FALLBACKS) as Key[];

  const enabled = $derived(read(`${path}.enabled`) === true || read(`${path}.enabled`) === "true");

  const pathOf = (d: Device, key: Key) => `${path}.${d}.${key}`;

  function own(d: Device, key: Key): number | undefined {
    const raw = read(pathOf(d, key));
    if (raw === "" || raw == null) return undefined;
    const n = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : undefined;
  }

  const resolve = (d: Device, key: Key) => resolveChain<number>(d, (item) => own(item, key), FALLBACKS[key]);

  function edit(d: Device, key: Key, raw: string): void {
    if (disabled) return;
    const text = raw.trim();
    const n = Number(text);
    // Empty or unusable means "inherit", so the value is removed instead of stored.
    if (text === "" || !Number.isFinite(n)) clear(pathOf(d, key));
    else write(pathOf(d, key), Math.min(100, Math.max(0, Math.round(n * 10) / 10)));
  }

  const hasOverrides = (d: Device) => d !== "mobile" && KEYS.some((key) => own(d, key) !== undefined);

  function resetAll(d: Device): void {
    for (const key of KEYS) clear(pathOf(d, key));
  }
</script>

{#snippet field(d: Device, key: Key, label: string)}
  <Textfield
    {label}
    type="number"
    shape="curved"
    {disabled}
    min={0}
    max={100}
    step={1}
    placeholder={resolve(d, key).value?.toString() ?? ""}
    variant={own(d, key) !== undefined ? "outlined" : "filled"}
    value={own(d, key) ?? ""}
    oninput={(event: Event) => edit(d, key, (event.target as HTMLInputElement).value)}
  >
    {#snippet trailing()}<span class="app-device-position__unit">%</span>{/snippet}
  </Textfield>
{/snippet}

<div class="app-device-position">
  <SwitchField
    label="Free-form position"
    description="Moves it anywhere in the Hero or card instead of keeping it in the normal flow."
    {disabled}
    bind:checked={() => enabled, (next) => !disabled && write(`${path}.enabled`, next)}
  />

  {#if enabled}
    <DeviceTabs noun="position" {hasOverrides}>
      {#snippet panel(d)}
        {#if d !== "mobile"}
          <div class="app-device-position__status">
            <DeviceStatus
              device={d}
              overridden={hasOverrides(d)}
              source={parentOf(d)}
              subject="position"
              {disabled}
              onreset={() => resetAll(d)}
            />
          </div>
        {/if}

        <div class="app-device-position__grid">
          {@render field(d, "x", "X (across)")}
          {@render field(d, "y", "Y (down)")}
        </div>

        <p class="app-device-position__hint">
          0% is the left or top edge and 100% the right or bottom edge. The button stays inside the Hero or card at
          both ends. Leave a field empty to carry it over from the device before.
        </p>
      {/snippet}
    </DeviceTabs>
  {/if}
</div>

<style>
  /* ── Variables ── */
  .app-device-position {
    --app-device-position-gap: 1rem;
    --app-device-position-grid-gap: .75rem;
    --app-device-position-muted-color: #5d5d5d;

    /* Room inside the input for the unit text that sits on its right */
    --wcag-ui-textfield-icon-size: 3.25rem;
    --wcag-ui-field-label-font-weight: 600;
  }

  /* ── Base ── */
  .app-device-position {
    display: flex;
    flex-flow: column nowrap;
    gap: var(--app-device-position-gap);
    min-width: 0;
  }

  /* ── Elements ── */
  .app-device-position__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--app-device-position-grid-gap);
  }

  .app-device-position__status {
    display: flex;
    justify-content: flex-start;
  }

  .app-device-position__unit {
    color: var(--app-device-position-muted-color);
    font-size: .875rem;
    white-space: nowrap;
  }

  .app-device-position__hint {
    margin: 0;
    font-size: .8125rem;
    line-height: 1.4;
    color: var(--app-device-position-muted-color);
  }
</style>
