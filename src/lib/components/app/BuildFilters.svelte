<script lang="ts">
  import Badge from "#lib/components/wcag-ui/Badge.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Checkbox from "#lib/components/wcag-ui/Checkbox.svelte";
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import ChipGroup from "#lib/components/wcag-ui/ChipGroup.svelte";
  import Radio from "#lib/components/wcag-ui/Radio.svelte";
  import RadioGroup from "#lib/components/wcag-ui/RadioGroup.svelte";
  import Separator from "#lib/components/wcag-ui/Separator.svelte";
  import FilterPopover from "./FilterPopover.svelte";
  import { tick } from "svelte";
  import { BRANDS, STATUS_COLORS } from "./build-helpers";
  import {
    ARCHIVE_VIEWS,
    PAGE_TYPES,
    STATUSES,
    UPDATED_RANGES,
    clearFilters,
    describeUpdated,
    hasActiveFilters,
    isRangeInvalid,
    summarize,
    type ArchiveView,
    type Filters,
    type UpdatedRange,
  } from "./build-filters";
  import type { BrandId, BuildStatus, PageType } from "./build.types";

  type Props = {
    filters: Filters;
    /** Counts across the builds in the current scope, ignoring the filters. */
    statusCounts: Record<BuildStatus, number>;
    pageTypeCounts: Record<PageType, number>;
    /** How many builds those counts cover. */
    total: number;
  };

  let { filters = $bindable(), statusCounts, pageTypeCounts, total }: Props = $props();

  const uid = $props.id();

  let statusFilter = $state<ReturnType<typeof FilterPopover>>();

  const invalidRange = $derived(isRangeInvalid(filters));
  const anyApplied = $derived(hasActiveFilters(filters));

  // Always a new object, so the parent's `bind:filters` sees every change.
  function update(patch: Partial<Filters>) {
    filters = { ...filters, ...patch };
  }

  function setStatus(status: BuildStatus, on: boolean) {
    const rest = filters.statuses.filter((item) => item !== status);
    // Keep the list in the order the options are shown in, whatever order they were ticked in.
    update({ statuses: on ? STATUSES.filter((item) => item === status || rest.includes(item)) : rest });
  }

  function setPageType(type: PageType, on: boolean) {
    const rest = filters.pageTypes.filter((item) => item !== type);
    update({ pageTypes: on ? [...rest, type] : rest });
  }

  async function clearAll() {
    filters = clearFilters(filters);
    // The button that was pressed is about to go, so focus moves to the first filter.
    await tick();
    statusFilter?.focus();
  }

  const labelFor = (type: PageType) => PAGE_TYPES.find((item) => item.value === type)?.label ?? type;
</script>

