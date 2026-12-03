<script lang="ts">
  import { BRAND_IDS, type BrandId } from "#lib/types/builds.types.ts";
  import type { ApprovalQuorum, BuildReviewSettings } from "#lib/schema/build-settings.ts";
  import { getBuildReviewSettings, getApproverOptions, setBuildReviewSettings } from "#lib/api/build-settings.remote.ts";
  import { archiveBuildAction, deleteBuildAction } from "#lib/api/builds.actions.ts";
  import { copyToClipboard } from "#lib/utils/clipboard.ts";
  import { attempt } from "#lib/utils/attempt.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import SegmentedButton from "#lib/components/wcag-ui/SegmentedButton.svelte";
  import SegmentedControl from "#lib/components/wcag-ui/SegmentedControl.svelte";
  import Sheet from "#lib/components/wcag-ui/Sheet.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";

  type Props = {
    open: boolean;
    buildId: string | null;
    name: string;
    brand: BrandId;
    /** Someone else is editing, so everything is shown but nothing can change. */
    readonly?: boolean;
    /** Set when this person may not delete the build. Delete is switched off and this says why. */
    deleteBlockedReason?: string;
    /** Saves the new name. Throw if it fails. */
    onrename: (name: string) => Promise<void>;
    /** Saves the new brand. Throw if it fails. */
    onbrandchange: (brand: BrandId) => Promise<void>;
    /** The build was archived or deleted, so the editor has nothing left to show. */
    onleave: () => void;
    /** Opens Version history. When it is given, a button for it shows under Details. */
    onviewhistory?: () => void;
  };

  let { open = $bindable(false), buildId, name, brand, readonly = false, deleteBlockedReason, onrename, onbrandchange, onleave, onviewhistory }: Props = $props();

  const BRAND_LABELS: Record<BrandId, string> = { spencers: "Spencer's", spirit: "Spirit" };

  const uid = $props.id();

  let expanded = $state({ details: true, review: true, sharing: false, danger: false });

  // ── Feedback ──
  // A line under the title that stays until something else replaces it, so it can be read at any pace.
  let status = $state<{ text: string; isError: boolean } | null>(null);
  function report(text: string, isError = false) {
    status = { text, isError };
  }

  function errorText(error: unknown, fallback: string): string {
    return (error as { body?: { message?: string } })?.body?.message ?? fallback;
  }

  // ── Details ──
  let draftName = $state("");
  let draftBrand = $state<BrandId>(BRAND_IDS[0]);

  // Follows the saved values, which change when a save lands or another build opens.
  $effect(() => {
    draftName = name;
  });
  $effect(() => {
    draftBrand = brand;
  });

  async function commitName() {
    const next = draftName.trim();
    if (!next || next === name) {
      draftName = name;
      return;
    }
    const [error] = await attempt(onrename(next));
    if (error) {
      draftName = name;
      report(errorText(error, "Couldn't rename the build."), true);
    } else {
      report("Name saved.");
    }
  }

  async function commitBrand(next: BrandId) {
    if (next === brand) return;
    const [error] = await attempt(onbrandchange(next));
    if (error) {
      draftBrand = brand;
      report(errorText(error, "Couldn't change the brand."), true);
    } else {
      report("Brand saved.");
    }
  }

  // ── Review ──
  let settings = $state<BuildReviewSettings | null>(null);
  let approverOptions = $state<{ id: string; name: string }[]>([]);
  let loadFailed = $state(false);

  $effect(() => {
    if (!open || !buildId) return;
    const id = buildId;
    let stale = false;

    settings = null;
    loadFailed = false;
    status = null;

    (async () => {
      try {
        // Remote queries are cached by their arguments, so ask for fresh rows each time the sheet opens.
        const settingsQuery = getBuildReviewSettings({ id });
        const optionsQuery = getApproverOptions();
        await Promise.all([settingsQuery.refresh(), optionsQuery.refresh()]);
        const [loaded, options] = await Promise.all([settingsQuery, optionsQuery]);
        if (stale) return;
        settings = loaded;
        approverOptions = options;
      } catch (error) {
        console.error("Failed to load review settings", error);
        if (!stale) loadFailed = true;
      }
    })();

    return () => {
      stale = true;
    };
  });

  // Saves are queued, so two quick changes can't land out of order.
  let saveChain: Promise<unknown> = Promise.resolve();

  function saveReview(patch: Partial<BuildReviewSettings>) {
    if (!settings || !buildId || readonly) return;
    const id = buildId;
    const before = settings;
    const next = { ...before, ...patch };
    settings = next;

    saveChain = saveChain.then(async () => {
      try {
        await setBuildReviewSettings({
          id,
          requireApproval: next.requireApproval,
          approverIds: next.approvers.map((person) => person.id),
          quorum: next.quorum,
          resetOnChange: next.resetOnChange,
        });
        report("Review settings saved.");
      } catch (error) {
        console.error("Failed to save review settings", error);
        settings = before;
        report(errorText(error, "Couldn't save the review settings."), true);
      }
    });
  }

  const availableApprovers = $derived(
    approverOptions.filter((option) => !settings?.approvers.some((person) => person.id === option.id))
  );

  function addApprover(event: Event & { currentTarget: HTMLSelectElement }) {
    const select = event.currentTarget;
    const person = approverOptions.find((option) => option.id === select.value);
    select.value = "";
    if (person && settings) saveReview({ approvers: [...settings.approvers, person] });
  }

  function removeApprover(id: string) {
    if (settings) saveReview({ approvers: settings.approvers.filter((person) => person.id !== id) });
  }

  // ── Sharing ──
  async function copyLink() {
    if (!buildId) return;
    const [error, ok] = await attempt(copyToClipboard(`${location.origin}/preview/${buildId}`));
    if (error || !ok) report("Couldn't copy the link.", true);
    else report("Link copied.");
  }

  // ── Danger zone ──
  let confirmingDelete = $state(false);
  let deleteError = $state("");
  let working = $state(false);

  $effect(() => {
    if (!open) confirmingDelete = false;
  });

  async function archive() {
    if (!buildId || working) return;
    working = true;
    const result = await archiveBuildAction(buildId);
    working = false;
    if (result.ok) onleave();
    else report(errorText(result.error, "Couldn't archive the build."), true);
  }

  async function remove() {
    if (!buildId || working) return;
    working = true;
    const result = await deleteBuildAction(buildId);
    working = false;
    if (result.ok) onleave();
    else {
      // Next to the buttons, because the status line at the top of the sheet is out of sight down here.
      deleteError = errorText(result.error, "Couldn't delete the build.");
      report(deleteError, true);
    }
  }
