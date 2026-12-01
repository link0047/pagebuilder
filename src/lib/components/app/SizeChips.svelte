<script lang="ts">
  import { toPx } from "./page-spacing";

  type Chip = { label: string; value: string };

  type Props = {
    label: string;
    chips: Chip[];
    /** What is stored: a length, an older named size, or nothing. */
    value?: unknown;
    /** Older named sizes as px ({ sm: 20 }), so they light the matching chip. */
    legacyTokens?: Record<string, number>;
    /** The first chip clears the value so the size follows its default again. */
    clearLabel?: string;
    disabled?: boolean;
    onpick?: (value: string) => void;
    onclear?: () => void;
  };

  let { label, chips, value, legacyTokens = {}, clearLabel = "Default", disabled = false, onpick, onclear }: Props = $props();

  const labelId = $props.id();
  const unset = $derived(value === undefined || value === null || value === "");
  const px = $derived(unset ? null : (legacyTokens[String(value)] ?? toPx(value)));
</script>

<div class="app-size-chips">
  <span id={labelId} class="app-size-chips__label">{label}</span>
  <div class="app-size-chips__row" role="group" aria-labelledby={labelId}>
    <button type="button" class="app-size-chips__chip" aria-pressed={unset} {disabled} onclick={() => onclear?.()}>
      {clearLabel}
    </button>
    {#each chips as chip (chip.value)}
      <button type="button" class="app-size-chips__chip" aria-pressed={px !== null && px === toPx(chip.value)} {disabled} onclick={() => onpick?.(chip.value)}>
        {chip.label}
      </button>
    {/each}
  </div>
</div>

<style>
  .app-size-chips { display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
  .app-size-chips__label { font-size: 0.875rem; font-weight: 500; }
  .app-size-chips__row { display: flex; flex-wrap: wrap; gap: 0.375rem; }
  .app-size-chips__chip {
    padding: 0.25rem 0.625rem; border: 1px solid #d5d8dd; border-radius: 999px;
    background: #fff; color: #1f1f1f; font: inherit; font-size: 0.8125rem; cursor: pointer;
  }
  .app-size-chips__chip:hover:not(:disabled) { border-color: #9aa0a8; }
  .app-size-chips__chip[aria-pressed="true"] { background: #212121; border-color: #212121; color: #fff; }
  .app-size-chips__chip:focus-visible { outline: 2px solid #1f6feb; outline-offset: 2px; }
  .app-size-chips__chip:disabled { opacity: 0.5; cursor: default; }
</style>
