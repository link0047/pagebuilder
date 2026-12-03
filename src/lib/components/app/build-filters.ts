import { BRANDS, formatDate } from "./build-helpers";
import type { BrandId, Build, BuildStatus, PageType, ViewMode } from "./build.types";

export type Scope = "all" | "mine" | "templates" | "archived";
/** What the Archived tab shows: builds that were archived, or builds that were deleted in the last 30 days. */
export type ArchiveView = "archived" | "deleted";
export type UpdatedRange = "any" | "24h" | "7d" | "30d" | "custom";
export type SortKey = "updated" | "oldest" | "name" | "goes-live";

export type Filters = {
  query: string;
  scope: Scope;
  /** Only used while `scope` is "archived". */
  archiveView: ArchiveView;
  brand: BrandId | "all";
  statuses: BuildStatus[];
  pageTypes: PageType[];
  updated: UpdatedRange;
  /** yyyy-mm-dd, for the custom range. Empty when not set. */
  from: string;
  to: string;
};

export const DEFAULT_FILTERS: Filters = {
  query: "",
  scope: "all",
  archiveView: "archived",
  brand: "all",
  statuses: [],
  pageTypes: [],
  updated: "any",
  from: "",
  to: "",
};

export const SCOPES: { value: Scope; label: string }[] = [
  { value: "all", label: "All builds" },
  { value: "mine", label: "My builds" },
  { value: "templates", label: "Templates" },
  { value: "archived", label: "Archived" },
];

/** The tabs for someone who can't edit (a Viewer): they have no builds of their own and can't start from a template. */
export const VIEWER_SCOPES: Scope[] = ["all", "archived"];

export const ARCHIVE_VIEWS: { value: ArchiveView; label: string }[] = [
  { value: "archived", label: "Archived" },
  { value: "deleted", label: "Recently deleted" },
];

export const STATUSES: BuildStatus[] = ["Draft", "In Review", "Approved", "Ready", "Live"];

export const PAGE_TYPES: { value: PageType; label: string; available: boolean }[] = [
  { value: "homepage", label: "Homepage", available: true },
  { value: "category", label: "Category page", available: false },
  { value: "freeform", label: "Freeform", available: false },
];

export const UPDATED_RANGES: { value: UpdatedRange; label: string }[] = [
  { value: "any", label: "Any time" },
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "custom", label: "Custom range" },
];

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "updated", label: "Recently updated" },
  { value: "oldest", label: "Least recently updated" },
  { value: "name", label: "Name A to Z" },
  { value: "goes-live", label: "Goes live soonest" },
];

const DAY = 24 * 60 * 60 * 1000;

// ---- Scope, filter and sort -------------------------------------------------

export function scopeBuilds(
  builds: Build[],
  scope: Scope,
  currentUser: string,
  archiveView: ArchiveView = "archived",
): Build[] {
  // A deleted build only ever shows under Archived > Recently deleted.
  const live = builds.filter((build) => !build.deletedAt);

  switch (scope) {
    case "archived":
      return archiveView === "deleted"
        ? builds.filter((build) => !!build.deletedAt)
        : live.filter((build) => build.archived);
    case "templates":
      return live.filter((build) => build.isTemplate && !build.archived);
    case "mine":
      return live.filter((build) => !build.archived && build.createdBy === currentUser);
    default:
      return live.filter((build) => !build.archived);
  }
}

/** yyyy-mm-dd as local midnight, or null. */
function localDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** The start date is after the end date. Such a range filters nothing, and the form says why. */
export function isRangeInvalid(filters: Filters): boolean {
  return filters.updated === "custom" && !!filters.from && !!filters.to && filters.from > filters.to;
}

function matchesUpdated(build: Build, filters: Filters, now: Date): boolean {
  if (filters.updated === "any") return true;

  const updated = new Date(build.updatedAt).getTime();

  if (filters.updated === "custom") {
    if (isRangeInvalid(filters)) return true;
    const from = localDate(filters.from);
    const to = localDate(filters.to);
    if (from && updated < from.getTime()) return false;
    // The end date is inclusive, so the range runs to the start of the next day.
    if (to && updated >= new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1).getTime()) return false;
    return true;
  }

  const windows = { "24h": DAY, "7d": 7 * DAY, "30d": 30 * DAY } as const;
  return now.getTime() - updated <= windows[filters.updated];
}

function matchesQuery(build: Build, query: string, now: Date): boolean {
  if (!query) return true;
  const haystack = [build.name, build.lastEditedBy, build.createdBy, formatDate(build.updatedAt, now)]
    .join(" ")
    .toLowerCase();
  return query.split(/\s+/).every((term) => haystack.includes(term));
}

/** Everything except scope, which `scopeBuilds` handles. */
export function filterBuilds(builds: Build[], filters: Filters, now: Date = new Date()): Build[] {
  const query = filters.query.trim().toLowerCase();

  return builds.filter(
    (build) =>
      (filters.brand === "all" || build.brand === filters.brand) &&
      (filters.statuses.length === 0 || filters.statuses.includes(build.status)) &&
      (filters.pageTypes.length === 0 || filters.pageTypes.includes(build.pageType)) &&
      matchesUpdated(build, filters, now) &&
      matchesQuery(build, query, now),
  );
}

