<script lang="ts">
  import { untrack } from "svelte";
  import type { RootNode } from "#lib/components/page-tree.types.ts";
  import { createTemplate } from "#lib/api/templates.remote.ts";
  import { BRAND_IDS, type BrandId, type PageType } from "#lib/types/builds.types.ts";
  import { BRANDS } from "#lib/components/app/build-helpers.ts";
  import { PAGE_TYPES } from "#lib/components/app/build-filters.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import Select from "#lib/components/wcag-ui/Select.svelte";
  import Textarea from "#lib/components/wcag-ui/Textarea.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import LibraryPreview from "./LibraryPreview.svelte";

  export type TemplateSource = {
    /** The build's name. The template starts with it, minus a date at the front. */
    name: string;
    brand: BrandId;
    buildType: PageType;
    /** A plain copy of the page (not the live tree). */
    content: RootNode;
    /** The build's own thumbnail. When there is none, `captureThumbnail` takes one. */
    thumbnailUrl: string | null;
  };

  type Props = {
    open: boolean;
    source: TemplateSource | null;
    /** Takes a picture of the page as it is and returns where it was uploaded. Used when the source has no thumbnail. */
    captureThumbnail?: () => Promise<string | null>;
    /** Called once it is saved, with the name it was saved under. */
    onsaved: (name: string) => void;
  };

  let { open = $bindable(false), source, captureThumbnail, onsaved }: Props = $props();

  const uid = $props.id();

  let name = $state("");
  let description = $state("");
  let brand = $state<BrandId>("spencers");
  let buildType = $state<PageType>("homepage");
  let nameError = $state("");
  let error = $state("");
  let saving = $state(false);

  // A build named "12.01.26 Christmas Homepage" makes a template named "Christmas Homepage".
  function templateName(buildName: string): string {
    return buildName.replace(/^\d{2}\.\d{2}\.\d{2}\s+/, "").trim();
  }

  // The page types people can make builds of, and the source's own even if it isn't one of them.
  const pageTypes = $derived(PAGE_TYPES.filter((type) => type.available || type.value === source?.buildType));

  $effect(() => {
    if (!open) return;
    untrack(() => {
      name = source ? templateName(source.name) : "";
      description = "";
      brand = source?.brand ?? "spencers";
      buildType = source?.buildType ?? "homepage";
      nameError = "";
      error = "";
    });
  });

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (!source || saving) return;

    const next = name.trim();
    if (!next) {
      nameError = "Enter a name";
      return;
    }

    saving = true;
    nameError = "";
    error = "";
    try {
      const thumbnailUrl = source.thumbnailUrl ?? (await captureThumbnail?.()) ?? null;
      if (!thumbnailUrl) {
        error = "This build has no preview image yet. Open it and save it once, then try again.";
        return;
      }

      await createTemplate({
        name: next,
        description: description.trim() || undefined,
        buildType,
        brand,
        content: source.content as unknown as Record<string, unknown>,
        thumbnailUrl,
      });
      open = false;
      onsaved(next);
    } catch (failure) {
      console.error("Failed to save the template:", failure);
      error = (failure as { body?: { message?: string } })?.body?.message ?? "Couldn't save the template. Try again.";
    } finally {
      saving = false;
    }
  }
</script>

<Dialog title="Save as template" size="lg" bind:open closeOnEsc={!saving}>
  <form id="{uid}-form" class="app-save-template" onsubmit={save} novalidate>
    {#if source}
      <div class="app-save-template__preview">
        <LibraryPreview content={source.content} />
      </div>
    {/if}

    <Textfield
      label="Name"
      shape="curved"
      maxlength={255}
      value={name}
      oninput={(event: Event) => (name = (event.target as HTMLInputElement).value)}
      error={nameError}
    />

    <Textarea
      label="Description (optional)"
      maxlength={500}
      value={description}
      oninput={(event: Event) => (description = (event.target as HTMLTextAreaElement).value)}
    />

    <div class="app-save-template__pair">
      <Select
        indicator="chevron"
        shape="curved"
        label="Brand"
        value={brand}
        onchange={(event: Event) => (brand = (event.target as HTMLSelectElement).value as BrandId)}
      >
        {#each BRAND_IDS as id (id)}
          <option value={id}>{BRANDS[id].label}</option>
        {/each}
      </Select>

      <Select
        indicator="chevron"
        shape="curved"
        label="Page type"
        value={buildType}
        onchange={(event: Event) => (buildType = (event.target as HTMLSelectElement).value as PageType)}
      >
        {#each pageTypes as type (type.value)}
          <option value={type.value}>{type.label}</option>
        {/each}
      </Select>
    </div>

    <p class="app-save-template__note">
      Anyone creating a {BRANDS[brand].label} build can start from this template. Later changes to the build don't change it.
    </p>

    {#if error}
      <p class="app-save-template__error" role="alert">{error}</p>
    {/if}
  </form>

  {#snippet footer()}
    <div class="app-save-template__actions">
      <Button variant="ghost" onclick={() => (open = false)} disabled={saving}>Cancel</Button>
      <Button color="primary" type="submit" form="{uid}-form" loading={saving}>Save template</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  :root {
    --app-save-template-muted-color: #5d5d5d;
    --app-save-template-error-color: #b22327;
    --app-save-template-preview-height: 20rem;
  }

  .app-save-template {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .app-save-template__preview {
    --app-library-preview-max-height: var(--app-save-template-preview-height);
    min-width: 0;
  }

  .app-save-template__pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: 1rem;
  }

  .app-save-template__note,
  .app-save-template__error {
    margin: 0;
    font-size: .8125rem;
    line-height: 1.5;
  }

  .app-save-template__note {
    color: var(--app-save-template-muted-color);
  }

  .app-save-template__error {
    color: var(--app-save-template-error-color);
    font-size: .875rem;
  }

  .app-save-template__actions {
    display: flex;
    justify-content: flex-end;
    gap: .75rem;
  }
</style>