<div class="app-build-filters" role="group" aria-label="Filter builds">
  {#if filters.scope === "archived"}
    <ChipGroup
      class="app-build-filters__choices"
      label="Show"
      selectionMode="single"
      variant="outlined"
      size="md"
      bind:value={() => filters.archiveView, (next) => next && update({ archiveView: next as ArchiveView })}
    >
      {#each ARCHIVE_VIEWS as view (view.value)}
        <Chip value={view.value}>{view.label}</Chip>
      {/each}
    </ChipGroup>
  {:else}
    <ChipGroup
      class="app-build-filters__choices"
      label="Brand"
      selectionMode="single"
      variant="outlined"
      size="md"
      bind:value={() => filters.brand, (next) => update({ brand: (next as BrandId | undefined) ?? "all" })}
    >
      <Chip value="all">All brands</Chip>
      {#each Object.entries(BRANDS) as [id, brand] (id)}
        <Chip value={id}>
          {#snippet start()}
            <Badge dot size="xs" style="--wcag-ui-badge-bg-color: {brand.color}; --wcag-ui-badge-border-width: 0;" />
          {/snippet}
          {brand.label}
        </Chip>
      {/each}
    </ChipGroup>

    <Separator orientation="vertical" decorative color="var(--app-build-border, #dfe3ee)" />

    <FilterPopover
      bind:this={statusFilter}
      label="Status"
      applied={summarize(filters.statuses)}
      note="Counts across all {total} builds"
      onclear={() => update({ statuses: [] })}
    >
      <ul class="app-build-filters__options">
        {#each STATUSES as status (status)}
          <li>
            <Checkbox bind:checked={() => filters.statuses.includes(status), (on) => setStatus(status, on)}>
              <Chip size="xs" color={STATUS_COLORS[status]}>{status}</Chip>
              <span class="app-build-filters__count" aria-hidden="true">{statusCounts[status]}</span>
              <span class="app-visually-hidden">, {statusCounts[status]} builds</span>
            </Checkbox>
          </li>
        {/each}
      </ul>
    </FilterPopover>

    <FilterPopover
      label="Page type"
      applied={summarize(filters.pageTypes.map(labelFor))}
      note="Other page types arrive later"
      onclear={() => update({ pageTypes: [] })}
    >
      <ul class="app-build-filters__options">
        {#each PAGE_TYPES as type (type.value)}
          <li>
            <Checkbox
              disabled={!type.available}
              bind:checked={() => filters.pageTypes.includes(type.value), (on) => setPageType(type.value, on)}
            >
              <span>{type.label}</span>
              {#if type.available}
                <span class="app-build-filters__count" aria-hidden="true">{pageTypeCounts[type.value]}</span>
                <span class="app-visually-hidden">, {pageTypeCounts[type.value]} builds</span>
              {:else}
                <span class="app-build-filters__count">Soon</span>
              {/if}
            </Checkbox>
          </li>
        {/each}
      </ul>
    </FilterPopover>

    <FilterPopover
      label="Updated"
      applied={describeUpdated(filters)}
      note="Uses the last edited date"
      clearLabel="Reset"
      onclear={() => update({ updated: "any", from: "", to: "" })}
    >
      <div class="app-build-filters__options app-build-filters__options--radios">
        <RadioGroup
          label="Updated"
          hideLabel
          bind:value={() => filters.updated, (next) => update({ updated: next as UpdatedRange })}
        >
          {#each UPDATED_RANGES as range (range.value)}
            <Radio value={range.value}>{range.label}</Radio>
          {/each}
        </RadioGroup>
      </div>

      {#if filters.updated === "custom"}
        <div class="app-build-filters__range" role="group" aria-label="Custom range">
          <div class="app-build-filters__date">
            <label class="app-build-filters__date-label" for="{uid}-from">From</label>
            <input
              class="app-build-filters__date-input"
              id="{uid}-from"
              type="date"
              max={filters.to || undefined}
              aria-invalid={invalidRange || undefined}
              aria-describedby={invalidRange ? `${uid}-range-error` : undefined}
              bind:value={() => filters.from, (value) => update({ from: value })}
            />
          </div>
          <div class="app-build-filters__date">
            <label class="app-build-filters__date-label" for="{uid}-to">To</label>
            <input
              class="app-build-filters__date-input"
              id="{uid}-to"
              type="date"
              min={filters.from || undefined}
              aria-invalid={invalidRange || undefined}
              aria-describedby={invalidRange ? `${uid}-range-error` : undefined}
              bind:value={() => filters.to, (value) => update({ to: value })}
            />
          </div>
          {#if invalidRange}
            <p id="{uid}-range-error" class="app-build-filters__error" role="alert">The start date must be on or before the end date.</p>
          {/if}
        </div>
      {/if}
    </FilterPopover>

    {#if anyApplied}
      <Button variant="ghost" color="primary" size="sm" onclick={clearAll}>Clear filters</Button>
    {/if}
  {/if}
</div>

<style>
  /* ── Variables ── */
  .app-build-filters {
    --app-build-filters-gap: .5rem .75rem;
    --app-build-filters-options-label-min-height: 2.25rem;
    --app-build-filters-options-label-padding-inline: .5rem;
    --app-build-filters-options-label-border-radius: .375rem;
    --app-build-filters-options-hover-bg-color: var(--app-build-surface-hover, #f4f6fb);
    --app-build-filters-brand-selected-bg-color: #e8eefb;
    --app-build-filters-brand-selected-border-color: #4766a1;
    --app-build-filters-brand-selected-text-color: #264a8f;
    --app-build-filters-count-gap: 1.5rem;
    --app-build-filters-count-color: var(--app-build-text-muted, #5a6272);

    /* Custom date range */
    --app-build-filters-range-gap: .5rem .75rem;
    --app-build-filters-range-margin: .25rem .5rem .5rem;
    --app-build-filters-range-padding-inline-start: 1.75rem;
    --app-build-filters-date-gap: .25rem;
    --app-build-filters-date-label-font-size: .75rem;
    --app-build-filters-date-label-color: var(--app-build-text-muted, #5a6272);
    --app-build-filters-date-input-height: 2.25rem;
    --app-build-filters-date-input-padding-inline: .5rem;
    --app-build-filters-date-input-font-size: .8125rem;
    --app-build-filters-date-input-border-color: var(--wcag-ui-textfield-input-border-color, #989898);
    --app-build-filters-date-input-border-radius: .25rem;
    --app-build-filters-date-input-bg-color: var(--wcag-ui-textfield-input-bg-color, #fff);
    --app-build-filters-focus-color: var(--wcag-ui-focus-color, #007acc);
    --app-build-filters-error-color: var(--wcag-ui-error-text-color, #b22327);
    --app-build-filters-error-font-size: .75rem;
  }

  /* ── Base ── */
  .app-build-filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--app-build-filters-gap);
    min-width: 0;
  }

  /* ── Elements ── */
  /* One list of options for every filter. Each option's whole row is the click target, 36px tall. */
  .app-build-filters__options {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .app-build-filters__options :global(.wcag-ui-checkbox),
  .app-build-filters__options :global(.wcag-ui-radio) {
    display: flex;
  }

  .app-build-filters__options :global(.wcag-ui-checkbox__label),
  .app-build-filters__options :global(.wcag-ui-radio__label) {
    flex: 1;
    min-height: var(--app-build-filters-options-label-min-height);
    padding-inline: var(--app-build-filters-options-label-padding-inline);
    border-radius: var(--app-build-filters-options-label-border-radius);
  }

  .app-build-filters__options :global(.wcag-ui-checkbox__label:hover),
  .app-build-filters__options :global(.wcag-ui-radio__label:hover) {
    background: var(--app-build-filters-options-hover-bg-color);
  }

  .app-build-filters__count {
    margin-inline-start: auto;
    padding-inline-start: var(--app-build-filters-count-gap);
    color: var(--app-build-filters-count-color);
    font-variant-numeric: tabular-nums;
  }

  .app-build-filters__range {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--app-build-filters-range-gap);
    margin: var(--app-build-filters-range-margin);
    padding-inline-start: var(--app-build-filters-range-padding-inline-start);
  }

  .app-build-filters__date {
    display: grid;
    gap: var(--app-build-filters-date-gap);
    min-width: 0;
  }

  .app-build-filters__date-label {
    font-size: var(--app-build-filters-date-label-font-size);
    color: var(--app-build-filters-date-label-color);
  }

  .app-build-filters__date-input {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    height: var(--app-build-filters-date-input-height);
    padding-inline: var(--app-build-filters-date-input-padding-inline);
    border: 1px solid var(--app-build-filters-date-input-border-color);
    border-radius: var(--app-build-filters-date-input-border-radius);
    background: var(--app-build-filters-date-input-bg-color);
    color: inherit;
    font: inherit;
    font-size: var(--app-build-filters-date-input-font-size);
  }

  .app-build-filters__error {
    grid-column: 1 / -1;
    margin: 0;
    font-size: var(--app-build-filters-error-font-size);
    color: var(--app-build-filters-error-color);
  }

  .app-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* ── Variants ── */
  /* The selected brand is a pale blue fill with a 1px blue border, not Chip's own 14% tint with a 2px ring. */
  /* Only the selected chip turns blue. The others keep Chip's own outlined colors. */
  .app-build-filters :global(.app-build-filters__choices .wcag-ui-chip--outlined.wcag-ui-chip--selected) {
    --wcag-ui-chip-outlined-color: var(--app-build-filters-brand-selected-text-color);
    --wcag-ui-chip-outlined-border-color: var(--app-build-filters-brand-selected-border-color);

    background-color: var(--app-build-filters-brand-selected-bg-color);
    box-shadow: none;
  }

  .app-build-filters__options--radios :global(.wcag-ui-radio-group__items) {
    align-items: stretch;
    gap: 0;
  }

  /* ── States ── */
  .app-build-filters__date-input:focus-visible {
    outline: 2px solid var(--app-build-filters-focus-color);
    outline-offset: -2px;
  }

  .app-build-filters__date-input[aria-invalid="true"] {
    border-color: var(--app-build-filters-error-color);
  }
</style>
