export const BUILD_STATUSES = ["Draft", "In Review", "Approved", "Ready", "Live"] as const;
export const BRAND_IDS = ["spencers", "spirit"] as const;
export const PAGE_TYPES = ["homepage", "category", "freeform"] as const;
export const SAVED_SECTION_VISIBILITIES = ["private", "brand"] as const;
export const SAVED_SECTION_SORTS = ["name", "type", "updated", "used"] as const;

export type BuildStatus = (typeof BUILD_STATUSES)[number];
export type BrandId = (typeof BRAND_IDS)[number];
export type PageType = (typeof PAGE_TYPES)[number];
export type SavedSectionVisibility = (typeof SAVED_SECTION_VISIBILITIES)[number];
export type SavedSectionSort = (typeof SAVED_SECTION_SORTS)[number];

// Allowed status moves. Role checks live in server/session.ts.
export const BUILD_STATUS_TRANSITIONS: Record<BuildStatus, readonly BuildStatus[]> = {
  Draft: ["In Review"],
  "In Review": ["Draft", "Approved"],
  Approved: ["Draft", "Ready"],
  Ready: ["Draft", "Live"],
  Live: ["Draft"],
};

// Saving changes to a build in one of these statuses sends it back to Draft, so an approval always matches what was
// approved. Live is left alone. The same list is in the UPDATE in updateBuild (builds.remote.ts).
export const EDIT_RESETS_STATUS: readonly BuildStatus[] = ["In Review", "Approved", "Ready"];

// Built-in template. It is a constant, not a database row, so it can't be edited or deleted.
export const BLANK_TEMPLATE = {
  id: "blank",
  name: "Blank",
  description: "An empty page. Always available.",
  content: {},
} as const;

// Stamped on a section node inside builds.content when it is inserted from the library. It only records
// where the copy came from, for "Used in N builds". The copy never changes when the saved section does.
export type SavedSectionRef = { id: string };

export type Cursor = { created_at: string; id: string };

export type BuildFilters = {
  q?: string;
  authorId?: string;
  brand?: BrandId;
  status?: BuildStatus;
  buildType?: PageType;
  dateField?: "created" | "updated";
  from?: string; // ISO timestamp, inclusive
  to?: string; // ISO timestamp, exclusive
};

export type BuildListItem = {
  id: string;
  name: string;
  build_type: PageType;
  brand: BrandId;
  status: BuildStatus;
  created_at: string;
  updated_at: string;
  thumbnail_url: string | null;
  locked_by: string | null;
  locked_at: string | null;
  author: string | null;
  updated_by_name: string | null;
  locked_by_name: string | null;
  /** True while locked_by holds a lock that has not gone stale. */
  lock_active: boolean;
  last_copied_to_cms_at: string | null;
  /** Saves since the last CMS copy. 0 when never copied. */
  changes_since_copy: number;
  goes_live_at: string | null;
  archived_at: string | null;
  deleted_at: string | null;
  is_template: boolean;
  /** Who made it. Null once that person's account has been deleted. */
  created_by: string | null;
};

export type BuildResult = BuildListItem & {
  version: number;
  content: any; // or RootNode if you import it
};

export type TemplateResult = {
  id: string;
  name: string;
  description: string | null;
  build_type: PageType;
  brand: BrandId;
  content: any;
  thumbnail_url: string | null;
  author: string | null;
  /** Who made it. Null once that person's account has been deleted. */
  created_by: string | null;
  /** Goes up by one at every save. Sent back as baseRevision when the template is edited. */
  revision: number;
  created_at: string;
  updated_at: string;
};

export type SavedSectionListItem = {
  id: string;
  name: string;
  section_type: string;
  brand: BrandId;
  visibility: SavedSectionVisibility;
  thumbnail_url: string | null;
  updated_at: string;
  author: string | null;
  used_in_builds: number;
};

export type SavedSectionUsage = {
  build_id: string;
  build_name: string;
  build_status: BuildStatus;
};

// A saved section is a snapshot. Inserting it copies its content, and from then on the build's copy
// and the saved section go their own ways.
export type SavedSectionDetail = Omit<SavedSectionListItem, "used_in_builds"> & {
  content: any;
  revision: number;
  created_by: string | null;
  usages: SavedSectionUsage[];
};
