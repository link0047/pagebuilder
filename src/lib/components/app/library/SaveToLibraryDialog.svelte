<script lang="ts">
  import { untrack } from "svelte";
  import { createSavedSection } from "#lib/api/saved-sections.remote.ts";
  import { BRAND_IDS, type BrandId, type SavedSectionVisibility } from "#lib/types/builds.types.ts";
  import { BRANDS } from "#lib/components/app/build-helpers.ts";
  import { toSectionType, sectionTypeLabel } from "#lib/utils/section-type.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import LibraryPreview from "./LibraryPreview.svelte";
  import VisibilityChoice from "./VisibilityChoice.svelte";

  type SectionNode = { name: string; meta?: { label?: string; hidden?: boolean }; [key: string]: unknown };

  type Props = {
    open: boolean;
    /** A plain copy of the section (not the live tree), as it is when the dialog opens. */
    section: SectionNode | null;
    /** The build's brand. A saved section belongs to one brand. */
    brand: BrandId;
    /** Called once it is saved, with the message to show: what was saved, and for which brands. */
    onsaved: (message: string) => void;
  };

  let { open = $bindable(false), section, brand, onsaved }: Props = $props();

  const uid = $props.id();

  let name = $state("");
  let visibility = $state<SavedSectionVisibility>("private");
  let alsoOtherBrand = $state(false);
  let nameError = $state("");
  let error = $state("");
  let saving = $state(false);

  // The other brand, for the copy. Brands have their own saved sections, so this is a second, separate one.
  const otherBrand = $derived(BRAND_IDS.find((id) => id !== brand) ?? null);

  const sectionType = $derived(section ? toSectionType(section.name) : "");

  // What is stored is the section as it is now. A stamp from an earlier insert is dropped, so this one isn't
  // counted as another use of the section it came from, and a hidden section is saved showing.
  const content = $derived.by<Record<string, unknown> | null>(() => {
    if (!section) return null;
    const copy = structuredClone(section) as SectionNode;
    delete copy.savedSection;
    if (copy.meta) copy.meta = { ...copy.meta, hidden: false };
    return copy;
  });

  // Starts from the section's own label each time it opens, and private, so nothing is shared by accident.
  $effect(() => {
    if (!open) return;
    untrack(() => {
      name = section?.meta?.label ?? "";
      visibility = "private";
      alsoOtherBrand = false;
      nameError = "";
      error = "";
    });
  });

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!content || !sectionType || saving) return;

    const next = name.trim();
    if (!next) {
      nameError = "Enter a name";
      return;
    }

    saving = true;
    nameError = "";
    error = "";
    try {
      await createSavedSection({ name: next, sectionType, brand, visibility, content });

      // The first is saved by now. If the copy fails there is nothing to retry here without saving the first twice,
      // so the dialog closes and the message says what happened.
      let message = `Saved “${next}” to the library.`;
      if (alsoOtherBrand && otherBrand) {
        const other = BRANDS[otherBrand].label;
        try {
          await createSavedSection({ name: next, sectionType, brand: otherBrand, visibility, content });
          message = `Saved “${next}” to the library for ${BRANDS[brand].label} and ${other}.`;
        } catch (failure) {
          console.error("Failed to save the copy for the other brand:", failure);
          message = `Saved “${next}” for ${BRANDS[brand].label}, but the copy for ${other} didn't save.`;
        }
      }
      open = false;
      onsaved(message);
    } catch (failure) {
      console.error("Failed to save the section to the library:", failure);
      error = (failure as { body?: { message?: string } })?.body?.message ?? "Couldn't save it. Try again.";
    } finally {
      saving = false;
    }
  }
</script>

<Dialog title="Save to library" size="lg" bind:open closeOnEsc={!saving}>
  <form id="{uid}-form" class="app-save-section" onsubmit={save} novalidate>
    <div class="app-save-section__preview">
      <LibraryPreview {content} emptyText="Nothing to show" />
    </div>

    <Textfield
      label="Name"
      shape="curved"
      maxlength={120}
      value={name}
      oninput={(event: Event) => (name = (event.target as HTMLInputElement).value)}
      error={nameError}
    />

    <dl class="app-save-section__facts">
      <div class="app-save-section__fact">
        <dt>Type</dt>
        <dd>{sectionTypeLabel(sectionType)}</dd>
      </div>
      <div class="app-save-section__fact">
        <dt>Brand</dt>
        <dd>{BRANDS[brand].label}</dd>
      </div>
    </dl>

    <VisibilityChoice bind:value={visibility} {brand} legend="Who can use it" />

    {#if otherBrand}
      <label class="app-save-section__copy">
        <input type="checkbox" bind:checked={alsoOtherBrand} disabled={saving} />
        <span>
          Also save a copy for {BRANDS[otherBrand].label}
          <span class="app-save-section__copy-hint">A separate section. It can be renamed or shared on its own, and brand styling may look different.</span>
        </span>
      </label>
    {/if}

    <p class="app-save-section__note">
      This saves a copy of the section as it is now. Changing it in the build later doesn't change the saved one.
    </p>

    {#if error}
      <p class="app-save-section__error" role="alert">{error}</p>
    {/if}
  </form>

  {#snippet footer()}
    <div class="app-save-section__actions">
      <Button variant="ghost" onclick={() => (open = false)} disabled={saving}>Cancel</Button>
      <Button color="primary" type="submit" form="{uid}-form" loading={saving}>Save to library</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  :root {
    --app-save-section-muted-color: #5d5d5d;
    --app-save-section-error-color: #b22327;
    --app-save-section-preview-height: 20rem;
  }

  .app-save-section {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .app-save-section__preview {
    --app-library-preview-max-height: var(--app-save-section-preview-height);
    min-width: 0;
  }

  .app-save-section__facts {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem 2rem;
    margin: 0;
    font-size: .875rem;
  }

  .app-save-section__fact {
    display: flex;
    gap: .5rem;
  }

  .app-save-section__fact dt {
    color: var(--app-save-section-muted-color);
  }

  .app-save-section__fact dd {
    margin: 0;
    font-weight: 600;
  }

  .app-save-section__copy {
    display: flex;
    align-items: flex-start;
    gap: .75rem;
    font-size: .9375rem;
    cursor: pointer;
  }

  .app-save-section__copy input {
    flex: none;
    inline-size: 1.25rem;
    block-size: 1.25rem;
    margin: .0625rem 0 0;
    accent-color: #2a508f;
  }

  .app-save-section__copy-hint {
    display: block;
    color: var(--app-save-section-muted-color);
    font-size: .8125rem;
  }

  .app-save-section__note,
  .app-save-section__error {
    margin: 0;
    font-size: .8125rem;
    line-height: 1.5;
  }

  .app-save-section__note {
    color: var(--app-save-section-muted-color);
  }

  .app-save-section__error {
    color: var(--app-save-section-error-color);
    font-size: .875rem;
  }

  .app-save-section__actions {
    display: flex;
    justify-content: flex-end;
    gap: .75rem;
  }
</style>