</script>

{#snippet sectionHeader(key: keyof typeof expanded, title: string, summary: string | null, icon: string)}
  <h3 class="app-build-settings__section-heading">
    <button
      type="button"
      class="app-build-settings__section-button"
      aria-expanded={expanded[key]}
      aria-controls="{uid}-{key}"
      onclick={() => (expanded[key] = !expanded[key])}
    >
      <span class="app-build-settings__tile" aria-hidden="true">
        <Icon size={20}>
          <use href={icon} />
        </Icon>
      </span>
      <span class="app-build-settings__section-text">
        <span class="app-build-settings__section-title">{title}</span>
        {#if summary && !expanded[key]}
          <span class="app-build-settings__section-summary">{summary}</span>
        {/if}
      </span>
      <span class={["app-build-settings__chevron", expanded[key] && "app-build-settings__chevron--open"]} aria-hidden="true">
        <Icon size={20}>
          <use href="#chevron-down" />
        </Icon>
      </span>
    </button>
  </h3>
{/snippet}

{#snippet toggle(label: string, description: string, checked: boolean, onchange: (value: boolean) => void)}
  {@const labelId = `${uid}-${label.replaceAll(" ", "-")}`}
  <div class="app-build-settings__toggle-row">
    <div class="app-build-settings__toggle-text">
      <span class="app-build-settings__label" id={labelId}>{label}</span>
      <span class="app-build-settings__description" id="{labelId}-description">{description}</span>
    </div>
    <button
      type="button"
      role="switch"
      class="app-build-settings__switch"
      aria-checked={checked}
      aria-labelledby={labelId}
      aria-describedby="{labelId}-description"
      disabled={readonly}
      onclick={() => onchange(!checked)}
    >
      <span class="app-build-settings__switch-thumb"></span>
    </button>
  </div>
{/snippet}

<Sheet bind:open placement="right" title="Build settings" class="app-build-settings">
  <p class="app-build-settings__intro">Only for this build. Page spacing and colors are on the Page row in the tree.</p>

  <!-- Persistent: it stays until another message replaces it. -->
  <p class={["app-build-settings__status", status?.isError && "app-build-settings__status--error"]} role="status">
    {status?.text ?? ""}
  </p>

  <!-- Details -->
  <section class="app-build-settings__section">
    {@render sectionHeader("details", "Details", null, "#file-document-outline")}
    <div id="{uid}-details" class="app-build-settings__body" hidden={!expanded.details}>
      <Textfield
        label="Name"
        shape="curved"
        bind:value={draftName}
        readonly={readonly}
        onblur={commitName}
        onkeydown={(event: KeyboardEvent) => {
          if (event.key === "Enter") (event.currentTarget as HTMLInputElement).blur();
        }}
      />
      <div class="app-build-settings__field">
        <SegmentedControl
          label="Brand"
          class="app-build-settings__segmented"
          bind:value={() => draftBrand, (next) => { draftBrand = next as BrandId; commitBrand(draftBrand); }}
        >
          {#each BRAND_IDS as id (id)}
            <SegmentedButton value={id} disabled={readonly}>{BRAND_LABELS[id]}</SegmentedButton>
          {/each}
        </SegmentedControl>
        <span class="app-build-settings__description">A label for filtering. Everyone sees every brand.</span>
      </div>
      {#if onviewhistory}
        <div class="app-build-settings__field">
          <Button variant="outlined" color="neutral" size="sm" onclick={onviewhistory}>
            <Icon size={16}><use href="#history" /></Icon>
            Version history
          </Button>
        </div>
      {/if}
    </div>
  </section>

  <!-- Review -->
  <section class="app-build-settings__section">
    {@render sectionHeader("review", "Review", settings?.requireApproval ? "Approval required" : "Approval not required", "#check")}
    <div id="{uid}-review" class="app-build-settings__body" hidden={!expanded.review}>
      {#if loadFailed}
        <p class="app-build-settings__description">Couldn't load the review settings. Close this and open it again.</p>
      {:else if !settings}
        <p class="app-build-settings__description">Loading…</p>
      {:else}
        {@render toggle(
          "Require approval",
          "Off by default. When on, a named approver must approve before this build is Ready.",
          settings.requireApproval,
          (value) => saveReview({ requireApproval: value })
        )}

        <div class="app-build-settings__field">
          <span class="app-build-settings__label" id="{uid}-approvers-label">Approvers</span>
          <div class="app-build-settings__approvers">
            {#each settings.approvers as person (person.id)}
              <Chip
                closable={!readonly}
                closeLabel="Remove"
                onclose={() => removeApprover(person.id)}
              >
                {person.name}
              </Chip>
            {/each}
            <select
              class="app-build-settings__add"
              aria-labelledby="{uid}-approvers-label"
              disabled={readonly || availableApprovers.length === 0}
              onchange={addApprover}
            >
              <option value="">Add an approver</option>
              {#each availableApprovers as option (option.id)}
                <option value={option.id}>{option.name}</option>
              {/each}
            </select>
          </div>
          <span class="app-build-settings__description">
            {#if approverOptions.length === 0}
              Nobody has been marked as an approver yet.
            {:else}
              Only people an admin marked as approvers can be chosen.
            {/if}
          </span>
        </div>

        <div class="app-build-settings__field">
          <SegmentedControl
            label="How many must approve"
            class="app-build-settings__segmented"
            bind:value={() => settings?.quorum ?? "any", (next) => saveReview({ quorum: next as ApprovalQuorum })}
          >
            <SegmentedButton value="any" disabled={readonly}>Any one</SegmentedButton>
            <SegmentedButton value="all" disabled={readonly}>All</SegmentedButton>
          </SegmentedControl>
        </div>

        {@render toggle(
          "Reset approval when the page changes",
          "Off by default.",
          settings.resetOnChange,
          (value) => saveReview({ resetOnChange: value })
        )}
      {/if}
    </div>
  </section>

  <!-- Sharing -->
  <section class="app-build-settings__section">
    {@render sectionHeader("sharing", "Sharing", "Anyone with the link can view and comment", "#share")}
    <div id="{uid}-sharing" class="app-build-settings__body" hidden={!expanded.sharing}>
      <span class="app-build-settings__description">Anyone with the link can view and comment.</span>
      <div>
        <Button variant="outlined" color="neutral" onclick={copyLink}>Copy link</Button>
      </div>
    </div>
  </section>

  <!-- Danger zone -->
  <section class="app-build-settings__section">
    {@render sectionHeader("danger", "Danger zone", "Archive or delete this build", "#delete")}
    <div id="{uid}-danger" class="app-build-settings__body" hidden={!expanded.danger}>
      {#if confirmingDelete}
        <p class="app-build-settings__description">
          “{name}” moves to Archived, under Recently deleted. You can restore it for 30 days, then it is gone for good.
          Changes you haven't saved are lost.
        </p>
        <div class="app-build-settings__actions">
          <Button color="danger" loading={working} onclick={remove}>Delete build</Button>
          <Button variant="ghost" disabled={working} onclick={() => { confirmingDelete = false; deleteError = ""; }}>Cancel</Button>
        </div>
        {#if deleteError}
          <p class="app-build-settings__error" role="alert">{deleteError}</p>
        {/if}
      {:else}
        <div class="app-build-settings__actions">
          <Button variant="outlined" color="neutral" disabled={readonly || working} loading={working} onclick={archive}>
            Archive build
          </Button>
          <Button
            variant="outlined"
            color="danger"
            disabled={readonly || working || Boolean(deleteBlockedReason)}
            onclick={() => { deleteError = ""; confirmingDelete = true; }}
          >
            Delete build
          </Button>
        </div>
        {#if deleteBlockedReason}
          <p class="app-build-settings__description">{deleteBlockedReason}</p>
        {/if}
      {/if}
    </div>
  </section>
</Sheet>

<style>
  /* ── Variables ── */
  :root {
    --app-build-settings-width: 27rem;
    --app-build-settings-divider-color: #e6e8ee;
    --app-build-settings-muted-color: #5d5d5d;
    --app-build-settings-tile-bg-color: #eef2fb;
    --app-build-settings-tile-color: #2a508f;
    --app-build-settings-tile-neutral-bg-color: #f1f2f5;
    --app-build-settings-tile-neutral-color: #3a3f4b;
    --app-build-settings-switch-on-color: #1e3f7d;
    --app-build-settings-switch-off-color: #c9ccd3;
    --app-build-settings-error-color: #b22327;
  }

  /* ── Base ── */
  :global(.app-build-settings) {
    --wcag-ui-sheet-side-width: var(--app-build-settings-width);
  }

  :global(.app-build-settings .wcag-ui-sheet__title) {
    font-size: var(--app-heading-page-size, 1.5rem);
    font-weight: var(--app-heading-weight, 700);
  }

  :global(.app-build-settings .wcag-ui-sheet__content) {
    padding-inline: 0;
  }

  /* ── Elements ── */
  .app-build-settings__intro {
    margin: 0;
    padding-inline: 1.5rem;
    padding-block-end: .75rem;
    color: var(--app-build-settings-muted-color);
    font-size: .9375rem;
  }

  /* Always takes its line, so a message appearing doesn't push the sections down. */
  .app-build-settings__status {
    min-height: 1.25rem;
    margin: 0;
    padding-inline: 1.5rem;
    padding-block-end: .5rem;
    font-size: .875rem;
    font-weight: 600;
  }

  .app-build-settings__error {
    margin: 0;
    color: var(--app-build-settings-error-color);
    font-weight: 500;
  }

  .app-build-settings__status--error {
    color: var(--app-build-settings-error-color);
  }

  .app-build-settings__section {
    border-block-start: 1px solid var(--app-build-settings-divider-color);
    padding-block: .5rem;
  }

  .app-build-settings__section-heading {
    margin: 0;
  }

  .app-build-settings__section-button {
    display: flex;
    align-items: center;
    gap: 1rem;
    width: 100%;
    padding: .5rem 1.5rem;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  .app-build-settings__section-button:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: -2px;
  }

  .app-build-settings__tile {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: .625rem;
    background: var(--app-build-settings-tile-neutral-bg-color);
    color: var(--app-build-settings-tile-neutral-color);
  }

  /* Open sections get the blue tile, closed ones the grey one. */
  .app-build-settings__section-button[aria-expanded="true"] .app-build-settings__tile {
    background: var(--app-build-settings-tile-bg-color);
    color: var(--app-build-settings-tile-color);
  }

  .app-build-settings__section-text {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .app-build-settings__section-title {
    font-size: var(--app-heading-section-size, 1.125rem);
    font-weight: var(--app-heading-weight, 700);
  }

  .app-build-settings__section-summary {
    color: var(--app-build-settings-muted-color);
    font-size: .9375rem;
  }

  .app-build-settings__chevron {
    display: inline-flex;
    flex: none;
    transition: transform .2s;
  }

  .app-build-settings__chevron--open {
    transform: rotate(180deg);
  }

  /* display: flex below would otherwise win over the hidden attribute, and the section could never close. */
  .app-build-settings__body[hidden] {
    display: none;
  }

  .app-build-settings__body {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    padding: .75rem 1.5rem 1rem;
  }

  .app-build-settings__field {
    display: flex;
    flex-direction: column;
    gap: .5rem;
  }

  /* The control and its segments fill the row, split evenly. */
  :global(.app-build-settings__segmented),
  :global(.app-build-settings__segmented > *) {
    width: 100%;
    box-sizing: border-box;
  }

  :global(.app-build-settings__segmented .wcag-ui-segmented-button) {
    flex: 1 1 0;
    min-width: 0;
  }

  :global(.app-build-settings__segmented .wcag-ui-segmented-button__face) {
    width: 100%;
    justify-content: center;
  }

  .app-build-settings__label {
    font-weight: 700;
  }

  .app-build-settings__description {
    color: var(--app-build-settings-muted-color);
    font-size: .9375rem;
  }

  .app-build-settings__toggle-row {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .app-build-settings__toggle-text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: .125rem;
    min-width: 0;
  }

  .app-build-settings__switch {
    position: relative;
    flex: none;
    width: 3.25rem;
    height: 2rem;
    padding: 0;
    border: 0;
    border-radius: 9999px;
    background: var(--app-build-settings-switch-off-color);
    cursor: pointer;
    transition: background-color .15s;
  }

  .app-build-settings__switch[aria-checked="true"] {
    background: var(--app-build-settings-switch-on-color);
  }

  .app-build-settings__switch:disabled {
    cursor: not-allowed;
    opacity: .6;
  }

  .app-build-settings__switch:focus-visible {
    outline: 2px solid var(--app-build-settings-switch-on-color);
    outline-offset: 2px;
  }

  .app-build-settings__switch-thumb {
    position: absolute;
    inset-block-start: .25rem;
    inset-inline-start: .25rem;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, .3);
    transition: transform .15s;
  }

  .app-build-settings__switch[aria-checked="true"] .app-build-settings__switch-thumb {
    transform: translateX(1.25rem);
  }

  .app-build-settings__approvers {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .5rem;
    min-height: 3.5rem;
    padding: .5rem .75rem;
    border: 1px solid #8a8f99;
    border-radius: 1rem;
  }

  .app-build-settings__add {
    flex: 1;
    min-width: 9rem;
    padding: .5rem;
    border: 0;
    background: none;
    color: var(--app-build-settings-muted-color);
    font: inherit;
  }

  .app-build-settings__add:disabled {
    cursor: not-allowed;
  }

  .app-build-settings__actions {
    display: flex;
    flex-wrap: wrap;
    gap: .75rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .app-build-settings__chevron,
    .app-build-settings__switch,
    .app-build-settings__switch-thumb {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .app-build-settings__switch,
    .app-build-settings__tile {
      border: 1px solid CanvasText;
    }
  }
</style>
