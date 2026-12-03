<script lang="ts">
  import type { InsertOption, SectionInfo } from "./section-types.ts";
  import SectionBrowser from "./SectionBrowser.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import Select from "#lib/components/wcag-ui/Select.svelte";

  export type Props = {
    sections: SectionInfo[];
    /** Where new sections can go. `index` is the position among the page's top-level sections. */
    insertOptions: InsertOption[];
    insertIndex: number;
    onpick: (name: string, index: number) => void;
    onpicksaved?: (id: string, index: number) => void | Promise<void>;
    /** The tab to open on. */
    initialTab?: "sections" | "library";
    onclose: () => void;
  };

  let { sections, insertOptions, insertIndex = $bindable(), onpick, onpicksaved, initialTab, onclose }: Props = $props();
</script>

<section class="app-section-picker" aria-labelledby="app-section-picker-title">
  <header class="app-section-picker__header">
    <Button variant="ghost" color="neutral" size="sm" shape="rounded-square" aria-label="Back to page structure" onclick={onclose}>
      <Icon size="1.25rem"><use href="#chevron-left" /></Icon>
    </Button>
    <h2 id="app-section-picker-title" class="app-section-picker__title">Add section</h2>
  </header>

  <div class="app-section-picker__insert">
    <span class="app-section-picker__insert-label" aria-hidden="true">Insert</span>
    <div class="app-section-picker__insert-select">
      <Select indicator="chevron" shape="curved"
        label="Insert position"
        hideLabel
        size="sm"
        value={String(insertIndex)}
        onchange={(event: Event) => (insertIndex = Number((event.target as HTMLSelectElement).value))}
      >
        {#each insertOptions as option (option.index)}
          <option value={String(option.index)}>{option.label}</option>
        {/each}
        {#snippet icon()}
          <Icon size="1.25rem"><use href="#chevron-down" /></Icon>
        {/snippet}
      </Select>
    </div>
  </div>

  <SectionBrowser {sections} {initialTab} onpick={(name) => onpick(name, insertIndex)} onpicksaved={(id) => onpicksaved?.(id, insertIndex)} onclose={onclose} autofocus={false} />
</section>

<style>
  /* ── Base ── */
  .app-section-picker {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }

  /* ── Elements ── */
  .app-section-picker__header {
    display: flex;
    align-items: center;
    gap: .75rem;
    box-sizing: border-box;
    height: 3.5rem;
    padding-inline: .75rem 1rem;
  }

  .app-section-picker__title {
    margin: 0;
    font-size: 1.115rem;
    font-weight: 700;
  }

  .app-section-picker__insert {
    display: flex;
    align-items: center;
    gap: .75rem;
    padding: 0 1rem .75rem;
  }

  .app-section-picker__insert-label {
    font-size: .875rem;
    font-weight: 600;
  }

  .app-section-picker__insert-select {
    flex: 1;
    min-width: 0;
  }
</style>
