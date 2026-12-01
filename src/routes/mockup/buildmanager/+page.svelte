<script lang="ts">
  import Page from "#lib/components/wcag-ui/Page.svelte";
  import BuildManager from "#lib/components/app/BuildManager.svelte";
  import { DEFAULT_FILTERS, filtersToParams, type Filters, type SortKey } from "#lib/components/app/build-filters.ts";
  import type { Build, BuildAction, ViewMode } from "#lib/components/app/build.types.ts";

  // Example only. In the app, `builds` comes from the load function, and the three bindings below
  // are seeded from the URL with `filtersFromParams(page.url.searchParams)`.
  const currentUser = "Jordan Wells";

  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;
  const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
  const ahead = (ms: number) => new Date(Date.now() + ms).toISOString();

  const base = {
    pageType: "homepage",
    createdBy: "Jordan Wells",
    lastCopiedToCmsAt: null,
    changesSinceCopy: 0,
    goesLiveAt: null,
    lockedBy: null,
    isTemplate: false,
    archived: false,
    deletedAt: null,
    thumbnail: null,
  } as const;

  const builds: Build[] = [
    {
      ...base,
      id: "b1",
      name: "10.02.26 Spencer's Homepage (Copy)",
      brand: "spencers",
      status: "Draft",
      createdBy: "Samantha Osborn",
      lastEditedBy: "Samantha Osborn",
      updatedAt: ago(2 * MINUTE),
      lockedBy: "Samantha Osborn",
    },
    {
      ...base,
      id: "b2",
      name: "11/1 Christmas Homepage Idea",
      brand: "spirit",
      status: "Draft",
      createdBy: "maddie kelly",
      lastEditedBy: "maddie kelly",
      updatedAt: ago(7 * HOUR),
      goesLiveAt: ahead(23 * DAY),
    },
    {
      ...base,
      id: "b3",
      name: "10/6/26 UPDATED HP",
      brand: "spirit",
      status: "Live",
      createdBy: "Kelsey",
      lastEditedBy: "Kelsey",
      updatedAt: ago(5 * HOUR),
      lastCopiedToCmsAt: ago(3 * HOUR),
      goesLiveAt: ago(14 * DAY),
    },
    {
      ...base,
      id: "b4",
      name: "10.06.26 Spencer's Homepage",
      brand: "spencers",
      status: "Ready",
      createdBy: "Jordan Wells",
      lastEditedBy: "Jordan Wells",
      updatedAt: ago(8 * HOUR),
      lastCopiedToCmsAt: ago(DAY),
      changesSinceCopy: 3,
      goesLiveAt: ahead(DAY),
    },
    {
      ...base,
      id: "b5",
      name: "Halloween countdown",
      brand: "spirit",
      status: "Ready",
      createdBy: "Kelsey",
      lastEditedBy: "Kelsey",
      updatedAt: ago(17 * DAY),
      lastCopiedToCmsAt: ago(17 * DAY),
      goesLiveAt: ago(2 * DAY),
    },
    {
      ...base,
      id: "b6",
      name: "SW-Template - October 1, 2026",
      brand: "spencers",
      status: "Draft",
      createdBy: "Bill Mangan",
      lastEditedBy: "Bill Mangan",
      updatedAt: ago(19 * DAY),
      isTemplate: true,
    },
    {
      ...base,
      id: "b7",
      name: "09.29.26 Homepage",
      brand: "spencers",
      status: "Draft",
      createdBy: "Bill Mangan",
      lastEditedBy: "Bill Mangan",
      updatedAt: ago(21 * DAY),
    },
    {
      ...base,
      id: "b8",
      name: "Back to school wrap-up",
      brand: "spencers",
      status: "Draft",
      createdBy: "maddie kelly",
      lastEditedBy: "maddie kelly",
      updatedAt: ago(38 * DAY),
    },
  ];

  let filters = $state<Filters>({ ...DEFAULT_FILTERS });
  let sort = $state<SortKey>("updated");
  let viewMode = $state<ViewMode>("list");

  // The address bar follows the view, so a refresh or a shared link opens the same list.
  const search = $derived(filtersToParams(filters, sort, viewMode).toString());

  function handleAction(action: BuildAction, build: Build) {
    console.log(action, build.id);
  }
</script>

<Page>
  <BuildManager
    {builds}
    {currentUser}
    isAdmin
    resume={builds[3]}
    bind:filters
    bind:sort
    bind:viewMode
    onaction={handleAction}
    onnewbuild={() => console.log("new build")}
    onfromtemplate={() => (filters = { ...filters, scope: "templates" })}
  />
  <!-- {search} goes to history.replaceState or goto(`?${search}`, { replaceState: true, keepFocus: true }). -->
  <p hidden>{search}</p>
</Page>
