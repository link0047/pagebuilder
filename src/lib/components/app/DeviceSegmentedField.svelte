<script lang="ts">
  import DeviceStatus from "./DeviceStatus.svelte";
  import DeviceTabs from "./DeviceTabs.svelte";
  import SegmentedField from "./SegmentedField.svelte";
  import { labelOf, parentOf, resolveChain, type Device } from "./device-field";

  type Option = { value: string; text: string };

  type Props = {
    /** Where the per-device values live: "props.size" reads and writes "props.size.tablet". */
    path: string;
    label: string;
    options: Option[];
    /** What Mobile shows before anything is stored. */
    fallback: string;
    description?: string;
    disabled?: boolean;
    read: (path: string) => unknown;
    write: (path: string, value: unknown) => void;
    /** Removes a stored value, so the device inherits again. */
    clear: (path: string) => void;
  };

  const uid = $props.id();

  let { path, label, options, fallback, description, disabled = false, read, write, clear }: Props = $props();

  const isOption = (value: unknown): value is string =>
    typeof value === "string" && options.some((option) => option.value === value);

  /**
   * The value stored for this device, if any. The renderer also accepts one plain value for every
   * device, which it reads as the Mobile value, so a stored string counts as Mobile's.
   */
  function own(d: Device): string | undefined {
    const root = read(path);
    if (typeof root === "string") return d === "mobile" && isOption(root) ? root : undefined;
    const value = read(`${path}.${d}`);
    return isOption(value) ? value : undefined;
  }

  const resolve = (d: Device) => resolveChain(d, own, fallback);

  function set(d: Device, value: string): void {
    if (disabled) return;
    // A plain stored value becomes the Mobile entry of a per-device map before another device is written.
    const root = read(path);
    if (typeof root === "string") write(path, isOption(root) ? { mobile: root } : {});
    write(`${path}.${d}`, value);
  }

  const hasOverrides = (d: Device) => d !== "mobile" && own(d) !== undefined;

  const textOf = (value: string) => options.find((option) => option.value === value)?.text ?? value;
</script>

<DeviceTabs noun={label.toLowerCase()} {hasOverrides}>
  {#snippet panel(d)}
    <div class="app-device-segmented">
      <div class="app-device-segmented__heading">
        <span id="{uid}-label-{d}">{label}</span>
        <DeviceStatus
          device={d}
          overridden={own(d) !== undefined}
          source={resolve(d).source}
          subject={label}
          {disabled}
          onreset={() => clear(`${path}.${d}`)}
        />
      </div>

      <SegmentedField
        {label}
        hideLabel
        {options}
        value={resolve(d).value}
        onchange={(next) => set(d, next)}
      />

      {#if d !== "mobile" && own(d) === undefined && !disabled}
        <div class="app-device-segmented__inherit">
          <p>
            {labelOf(d)} uses the {labelOf(parentOf(d))} {label.toLowerCase()} ({textOf(resolve(d).value)}) until you
            change it.
          </p>
          <button type="button" class="app-device-segmented__change" onclick={() => set(d, resolve(d).value)}>
            Change for {labelOf(d)}
          </button>
        </div>
      {/if}

      {#if description}
        <p class="app-device-segmented__description">{description}</p>
      {/if}
    </div>
  {/snippet}
</DeviceTabs>

<style>
  /* ── Variables ── */
  .app-device-segmented {
    --app-device-segmented-gap: .5rem;
    --app-device-segmented-muted-color: #5d5d5d;
    --app-device-segmented-accent-color: #2a508f;
    --app-device-segmented-border-color: #c9cdd2;
  }

  /* ── Base ── */
  .app-device-segmented {
    display: flex;
    flex-flow: column nowrap;
    gap: var(--app-device-segmented-gap);
  }

  /* ── Elements ── */
  .app-device-segmented__heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: .5rem;
    font-size: .875rem;
    font-weight: var(--wcag-ui-field-label-font-weight, 600);
    line-height: 1.4;
  }

  .app-device-segmented__inherit {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: .75rem;
  }

  .app-device-segmented__inherit p,
  .app-device-segmented__description {
    margin: 0;
    font-size: .8125rem;
    line-height: 1.4;
    color: var(--app-device-segmented-muted-color);
  }

  .app-device-segmented__change {
    flex: none;
    padding: .375rem .75rem;
    border: 1px solid var(--app-device-segmented-border-color);
    border-radius: .5rem;
    background: #fff;
    color: var(--app-device-segmented-accent-color);
    font: inherit;
    font-size: .875rem;
    font-weight: 600;
    cursor: pointer;
  }

  .app-device-segmented__change:hover {
    background-color: #f2f5fb;
  }

  .app-device-segmented__change:focus-visible {
    outline: 2px solid var(--wcag-ui-focus-color, #007acc);
    outline-offset: 2px;
  }
</style>