export function sortBuilds(builds: Build[], sort: SortKey): Build[] {
  const list = [...builds];
  const time = (iso: string) => new Date(iso).getTime();

  switch (sort) {
    case "oldest":
      return list.sort((a, b) => time(a.updatedAt) - time(b.updatedAt));
    case "name":
      return list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }));
    case "goes-live":
      // Builds with no date go last.
      return list.sort((a, b) => {
        if (!a.goesLiveAt && !b.goesLiveAt) return 0;
        if (!a.goesLiveAt) return 1;
        if (!b.goesLiveAt) return -1;
        return time(a.goesLiveAt) - time(b.goesLiveAt);
      });
    default:
      return list.sort((a, b) => time(b.updatedAt) - time(a.updatedAt));
  }
}

// ---- Counts and descriptions -------------------------------------------------

export function countStatuses(builds: Build[]): Record<BuildStatus, number> {
  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0])) as Record<BuildStatus, number>;
  for (const build of builds) counts[build.status] += 1;
  return counts;
}

export function countPageTypes(builds: Build[]): Record<PageType, number> {
  const counts = Object.fromEntries(PAGE_TYPES.map((type) => [type.value, 0])) as Record<PageType, number>;
  for (const build of builds) counts[build.pageType] += 1;
  return counts;
}

export function pluralBuilds(count: number): string {
  return `${count} ${count === 1 ? "build" : "builds"}`;
}

/** "Draft, Ready" or "Draft, Ready +1". Undefined when there is nothing. */
export function summarize(values: string[]): string | undefined {
  if (values.length === 0) return undefined;
  if (values.length <= 2) return values.join(", ");
  return `${values.slice(0, 2).join(", ")} +${values.length - 2}`;
}

/** What the Updated chip shows: "Last 7 days", "Oct 1 to Oct 13". Undefined when no range is set. */
export function describeUpdated(filters: Filters): string | undefined {
  if (filters.updated === "any") return undefined;

  if (filters.updated !== "custom") {
    return UPDATED_RANGES.find((range) => range.value === filters.updated)?.label;
  }

  const from = localDate(filters.from);
  const to = localDate(filters.to);
  const format = (date: Date) => formatDate(date.toISOString());

  if (from && to) return `${format(from)} to ${format(to)}`;
  if (from) return `From ${format(from)}`;
  if (to) return `Until ${format(to)}`;
  return "Custom range";
}

export function hasActiveFilters(filters: Filters): boolean {
  return (
    filters.brand !== "all" ||
    filters.statuses.length > 0 ||
    filters.pageTypes.length > 0 ||
    filters.updated !== "any"
  );
}

/** The chips and dropdowns, but not the search text or the scope tabs. */
export function clearFilters(filters: Filters): Filters {
  return { ...filters, brand: "all", statuses: [], pageTypes: [], updated: "any", from: "", to: "" };
}

// ---- URL ---------------------------------------------------------------------

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function pickMany<T extends string>(value: string | null, allowed: readonly T[]): T[] {
  return (value ?? "").split(",").filter((item): item is T => allowed.includes(item as T));
}

function pickDate(value: string | null): string {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

/**
 * What the list starts as when the address says nothing: the built-in defaults, or what the person saved
 * (their last view and sort, and their default brand).
 */
export type StartingPoint = { view: ViewMode; sort: SortKey; brand: BrandId | "all" };

export const BUILT_IN_START: StartingPoint = { view: "list", sort: "updated", brand: "all" };

/**
 * Only what differs from the starting point, so a plain list has a plain URL. The starting point is the person's
 * own, so choosing the built-in view while they have saved another one writes it into the address.
 */
export function filtersToParams(
  filters: Filters,
  sort: SortKey,
  view: ViewMode,
  start: StartingPoint = BUILT_IN_START,
): URLSearchParams {
  const params = new URLSearchParams();
  const query = filters.query.trim();

  if (query) params.set("q", query);
  if (filters.scope !== "all") params.set("scope", filters.scope);
  if (filters.scope === "archived" && filters.archiveView !== "archived") params.set("archive", filters.archiveView);
  if (filters.brand !== start.brand) params.set("brand", filters.brand);
  if (filters.statuses.length) params.set("status", filters.statuses.join(","));
  if (filters.pageTypes.length) params.set("type", filters.pageTypes.join(","));
  if (filters.updated !== "any") params.set("updated", filters.updated);
  if (filters.updated === "custom") {
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
  }
  if (sort !== start.sort) params.set("sort", sort);
  if (view !== start.view) params.set("view", view);

  return params;
}

/** Anything that isn't a known value falls back to the default, so a bad link still opens the list. */
export function filtersFromParams(
  params: URLSearchParams,
  start: StartingPoint = BUILT_IN_START,
  /** The tabs this person has. A link to another one opens All builds. */
  scopes: Scope[] = SCOPES.map((scope) => scope.value),
): { filters: Filters; sort: SortKey; view: ViewMode } {
  const brands = ["all", ...Object.keys(BRANDS)] as (BrandId | "all")[];

  return {
    filters: {
      query: params.get("q") ?? "",
      scope: pick(params.get("scope"), scopes, "all"),
      archiveView: pick(params.get("archive"), ARCHIVE_VIEWS.map((view) => view.value), "archived"),
      brand: pick(params.get("brand"), brands, start.brand),
      statuses: pickMany(params.get("status"), STATUSES),
      pageTypes: pickMany(params.get("type"), PAGE_TYPES.map((type) => type.value)),
      updated: pick(params.get("updated"), UPDATED_RANGES.map((range) => range.value), "any"),
      from: pickDate(params.get("from")),
      to: pickDate(params.get("to")),
    },
    sort: pick(params.get("sort"), SORT_OPTIONS.map((option) => option.value), start.sort),
    view: pick(params.get("view"), ["list", "grid"] as const, start.view),
  };
}
