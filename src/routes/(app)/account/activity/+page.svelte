<script lang="ts">
  import { onMount } from "svelte";
  import { getRecentActivity, type ActivityCounts, type ActivityItem } from "#lib/api/account.remote.js";
  import { openBuildAction } from "#lib/api/builds.actions.ts";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import ActivitySkeleton from "#lib/components/app/account/ActivitySkeleton.svelte";
  import { getAccountContext } from "#lib/components/app/account/account-context.ts";

  const appState = getAppState();
  const { notify } = getAccountContext();

  const BRAND_LABELS: Record<string, string> = { spencers: "Spencer's", spirit: "Spirit" };
  const BRAND_DOTS: Record<string, string> = { spencers: "#0f9d94", spirit: "#e8710a" };
  const KIND_LABELS = { copy: "Copied code", edit: "Edited" } as const;
  const FILTERS = [
    { id: "all", label: "All" },
    { id: "copy", label: "Copies" },
    { id: "edit", label: "Edits" },
  ] as const;
  type ActivityFilter = (typeof FILTERS)[number]["id"];

  let activity = $state.raw<ActivityItem[] | null>(null);
  let activityMore = $state(false);
  let activityFilter = $state<ActivityFilter>("all");
  let activityCounts = $state<ActivityCounts>({ all: 0, copy: 0, edit: 0 });
  let activityError = $state("");
  let activityLoading = $state(false);
  let openingBuild = $state<string | null>(null);

  async function loadActivity(more = false) {
    activityError = "";
    activityLoading = true;
    try {
      const page = await getRecentActivity({ filter: activityFilter, offset: more ? (activity?.length ?? 0) : 0, limit: 10 });
      activity = more ? [...(activity ?? []), ...page.items] : page.items;
      activityMore = page.hasMore;
      activityCounts = page.counts;
    } catch (error) {
      console.error("Failed to load activity", error);
      activityError = "Couldn't load your recent activity. Try again.";
    } finally {
      activityLoading = false;
    }
  }

  onMount(() => loadActivity());

  function chooseFilter(id: ActivityFilter) {
    if (id === activityFilter) return;
    activityFilter = id;
    activity = null;
    loadActivity();
  }

  // Today, Yesterday, then everything older, by the viewer's own calendar day.
  type ActivityGroup = { label: string; items: ActivityItem[] };
  function groupActivity(items: ActivityItem[]): ActivityGroup[] {
    const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const today = startOfDay(new Date());
    const day = 86_400_000;
    const groups: ActivityGroup[] = [];
    for (const item of items) {
      const at = startOfDay(new Date(item.at));
      const label = at >= today ? "Today" : at >= today - day ? "Yesterday" : "Earlier";
      const last = groups[groups.length - 1];
      if (last?.label === label) last.items.push(item);
      else groups.push({ label, items: [item] });
    }
    return groups;
  }

  // A clock time for today and yesterday, a date after that.
  function activityTime(iso: string): string {
    const date = new Date(iso);
    const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    return startOfDay(date) >= startOfDay(new Date()) - 86_400_000
      ? date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
      : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  async function openBuild(item: ActivityItem) {
    openingBuild = item.id;
    const result = await openBuildAction(appState, { id: item.buildId }, { viewOnly: !appState.can("edit") });
    openingBuild = null;
    if (!result.ok) notify("Couldn't open that build. It may have been deleted.");
  }
</script>

<svelte:head>
  <title>Recent activity - My account - Page Builder</title>
</svelte:head>

<section class="app-account-page__panel" aria-labelledby="account-heading-activity">
  <header class="app-account-page__header">
    <h2 id="account-heading-activity" class="app-account-page__heading">Recent activity</h2>
    <p class="app-account-page__hint app-account-page__hint--flush">
      Your last copies and edits, so you can see what went to the CMS. Kept for 90 days.
    </p>
  </header>

  <div class="app-account-page__filters" role="group" aria-label="Filter activity">
    {#each FILTERS as filter (filter.id)}
      <button
        type="button"
        class="app-account-page__filter"
        aria-pressed={activityFilter === filter.id}
        onclick={() => chooseFilter(filter.id)}
      >
        {filter.label}{activity || activityCounts.all ? ` · ${activityCounts[filter.id]}` : ""}
      </button>
    {/each}
  </div>

  {#if activityError}
    <p class="app-account-page__error" role="alert">
      {activityError} <Button variant="link" onclick={() => loadActivity(activity !== null)}>Try again</Button>
    </p>
  {:else if !activity}
    <ActivitySkeleton />
  {:else if activity.length === 0}
    <p class="app-account-page__hint">
      {activityCounts.all === 0
        ? "Nothing yet. When you copy code or save changes to a build, it shows up here."
        : "Nothing of that kind in the last 90 days."}
    </p>
  {:else}
    {#each groupActivity(activity) as group (group.label)}
      <h3 class="app-account-page__group">{group.label}</h3>
      <ul class="app-account-page__activity">
        {#each group.items as item (item.id)}
          <li class="app-account-page__activity-row">
            <span class="app-account-page__activity-icon" aria-hidden="true">
              <Icon size={18}>
                <use href={item.kind === "copy" ? "#content-copy" : "#pencil-outline"} />
              </Icon>
            </span>
            <div class="app-account-page__item-main">
              <span class="app-account-page__item-title">{item.name}</span>
              <span class="app-account-page__activity-meta">
                {KIND_LABELS[item.kind]} ·
                <span class="app-account-page__dot" style:background-color={BRAND_DOTS[item.brand] ?? "#8b929c"}></span>
                {BRAND_LABELS[item.brand] ?? item.brand}
              </span>
            </div>
            <time class="app-account-page__activity-time" datetime={item.at}>{activityTime(item.at)}</time>
            <Button
              variant="link"
              loading={openingBuild === item.id}
              disabled={openingBuild !== null}
              aria-label="Open {item.name}"
              onclick={() => openBuild(item)}
            >
              Open
            </Button>
          </li>
        {/each}
      </ul>
    {/each}
    <p class="app-account-page__hint app-account-page__activity-footer">
      Showing {activity.length} of {activityCounts[activityFilter]}. Open a row to jump to that build.
    </p>
    {#if activityMore}
      <div class="app-account-page__actions">
        <Button variant="outlined" color="neutral" loading={activityLoading} onclick={() => loadActivity(true)}>
          Show more
        </Button>
      </div>
    {/if}
  {/if}
</section>
