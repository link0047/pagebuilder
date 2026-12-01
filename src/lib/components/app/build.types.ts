export type ViewMode = "list" | "grid";

export type BuildStatus = "Draft" | "In Review" | "Approved" | "Ready" | "Live";

export type BrandId = "spencers" | "spirit";

export type PageType = "homepage" | "category" | "freeform";

/**
 * The "…" menu's choices are emitted here too, so BuildManager's parent handles every action in one place.
 * `delete` is only a request: the parent should ask for confirmation before deleting anything.
 */
export type BuildAction =
  | "edit"
  | "view"
  | "duplicate"
  | "settings"
  | "share"
  | "save-as-template"
  | "archive"
  | "restore"
  | "delete";

export type Build = {
  id: string;
  name: string;
  brand: BrandId;
  pageType: PageType;
  status: BuildStatus;
  createdBy: string;
  lastEditedBy: string;
  /** ISO 8601 timestamps. */
  updatedAt: string;
  lastCopiedToCmsAt: string | null;
  changesSinceCopy: number;
  goesLiveAt: string | null;
  lockedBy: string | null;
  isTemplate: boolean;
  archived: boolean;
  /** Set when the build was deleted. Deleted builds stay under Archived > Recently deleted for 30 days. */
  deletedAt: string | null;
  thumbnail: string | null;
};

export type BuildViewContext = {
  readonly view: ViewMode;
};
