<script lang="ts">
  type Tile = { value: string; text: string; hint?: string };

  type Props = {
    label: string;
    description?: string;
    options: Tile[];
    /** The selected value, or undefined when none match. */
    value?: string;
    disabled?: boolean;
    onchange?: (value: string) => void;
    /** Which drawing each tile gets: boxes with a gap that grows, or a page with an inset that grows. */
    art: "spacing" | "edges";
  };

  let { label, description, options, value, disabled = false, onchange, art }: Props = $props();

  const labelId = $props.id();
  const selectedIndex = $derived(options.findIndex((option) => option.value === value));
  const tabStop = $derived(Math.max(selectedIndex, 0));

  function move(event: KeyboardEvent, index: number): void {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!step || disabled) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    onchange?.(options[next].value);
    (event.currentTarget as HTMLElement).parentElement?.querySelectorAll<HTMLElement>("[role=radio]")[next]?.focus();
  }
</script>

<div class="app-preset-tiles">
  <span id={labelId} class="app-preset-tiles__label">{label}</span>
  {#if description}<span class="app-preset-tiles__description">{description}</span>{/if}
  <div class="app-preset-tiles__row" role="radiogroup" aria-labelledby={labelId}>
    {#each options as option, index (option.value)}
      <button
        type="button"
        role="radio"
        class="app-preset-tiles__tile"
        aria-checked={index === selectedIndex}
        tabindex={index === tabStop ? 0 : -1}
        {disabled}
        onclick={() => onchange?.(option.value)}
        onkeydown={(event) => move(event, index)}
      >
        <span class="app-preset-tiles__art" aria-hidden="true">{#if art === "spacing"}
            {@const gap = [3, 6, 11][index] ?? 6}
            {@const h = (38 - 2 * gap) / 3}
            <svg viewBox="0 0 48 44" fill="none" stroke="currentColor" stroke-width="1.5">
              {#each [0, 1, 2] as i}<rect x="6" y={3 + i * (h + gap)} width="36" height={h} rx="1.5" />{/each}
            </svg>
          {:else}
            {@const inset = [0, 5, 8][index] ?? 5}
            <svg viewBox="0 0 48 44" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="4" y="2" width="40" height="40" rx="2" />
              <rect x={4 + inset} y={2 + inset} width={40 - 2 * inset} height={40 - 2 * inset} rx="1" stroke-dasharray={inset === 0 ? "none" : "2 2"} />
            </svg>
          {/if}</span>
        <span class="app-preset-tiles__text">{option.text}</span>
        {#if option.hint}<span class="app-preset-tiles__hint">{option.hint}</span>{/if}
      </button>
    {/each}
  </div>
</div>

<style>
  .app-preset-tiles { display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
  .app-preset-tiles__label { font-size: 0.875rem; font-weight: 500; }
  .app-preset-tiles__description { font-size: 0.75rem; color: #5b6068; }
  .app-preset-tiles__row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; }
  .app-preset-tiles__tile {
    display: flex; flex-direction: column; align-items: center; gap: 0.125rem;
    padding: 0.5rem 0.25rem; border: 1px solid #d5d8dd; border-radius: 0.5rem;
    background: #fff; color: #1f1f1f; font: inherit; cursor: pointer;
  }
  .app-preset-tiles__tile:hover:not(:disabled) { border-color: #9aa0a8; }
  .app-preset-tiles__tile[aria-checked="true"] { border-color: #1f1f1f; box-shadow: inset 0 0 0 1px #1f1f1f; }
  .app-preset-tiles__tile:focus-visible { outline: 2px solid #1f6feb; outline-offset: 2px; }
  .app-preset-tiles__tile:disabled { opacity: 0.5; cursor: default; }
  .app-preset-tiles__art { display: block; width: 100%; height: 3rem; color: #1f1f1f; }
  .app-preset-tiles__art :global(svg) { width: 100%; height: 100%; }
  .app-preset-tiles__text { font-size: 0.8125rem; font-weight: 500; }
  .app-preset-tiles__hint { font-size: 0.6875rem; color: #5b6068; }
</style>
