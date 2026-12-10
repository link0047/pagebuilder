<script lang="ts">
  import { onMount } from "svelte";
  import { getSettings, savePreference } from "#lib/api/settings.remote.js";
  import { DEFAULT_PREFERENCES, PREVIEW_SIZES, type Preferences } from "#lib/types/settings.types.js";
  import { BRAND_IDS } from "#lib/types/builds.types.js";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import SelectField from "#lib/components/app/SelectField.svelte";
  import SettingRow from "#lib/components/app/SettingRow.svelte";
  import SwitchField from "#lib/components/app/SwitchField.svelte";
  import { createSettingsSaver } from "#lib/components/app/settings-saver.svelte.ts";

  const appState = getAppState();
  let values = $state<Preferences>({ ...DEFAULT_PREFERENCES });
  const saver = createSettingsSaver();
  const id = $props.id();

  let settingsError = $state("");
  let loaded = $state(false);

  async function loadSettings() {
    settingsError = "";
    try {
      const settings = await getSettings();
      values = { ...settings.preferences };
      loaded = true;
    } catch (error) {
      console.error("Failed to load settings", error);
      settingsError = "Couldn't load your settings. Try again.";
    }
  }

  onMount(loadSettings);

  // One row per switch: the saved key, what the person sees, and what it explains. `editing` marks the ones that only
  // matter to someone who can edit (a Viewer neither saves builds nor starts new ones).
  const SWITCHES = [
    { key: "autoSave", label: "Auto-save", description: "Save changes automatically as you edit.", editing: true },
    { key: "checkBeforeCopy", label: "Check for issues before Copy code", description: "Flags missing alt text and broken links.", editing: false },
    { key: "datePrefixBuildNames", label: "Start new build names with today's date", description: "For example, 10.06.26 followed by your title.", editing: true },
    { key: "startSectionsCollapsed", label: "Start sections collapsed", description: "Sections with items in them are closed when you open a build. A build you already opened in this tab keeps the sections open or closed as you left them.", editing: false },
  ] as const;

  const canEdit = $derived(!appState.userResolved || appState.can("edit"));
  const switches = $derived(SWITCHES.filter((item) => canEdit || !item.editing));

  const BRAND_LABELS: Record<(typeof BRAND_IDS)[number], string> = { spencers: "Spencer's", spirit: "Spirit" };
  const PREVIEW_LABELS = { desktop: "Desktop", tablet: "Tablet", mobile: "Mobile" } as const;

  // The control changes first, so it feels instant, and goes back if the save fails.
  function change<K extends keyof Preferences>(key: K, label: string, next: Preferences[K]) {
    const previous = values[key];
    if (previous === next) return;
    values[key] = next;
    saver.run(
      key,
      label,
      () => savePreference({ key, value: next } as Parameters<typeof savePreference>[0]),
      () => (values[key] = previous)
    );
    // The rest of the app reads the saved preferences, so it hears about the change straight away.
    appState.setPreferences({ ...values });
  }
</script>

<svelte:head>
  <title>Preferences - My account - Page Builder</title>
</svelte:head>

<div class="app-account-page__panel">
  {#if settingsError}
    <p class="app-account-page__error" role="alert">
      {settingsError} <Button variant="link" onclick={loadSettings}>Try again</Button>
    </p>
  {:else if !loaded}
    <p class="app-account-page__hint" role="status">Loading…</p>
  {:else}
    <section class="app-preferences" aria-labelledby="{id}-title">
      <h2 id="{id}-title" class="app-preferences__title">Preferences</h2>
      <p class="app-preferences__intro">Changes here apply right away.</p>

      <div class="app-preferences__list">
        {#each switches as item (item.key)}
          <SettingRow status={saver.statusFor(item.key)}>
            <SwitchField
              size="lg"
              color="primary"
              label={item.label}
              description={item.description}
              bind:checked={() => values[item.key], (next) => change(item.key, item.label, next)}
            />
          </SettingRow>
        {/each}

        <SettingRow status={saver.statusFor("defaultBrandFilter")}>
          <SelectField
            label="Default brand filter"
            description="Which builds the list shows first. You can still see every brand."
            value={values.defaultBrandFilter}
            onchange={(event: Event) =>
              change("defaultBrandFilter", "Default brand filter", (event.target as HTMLSelectElement).value as Preferences["defaultBrandFilter"])}
          >
            <option value="all">All brands</option>
            {#each BRAND_IDS as brand (brand)}
              <option value={brand}>{BRAND_LABELS[brand]}</option>
            {/each}
          </SelectField>
        </SettingRow>

        <SettingRow status={saver.statusFor("defaultPreviewSize")}>
          <SelectField
            label="Default preview size"
            description="What a build opens in."
            value={values.defaultPreviewSize}
            onchange={(event: Event) =>
              change("defaultPreviewSize", "Default preview size", (event.target as HTMLSelectElement).value as Preferences["defaultPreviewSize"])}
          >
            {#each PREVIEW_SIZES as size (size)}
              <option value={size}>{PREVIEW_LABELS[size]}</option>
            {/each}
          </SelectField>
        </SettingRow>
      </div>
    </section>
  {/if}
</div>

<style>
  .app-preferences {
    --app-preferences-intro-color: #5d5d5d;
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .app-preferences__title {
    margin: 0;
    font-size: var(--app-heading-page-size, 1.5rem);
    font-weight: var(--app-heading-weight, 700);
  }

  .app-preferences__intro {
    margin: 0 0 0.5rem;
    color: var(--app-preferences-intro-color);
  }

  /* The row labels are drawn by InlineField, so they are reached from here. The description stays regular. */
  .app-preferences__list :global(label) {
    font-weight: var(--app-field-label-weight, 700);
  }
</style>
