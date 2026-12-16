import type {
  ComponentNode,
  RootNode,
  PageTreeNode,
  TreePath,
  PageSettings,
  PageHeading,
  PageSection
} from "#lib/components/page-tree.types.ts";
import type { BuildType } from "#lib/schema/builds.ts";
import type { BrandId, BuildStatus } from "#lib/types/builds.types.ts";
import type { PartialComponentNode } from "./component-registry";
import type { User } from "better-auth";
import { parseRole, roleCan, type AccessRequest, type Capability, type Role } from "#lib/types/roles.types.js";
import type { Preferences } from "#lib/types/settings.types.js";

import * as Sentry from "@sentry/sveltekit";
import { getContext, setContext } from "svelte";
import { PREVIEW_WIDTHS, type PreviewMode } from "#lib/constants/breakpoints.ts";
import { getComponentDefinition } from "./component-registry";
import { migrateLegacyHeading } from "./legacy-headings";
import { headingAfterBrandChange } from "./default-heading";
import { nodesToChange, shapeCounts, type ShapeCounts, type ShapeKind } from "./shape-bulk";
import { loadExpansion, saveExpansion, type Expansion } from "./section-expansion";

const APP_KEY = Symbol("pagetree");

const HISTORY_LIMIT = 100;
// Edits to the same property closer together than this share one undo step,
// so a slider drag or a burst of typing undoes in one go.
const COALESCE_WINDOW_MS = 1000;

// Default brand for a signed-in user, from their email domain.
const BRAND_BY_DOMAIN: Record<string, BrandId> = {
  "spirithalloween.com": "spirit",
  "spencergifts.com": "spencers",
};
const DEFAULT_BRAND: BrandId = "spirit";

const EMPTY_TREE: RootNode = {
  name: "root",
  type: "root",
  children: [],
};

type Selection = { node: ComponentNode; path: TreePath };

/** An earlier version shown in the editor's preview, read-only, until the author restores it or goes back. */
export type VersionPreview = {
  version: number;
  /** For the banner: the version's name or kind, for example Auto-saved. */
  title: string;
  /** ISO time of the version. */
  at: string;
  tree: RootNode;
  /** Restores this version. Throws with a message for the banner if it can't. */
  restore: () => Promise<void>;
  /** Reopens the version history list. */
  browse: () => void;
};

// Every property path is "<root>.<rest>". The first three roots address the
// selected component; "page" and "heading" address the page itself.
type AddressRoot = "props" | "data" | "meta" | "page" | "heading";
type Address = { root: AddressRoot; keyParts: string[] };

/** Everything that makes the document different from what is saved. */
function sign(tree: RootNode, buildType: BuildType, buildName: string | null): string {
  return JSON.stringify([tree, buildType, buildName]);
}

/**
 * A saved section or a template opened in the editor to change the original. The editor holds it the way it holds a
 * build, but it is saved with the library's own functions, by hand, and checked against `revision`.
 */
export type LibraryItem = {
  kind: "section" | "template";
  id: string;
  /** The revision it was opened or last saved at. Sent back as baseRevision. */
  revision: number;
};

class AppState {
  // -------------------------
  // Private state
  // -------------------------

  #pageTree = $state<RootNode>(structuredClone(EMPTY_TREE));
  #previewMode = $state<PreviewMode>("desktop");
  #inspect = $state(true);
  // Counts requests to rename the selected section. The properties panel starts its rename field when it changes.
  #renameRequest = $state(0);
  // The page the open build was opened from, so leaving the editor can go back to it.
  #returnTo: string | null = null;
  #previewPaneWidth = $state(0);

  #currentBuildId = $state<string | null>(null);
  // Set while a saved section or a template is open instead of a build. There is no build id then.
  #libraryItem = $state<LibraryItem | null>(null);
  #buildName = $state<string | null>(null);
  #user = $state<User | null>(null);
  // The person's Preferences, loaded when the app opens and updated when they change one on My account.
  // Null until loaded, so nothing applies a default before the real value arrives.
  #preferences = $state.raw<Preferences | null>(null);
  // Access requests waiting for an admin. Shown on the Users item, and kept current by the Users page.
  #pendingRequests = $state(0);
  #accessRequests = $state.raw<AccessRequest[]>([]);
  #userResolved = $state(false);
  #lastSavedAt = $state<Date | null>(null);
  #statusMessage = $state<string | null>(null);
  #buildType = $state<BuildType>("homepage");
  // The version this document was loaded or last saved at. Sent back as baseVersion on save.
  #currentVersion = $state(1);
  #brand = $state<BrandId>(DEFAULT_BRAND);
  #buildStatus = $state<BuildStatus>("Draft");
  #selectedSection = $state<PageSection | null>(null);

  #isLocked = $state(false);
  #lockedBy = $state<string | null>(null);

  // View-only: the build is open but someone else holds the lock. Holds that person's name (empty when
  // unknown), or null when this person can edit. Nothing in the document can change while it is set.
  #viewOnlyHolder = $state<string | null>(null);
  #versionPreview = $state.raw<VersionPreview | null>(null);
  // True once the person being watched has let go of the lock, so the viewer can take over.
  #viewOnlyFree = $state(false);

  // Selection is the node's id and nothing else. The node and its path are
  // derived from the tree, so reordering, deleting and undo can't leave a
  // stale reference behind.
  #selectedId = $state<string | null>(null);
  #selected = $derived.by<Selection | null>(() => {
    if (!this.#selectedId) return null;
    return this.#findById(this.#selectedId);
  });
  #isPropertiesPanelOpen = $state(false);

  #hoveredComponentPath = $state<number[] | null>(null);

  // Which sections are open in the Page structure, by section id. Saved per build in session storage, so leaving a
  // build and coming back finds it as it was left. A section with no entry takes the "start collapsed" preference.
  #expanded = $state<Expansion>({});

  // History. Whole-tree snapshots are fine at page-builder sizes. `raw` so
  // the stored snapshots aren't wrapped in proxies.
  #past = $state.raw<RootNode[]>([]);
  #future = $state.raw<RootNode[]>([]);
  #lastCoalesceKey: string | null = null;
  #lastMutationAt = 0;

  // "Dirty" means the document differs from what was last saved. Comparing,
  // not flagging, so undoing back to the saved state clears it.
  #savedSignature = $state(sign(EMPTY_TREE, "homepage", null));
  #signature = $derived(
    sign($state.snapshot(this.#pageTree) as RootNode, this.#buildType, this.#buildName)
  );
  #pendingSaveTree: RootNode | null = null;

  // -------------------------
  // Getters — page tree
  // -------------------------

  get pageTree(): RootNode {
    return this.#pageTree;
  }

  get pageSettings(): PageSettings {
    return this.#pageTree.settings ?? {};
  }

  get pageHeading(): PageHeading {
    return this.#pageTree.heading ?? { hidden: true };
  }

  get selectedSection(): PageSection | null {
    return this.#selectedSection;
  }

  // -------------------------
  // Getters — preview
  // -------------------------

  get previewMode(): PreviewMode {
    return this.#previewMode;
  }

  set previewMode(mode: PreviewMode) {
    this.#previewMode = mode;
  }

  /** The Inspect toggle in the top bar: the overlay (hover and selection boxes, plus buttons, section actions) on the preview. */
  get inspect(): boolean {
    return this.#inspect;
  }

  set inspect(value: boolean) {
    this.#inspect = value;
  }

  get previewWidth(): number {
    return PREVIEW_WIDTHS[this.#previewMode] ?? PREVIEW_WIDTHS.desktop;
  }

  get previewPaneWidth(): number {
    return this.#previewPaneWidth;
  }

  get statusMessage(): string | null {
    return this.#statusMessage;
  }

  get buildType(): BuildType {
    return this.#buildType;
  }

  // -------------------------
  // Getters — build identity
  // -------------------------

  get currentBuildId(): string | null {
    return this.#currentBuildId;
  }

  /** The saved section or template being edited, or null for a build. */
  get libraryItem(): LibraryItem | null {
    return this.#libraryItem;
  }

  /** True while a build or a library item is open, which is when the editor shows the workspace. */
  get hasDocument(): boolean {
    return this.#currentBuildId !== null || this.#libraryItem !== null;
  }

  /** A saved section is open. It is one section, so sections can't be added, copied or deleted. */
  get isSectionEdit(): boolean {
    return this.#libraryItem?.kind === "section";
  }

  /** Why the library item can't be saved as it is, or null. A saved section is exactly one section. */
  get libraryProblem(): string | null {
    if (this.#libraryItem?.kind !== "section") return null;
    const count = this.#pageTree.children.length;
    if (count === 1) return null;
    return count === 0
      ? "A saved section needs its section. Undo the delete before saving."
      : "A saved section is one section. Remove the others before saving.";
  }

  get buildName(): string | null {
    return this.#buildName;
  }

  get currentVersion(): number {
    return this.#currentVersion;
  }

  get brand(): BrandId {
    return this.#brand;
  }

  get buildStatus(): BuildStatus {
    return this.#buildStatus;
  }

  get lastSavedAt(): Date | null {
    return this.#lastSavedAt;
  }

  get isDirty(): boolean {
    return this.#signature !== this.#savedSignature;
  }

  // -------------------------
  // Getters — history
  // -------------------------

  get canUndo(): boolean {
    return this.#past.length > 0;
  }

  get canRedo(): boolean {
    return this.#future.length > 0;
  }

  // -------------------------
  // Getters — lock state
  // -------------------------

  get isLocked(): boolean {
    return this.#isLocked;
  }

  get lockedBy(): string | null {
    return this.#lockedBy;
  }

  /** True while looking at a build someone else is editing. Every edit is refused. */
  /** Someone else holds the lock. This is about the lock, so it stays false while previewing an earlier version. */
  get isViewOnly(): boolean {
    return this.#viewOnlyHolder !== null;
  }

  /** The page cannot be changed here: someone else is editing, or an earlier version is on show. */
  get isReadOnly(): boolean {
    return this.#viewOnlyHolder !== null || this.#versionPreview !== null || !this.can("edit");
  }

  /** The signed-in person's role. Viewer until the user has loaded, and when the role is missing. */
  get role(): Role {
    return parseRole((this.#user as { role?: unknown } | null)?.role);
  }

  /** What this role may do. The server checks the same table, so this only decides what to show. */
  can(capability: Capability): boolean {
    return roleCan(this.role, capability);
  }

  get versionPreview(): VersionPreview | null {
    return this.#versionPreview;
  }

  get isPreviewingVersion(): boolean {
    return this.#versionPreview !== null;
  }

  startVersionPreview(preview: VersionPreview): void {
    const tree = structuredClone(preview.tree);
    this.#repairTree(tree);
    this.#versionPreview = { ...preview, tree };
    this.#resetSelection();
  }

  endVersionPreview(): void {
    this.#versionPreview = null;
  }

  /** Name of the person editing the build being viewed. Empty when it isn't known. */
  get viewOnlyHolder(): string {
    return this.#viewOnlyHolder ?? "";
  }

  /** The person being watched has let go of the lock. */
  get viewOnlyFree(): boolean {
    return this.#viewOnlyFree;
  }

  // -------------------------
  // Getters — selection
  // -------------------------

  get selectedComponent(): ComponentNode | null {
    return this.#selected?.node ?? null;
  }

  get selectedComponentPath(): number[] | null {
    return this.#selected?.path ?? null;
  }

  get selectedComponentId(): string | null {
    return this.#selectedId;
  }

  get isPropertiesPanelOpen(): boolean {
    return this.#isPropertiesPanelOpen;
  }

  // -------------------------
  // Getters — hover
  // -------------------------

  get hoveredComponentPath(): number[] | null {
    return this.#hoveredComponentPath;
  }

  get userResolved(): boolean {
    return this.#userResolved;
  }

  get user() {
    return this.#user;
  }

  get pendingRequests(): number {
    return this.#pendingRequests;
  }

  setPendingRequests(count: number): void {
    this.#pendingRequests = Math.max(0, count);
  }

  /** Who is waiting for access, from the live list. Admins only. Also sets the count on the Users item. */
  get accessRequests(): AccessRequest[] {
    return this.#accessRequests;
  }

  setAccessRequests(requests: AccessRequest[]): void {
    this.#accessRequests = requests;
    this.#pendingRequests = requests.length;
  }

  get preferences(): Preferences | null {
    return this.#preferences;
  }

  setPreferences(preferences: Preferences | null): void {
    this.#preferences = preferences ? { ...preferences } : null;
  }

  setUser(user: User | null): void {
    this.#user = user;
    this.#userResolved = true;
    // Only pick a default when no build is open, so an open build keeps its own brand.
    if (user && !this.#currentBuildId) {
      const previous = this.#brand;
      this.#brand = BRAND_BY_DOMAIN[user.email.split("@")[1]?.toLowerCase() ?? ""] ?? DEFAULT_BRAND;
      this.#applyBrandHeading(previous, true);
    }
  }

  /** Changes fields of the signed-in user (the saved name, say) without touching the brand. */
  updateUser(patch: Partial<User>): void {
    if (this.#user) this.#user = { ...this.#user, ...patch };
  }

  setBrand(brand: BrandId): void {
    const previous = this.#brand;
    this.#brand = brand;
    this.#applyBrandHeading(previous, !this.#currentBuildId);
  }

  /**
   * Gives the page the brand's default heading when it has none, or still has the old brand's. It is not an edit:
   * it adds no undo step. A new page that was unchanged stays unchanged; a saved build shows as edited, so the change is saved with it.
   */
  #applyBrandHeading(previous: BrandId | null, allowAdd: boolean): void {
    const next = headingAfterBrandChange(this.#pageTree.heading, previous, this.#brand, allowAdd);
    if (!next) return;
    const wasClean = sign(this.#pageTree, this.#buildType, this.#buildName) === this.#savedSignature;
    this.#pageTree.heading = next;
    if (wasClean && !this.#currentBuildId) this.#savedSignature = sign(this.#pageTree, this.#buildType, this.#buildName);
  }

  setPreviewPaneWidth(width: number): void {
    this.#previewPaneWidth = width;
  }

  setStatusMessage(message: string | null): void {
    this.#statusMessage = message;
  }

  setBuildType(type: BuildType): void {
    this.#buildType = type;
  }

  editSection(section: PageSection): void {
    this.#selectedSection = section;
    this.#selectedId = null;
    this.#isPropertiesPanelOpen = true;
  }

  // -------------------------
  // Build management
  // -------------------------

  loadBuild(
    buildData: RootNode,
    buildId?: string,
    buildName?: string,
    buildType?: BuildType,
    version?: number,
    brand?: BrandId,
    status?: BuildStatus,
  ): void {
    if (!buildData || buildData.type !== "root") {
      console.error("Invalid build data: expected a root node");
      // Only the shape is sent, never the content. A build that won't open is a data problem worth knowing about.
      const received = buildData as unknown as { type?: unknown } | null | undefined;
      Sentry.captureMessage("Invalid build data: expected a root node", {
        level: "error",
        tags: { area: "app-state.loadBuild" },
        extra: {
          buildId: buildId ?? null,
          received: received === null ? "null" : typeof received,
          nodeType: typeof received?.type === "string" ? received.type : null,
        },
      });
      return;
    }

    const tree = structuredClone(buildData);
    this.#repairTree(tree);

    this.#statusMessage = null;
    // Loading always starts editable. A caller that wants view-only calls enterViewOnly afterwards.
    this.#viewOnlyHolder = null;
    this.#viewOnlyFree = false;
    this.#versionPreview = null;
    this.#pageTree = tree;
    this.#currentBuildId = buildId ?? null;
    this.#libraryItem = null;
    this.#buildName = buildName ?? null;
    this.#buildType = buildType ?? "homepage";
    this.#currentVersion = version ?? 1;
    if (brand) this.#brand = brand;
    this.#buildStatus = status ?? "Draft";
    this.#lastSavedAt = null;
    this.#hoveredComponentPath = null;
    this.#resetHistory();
    this.#resetSelection();
    this.#savedSignature = sign(tree, this.#buildType, this.#buildName);
    this.#expanded = loadExpansion(buildId);
  }

  clearBuild(): void {
    this.#statusMessage = null;
    this.#pageTree = structuredClone(EMPTY_TREE);
    this.#currentBuildId = null;
    this.#libraryItem = null;
    this.#expanded = {};
    this.#buildName = null;
    this.#currentVersion = 1;
    this.#buildStatus = "Draft";
    this.#lastSavedAt = null;
    this.#isLocked = false;
    this.#lockedBy = null;
    this.#viewOnlyHolder = null;
    this.#viewOnlyFree = false;
    this.#versionPreview = null;
    this.#hoveredComponentPath = null;
    this.#resetHistory();
    this.#resetSelection();
    this.#savedSignature = sign(EMPTY_TREE, this.#buildType, null);
    this.#applyBrandHeading(null, true);
  }

  /**
   * Opens a saved section or a template to change it. A section is one component, so it is put on a page of its own
   * (no page wrapper around it); a template is a whole page. Returns false when the content is not what that kind
   * of item holds.
   */
  openLibraryItem(
    item: LibraryItem,
    content: unknown,
    options: { name: string; brand: BrandId; buildType?: BuildType },
  ): boolean {
    const node = content as { type?: string } | null;
    let tree: RootNode;
    if (item.kind === "section") {
      if (node?.type !== "component") return false;
      // wrapper is typed by the intersection so this compiles whether or not PageSettings has the property yet
      const settings: PageSettings & { wrapper?: boolean } = { wrapper: false };
      tree = { name: "root", type: "root", children: [structuredClone(content) as ComponentNode], settings };
    } else {
      if (node?.type !== "root") return false;
      tree = content as RootNode;
    }

    this.loadBuild(tree, undefined, options.name, options.buildType ?? "freeform", 1, options.brand, "Draft");
    this.#libraryItem = { ...item };
    return true;
  }

  /**
   * What to send when saving the open library item: a section's one component, or a template's whole page.
   * Like getSavePayload, it remembers what was sent so edits made while saving still count as unsaved.
   */
  getLibrarySavePayload(): { item: LibraryItem; content: unknown } | null {
    const item = this.#libraryItem;
    if (!item || this.libraryProblem) return null;

    const tree = $state.snapshot(this.#pageTree) as RootNode;
    this.#pendingSaveTree = structuredClone(tree);
    return { item, content: item.kind === "section" ? tree.children[0] : tree };
  }

  /** The save went through: the document is the saved one now, at the revision the server returned. */
  onLibrarySaved(revision: number, name?: string, id?: string): void {
    if (!this.#libraryItem) return;
    // `id` is given when the content was saved as a new item: the editor carries on with that one
    this.#libraryItem = { ...this.#libraryItem, revision, ...(id ? { id } : {}) };
    if (name !== undefined) this.#buildName = name;
    this.#lastSavedAt = new Date();

    const saved = this.#pendingSaveTree ?? ($state.snapshot(this.#pageTree) as RootNode);
    this.#savedSignature = sign(saved, this.#buildType, this.#buildName);
    this.#pendingSaveTree = null;
  }

  getSavePayload(): { content: RootNode; isNew: boolean; id: string | null; buildType: BuildType } {
    const content = $state.snapshot(this.#pageTree) as RootNode;
    // Remember exactly what was sent. Edits made while the request is in
    // flight must still count as unsaved.
    this.#pendingSaveTree = structuredClone(content);

    return {
      content,
      isNew: !this.#currentBuildId,
      id: this.#currentBuildId,
      buildType: this.#buildType,
    };
  }

  onSaveSuccess(id: string, name: string, version: number): void {
    this.#statusMessage = null;
    this.#currentBuildId = id;
    this.#buildName = name;
    this.#currentVersion = version;
    this.#lastSavedAt = new Date();

    const saved = this.#pendingSaveTree ?? ($state.snapshot(this.#pageTree) as RootNode);
    this.#savedSignature = sign(saved, this.#buildType, name);
    this.#pendingSaveTree = null;
  }

  /** Record the version returned by a save that didn't go through onSaveSuccess (rename). */
  setVersion(version: number): void {
    this.#currentVersion = version;
  }

  /** Record the status returned by setBuildStatus. */
  setBuildStatus(status: BuildStatus): void {
    this.#buildStatus = status;
  }

  renameBuild(name: string): void {
    if (this.#buildName === name) return;

    this.#buildName = name;
  }

  // -------------------------
  // Lock management
  // -------------------------

  acquireLock(userId: string): void {
    this.#isLocked = true;
    this.#lockedBy = userId;
  }

  releaseLock(): void {
    this.#isLocked = false;
    this.#lockedBy = null;
  }

  // -------------------------
  // View-only
  // -------------------------

  /** Call right after loadBuild for a build someone else is editing. */
  enterViewOnly(holderName: string): void {
    this.#viewOnlyHolder = holderName;
    this.#viewOnlyFree = false;
    this.#isLocked = false;
    this.#lockedBy = null;
    this.#resetSelection();
  }

  /** Keeps the banner in step with who holds the lock. Pass null once nobody does. */
  setViewOnlyHolder(holderName: string | null): void {
    if (this.#viewOnlyHolder === null) return;
    this.#viewOnlyFree = holderName === null;
    if (holderName !== null) this.#viewOnlyHolder = holderName;
  }

  /**
   * Replaces the document with what the editor saved. This is the only way the tree changes while
   * viewing, so it does not go through #mutate, and it leaves nothing to undo or to save.
   */
  applyRemoteBuild(content: RootNode, version: number, name: string, status: BuildStatus): void {
    if (this.#viewOnlyHolder === null || content?.type !== "root") return;

    const tree = structuredClone(content);
    this.#repairTree(tree);

    this.#pageTree = tree;
    this.#currentVersion = version;
    this.#buildName = name;
    this.#buildStatus = status;
    this.#resetHistory();
    this.#hoveredComponentPath = null;
    // Keep the selection while the section still exists, so the highlight doesn't jump.
    if (this.#selectedId && !this.#findById(this.#selectedId)) this.#resetSelection();
    this.#savedSignature = sign(tree, this.#buildType, name);
  }

  // -------------------------
  // History
  // -------------------------

  undo(): boolean {
    if (this.isReadOnly) return false;
    const previous = this.#past.at(-1);
    if (!previous) return false;

    this.#future = [...this.#future, $state.snapshot(this.#pageTree) as RootNode];
    this.#past = this.#past.slice(0, -1);
    this.#pageTree = structuredClone(previous);
    this.#afterHistoryJump();
    return true;
  }

  redo(): boolean {
    if (this.isReadOnly) return false;
    const next = this.#future.at(-1);
    if (!next) return false;

    this.#past = [...this.#past, $state.snapshot(this.#pageTree) as RootNode];
    this.#future = this.#future.slice(0, -1);
    this.#pageTree = structuredClone(next);
    this.#afterHistoryJump();
    return true;
  }

  // -------------------------
  // Tree mutation
  // -------------------------

  /** Insert at `index` in the target's children, or append when omitted. */
  insertComponent(
    component: PartialComponentNode,
    path: TreePath = [],
    index?: number
  ): boolean {
    if (this.isReadOnly) return false;
    // Inside the one section is fine. A second section beside it is not.
    if (this.isSectionEdit && path.length === 0) return false;
    const target = this.getNodeAtPath(path);
    if (!target) return false;
    // Leaf components have no children array and can't take children.
    if (target.type !== "root" && !target.children) return false;

    const newComponent = this.#normalizeComponent(component);
    this.#dedupeIds(newComponent, this.#collectIds());

    this.#mutate(() => {
      target.children = target.children ?? [];
      const at = index === undefined
        ? target.children.length
        : Math.max(0, Math.min(index, target.children.length));
      target.children.splice(at, 0, newComponent);
    });
    // Something just added is something about to be worked on, so it opens, whatever the default is
    this.setSectionExpanded(newComponent.id, true);
    return true;
  }

  /**
   * Copy a component (default: the selected one) right after the original,
   * with fresh ids on it and on every descendant. Returns the new id.
   */
  duplicateComponent(path: TreePath | null = this.selectedComponentPath): string | null {
    if (this.isReadOnly || !path || path.length === 0) return null;
    if (this.isSectionEdit && path.length === 1) return null;

    const node = this.getNodeAtPath(path);
    if (node?.type !== "component") return null;

    const parent = this.getNodeAtPath(path.slice(0, -1));
    if (!parent?.children) return null;

    const copy = structuredClone($state.snapshot(node)) as ComponentNode;
    this.#regenerateIds(copy);

    const at = path[path.length - 1] + 1;
    this.#mutate(() => {
      parent.children!.splice(at, 0, copy);
    });
    return copy.id ?? null;
  }

  /** Hides a component from the page, or shows it again. It stays in the tree and in the editor, dimmed. */
  toggleHidden(path: TreePath): boolean {
    if (this.isReadOnly || path.length === 0) return false;
    const node = this.getNodeAtPath(path);
    if (node?.type !== "component") return false;

    this.#mutate(() => {
      node.meta = node.meta ?? {};
      node.meta.hidden = !node.meta.hidden;
    });
    return true;
  }

  removeComponent(path: TreePath): boolean {
    if (this.isReadOnly || path.length === 0) return false;
    if (this.isSectionEdit && path.length === 1) return false;

    const parentPath = path.slice(0, -1);
    const childIndex = path[path.length - 1];
    const parent = this.getNodeAtPath(parentPath);

    if (!parent?.children?.[childIndex]) return false;

    this.#mutate(() => {
      parent.children!.splice(childIndex, 1);
    });

    // If the selected component was inside what we just removed, there is
    // nothing left to edit, so close the panel.
    if (this.#selectedId && !this.#findById(this.#selectedId)) {
      this.#resetSelection();
    }
    return true;
  }

  /** Moves a component to a new index among its siblings, as dragging it in the Page structure does. */
  reorderComponent(path: TreePath, to: number): boolean {
    if (this.isReadOnly || path.length === 0) return false;

    const parent = this.getNodeAtPath(path.slice(0, -1));
    const from = path[path.length - 1];
    if (!parent?.children?.[from]) return false;

    const target = Math.max(0, Math.min(parent.children.length - 1, to));
    if (target === from) return false;

    this.#mutate(() => {
      const children = parent.children!;
      const [moved] = children.splice(from, 1);
      children.splice(target, 0, moved);
    });
    return true;
  }

  moveComponent(path: TreePath, direction: "up" | "down"): boolean {
    if (this.isReadOnly || path.length === 0) return false;

    const parentPath = path.slice(0, -1);
    const index = path[path.length - 1];
    const parent = this.getNodeAtPath(parentPath);

    if (!parent?.children) return false;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= parent.children.length) return false;

    this.#mutate(() => {
      const children = parent.children!;
      [children[index], children[targetIndex]] = [children[targetIndex], children[index]];
    });
    return true;
  }

  // -------------------------
  // Selection
  // -------------------------

  selectComponent(path: number[]): void {
    const component = this.getNodeAtPath(path);
    if (component?.type !== "component") return;

    // Loaded content is repaired to have ids, so this is only a safety net.
    if (!component.id) component.id = crypto.randomUUID();

    this.#selectedId = component.id;
    this.#isPropertiesPanelOpen = true;
    this.#selectedSection = null;
    this.#openAncestors(path);
  }

  // -------------------------
  // Open and closed sections in the Page structure
  // -------------------------

  /** Whether a section's children show in the Page structure. Without a saved choice it follows the preference. */
  isSectionExpanded(id: string | undefined): boolean {
    if (id && Object.hasOwn(this.#expanded, id)) return this.#expanded[id];
    return !(this.#preferences?.startSectionsCollapsed ?? false);
  }

  setSectionExpanded(id: string | undefined, open: boolean): void {
    if (!id || (Object.hasOwn(this.#expanded, id) && this.#expanded[id] === open)) return;
    this.#expanded = { ...this.#expanded, [id]: open };
    this.#saveExpansion();
  }

  /** Opens every section (true) or closes every section (false) that is in the page now. */
  setAllSectionsExpanded(open: boolean): void {
    const next: Expansion = {};
    for (const id of this.#collectIds()) next[id] = open;
    this.#expanded = next;
    this.#saveExpansion();
  }

  /** Opens the sections around the one at `path`, so what was selected isn't hidden inside a closed one. */
  #openAncestors(path: TreePath): void {
    const next = { ...this.#expanded };
    let changed = false;
    for (let depth = 1; depth < path.length; depth++) {
      const id = this.getNodeAtPath(path.slice(0, depth))?.id;
      if (id && !this.isSectionExpanded(id)) {
        next[id] = true;
        changed = true;
      }
    }
    if (!changed) return;
    this.#expanded = next;
    this.#saveExpansion();
  }

  #saveExpansion(): void {
    saveExpansion(this.#currentBuildId, $state.snapshot(this.#expanded) as Expansion, this.#collectIds());
  }

  /**
   * Remembers where the person came from when they opened a build (the Builds list with its filters, the Library).
   * Only a path inside the app counts, and never the editor itself, so a bad value can't send anyone elsewhere.
   */
  setReturnTo(path: string | null): void {
    const inside = !!path && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/editor");
    this.#returnTo = inside ? path : null;
  }

  /** The remembered page, once. Null when there is none, and the caller goes to the Builds list. */
  takeReturnTo(): string | null {
    const path = this.#returnTo;
    this.#returnTo = null;
    return path;
  }

  get renameRequest(): number {
    return this.#renameRequest;
  }

  /** Selects the section and asks the properties panel to start renaming it, as the Page structure menu does. */
  requestRename(path: number[]): void {
    if (this.isReadOnly) return;
    this.selectComponent(path);
    this.#renameRequest += 1;
  }

  deselectComponent(): void {
    // move focus away before hiding the panel
    (document.activeElement as HTMLElement)?.blur();
    this.#resetSelection();
  }

  // -------------------------
  // Hover
  // -------------------------

  hoverComponent(path: number[] | null): void {
    this.#hoveredComponentPath = path;
  }

  // -------------------------
  // Property access
  //
  // One address format for everything: "props.headings.0.size",
  // "data.x", "meta.label", "page.padding.block", "heading.text".
  // -------------------------

  getValue(propertyPath: string): any {
    const address = this.#parseAddress(propertyPath);
    if (!address) return undefined;

    const source = this.#rootObject(address.root, false);
    if (!source) return undefined;

    return this.#getNestedValue(source, address.keyParts);
  }

  updateProperty(propertyPath: string, value: any): void {
    const address = this.#parseAddress(propertyPath);
    if (!address || address.keyParts.length === 0) return;

    const scope = address.root === "page" || address.root === "heading"
      ? address.root
      : this.#selectedId;

    this.#mutate(() => {
      const target = this.#rootObject(address.root, true);
      if (target) this.#setNestedValue(target, address.keyParts, value);
    }, `${scope}:${propertyPath}`);
  }

  /**
   * Moves a free-form component, from dragging it in the preview. x and y are percentages for one device.
   * Dragging is one undo step: moves of the same item and device share a coalesce key.
   * Nothing happens unless Free-form is switched on, so a stray message can't switch it on.
   */
  setFreeformPosition(
    path: number[],
    device: "mobile" | "tablet" | "desktop",
    x: number | null,
    y: number | null
  ): void {
    const node = this.getNodeAtPath(path);
    if (node?.type !== "component") return;
    // null leaves an axis alone: an item as wide as its container has no room to move sideways
    const moveX = x !== null && Number.isFinite(x);
    const moveY = y !== null && Number.isFinite(y);
    if (!moveX && !moveY) return;

    const enabled = node.props?.freeform?.enabled;
    if (enabled !== true && enabled !== "true") return;

    this.#mutate(() => {
      const freeform = node.props.freeform;
      const box = (freeform[device] = freeform[device] ?? {});
      if (moveX) box.x = Math.min(100, Math.max(0, x as number));
      if (moveY) box.y = Math.min(100, Math.max(0, y as number));
    }, `${node.id}:freeform:${device}`);
  }

  /** How many cards or buttons are on the page, and how many would change to `shape`. Reads the page, so it stays current. */
  shapeCounts(kind: ShapeKind, shape: string): ShapeCounts {
    return shapeCounts(this.#pageTree, kind, shape);
  }

  /**
   * Sets the shape of every card or every button on the page. Locked ones and ones that already have the shape
   * are left alone. It is one undo step. Returns how many changed.
   */
  applyShape(kind: ShapeKind, shape: string): number {
    if (this.isReadOnly) return 0;
    const nodes = nodesToChange(this.#pageTree, kind, shape);
    if (nodes.length === 0) return 0;
    this.#mutate(() => {
      for (const node of nodes) (node.props ??= {}).shape = shape;
    });
    return nodes.length;
  }

  /** Deletes a value so the property is unset again, e.g. a Tablet override going back to inheriting Mobile. Objects left empty by the delete are removed too. */
  removeProperty(propertyPath: string): void {
    const address = this.#parseAddress(propertyPath);
    if (!address || address.keyParts.length === 0) return;
    // Nothing stored, nothing to undo.
    if (this.getValue(propertyPath) === undefined) return;

    const scope = address.root === "page" || address.root === "heading"
      ? address.root
      : this.#selectedId;

    this.#mutate(() => {
      const target = this.#rootObject(address.root, false);
      if (!target) return;

      const chain: any[] = [target];
      for (let i = 0; i < address.keyParts.length - 1; i++) {
        const next = chain[i][address.keyParts[i]];
        if (next === null || typeof next !== "object") return;
        chain.push(next);
      }

      delete chain[chain.length - 1][address.keyParts[address.keyParts.length - 1]];

      // An emptied object is removed too: a card with an empty spanColumn renders differently
      // from one with none. The root object itself stays.
      for (let i = chain.length - 1; i > 0; i--) {
        if (Array.isArray(chain[i]) || Object.keys(chain[i]).length > 0) break;
        delete chain[i - 1][address.keyParts[i - 1]];
      }
    }, `${scope}:${propertyPath}`);
  }

  /** Unset values come back as `undefined` so each control can apply its own default. */
  getPropertyValue(propertyPath: string): any {
    return this.getValue(propertyPath);
  }

  getPageSettingValue(property: string): any {
    return this.getValue(`page.${property}`);
  }

  getPageHeadingValue(property: string): any {
    return this.getValue(`heading.${property}`);
  }

  /** Dotted keys are paths: `{ "padding.block": "8px" }` writes settings.padding.block. */
  updatePageSetting(settings: Partial<PageSettings> | Record<string, unknown>): void {
    this.#mutate(() => {
      this.#pageTree.settings = this.#pageTree.settings ?? {};
      for (const [key, value] of Object.entries(settings)) {
        this.#setNestedValue(this.#pageTree.settings, key.split("."), value);
      }
    });
  }

  updatePageHeading(heading: Partial<PageHeading> | Record<string, unknown>): void {
    this.#mutate(() => {
      this.#pageTree.heading = this.#pageTree.heading ?? {};
      for (const [key, value] of Object.entries(heading)) {
        this.#setNestedValue(this.#pageTree.heading, key.split("."), value);
      }
    });
  }

  // -------------------------
  // Tree traversal
  // -------------------------

  getNodeAtPath(path: TreePath): PageTreeNode | null {
    let current: PageTreeNode = this.#pageTree;

    for (const index of path) {
      if (!current.children?.[index]) return null;
      current = current.children[index];
    }

    return current;
  }

  // -------------------------
  // ArrayField helpers
  // -------------------------

  getArrayValue(propertyPath: string): any[] {
    const value = this.getValue(propertyPath);
    return Array.isArray(value) ? value : [];
  }

  addArrayItem(propertyPath: string, defaultItem: any): void {
    const address = this.#parseAddress(propertyPath);
    if (!address || address.keyParts.length === 0) return;

    this.#mutate(() => {
      const source = this.#rootObject(address.root, true);
      if (!source) return;

      let arr = this.#getNestedValue(source, address.keyParts);

      if (!Array.isArray(arr)) {
        this.#setNestedValue(source, address.keyParts, []);
        // Re-read rather than reusing the literal we just wrote. Assigning into a
        // $state proxy stores a *proxied copy*, so the local array is a detached
        // orphan — pushing to it updates nothing and the first click silently
        // does nothing. (Second click finds the array and works, which is what
        // made this look like "two clicks to add one item".)
        arr = this.#getNestedValue(source, address.keyParts);
      }

      // Snapshot the default item to break references and push to the reactive array
      arr.push(structuredClone($state.snapshot(defaultItem)));
    });
  }

  removeArrayItem(propertyPath: string, index: number): void {
    const arr = this.getValue(propertyPath);
    if (!Array.isArray(arr) || index < 0 || index >= arr.length) return;

    this.#mutate(() => {
      arr.splice(index, 1);
    });
  }

  moveArrayItem(propertyPath: string, index: number, direction: "up" | "down"): void {
    const arr = this.getValue(propertyPath);
    if (!Array.isArray(arr)) return;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (index < 0 || index >= arr.length) return;
    if (targetIndex < 0 || targetIndex >= arr.length) return;

    this.#mutate(() => {
      const temp = arr[index];
      arr[index] = arr[targetIndex];
      arr[targetIndex] = temp;
    });
  }

  // -------------------------
  // Private helpers
  // -------------------------

  /**
   * Every document change goes through here. It snapshots the tree for undo
   * first. Calls with the same `coalesceKey` made within COALESCE_WINDOW_MS of
   * each other share a single undo step.
   */
  #mutate(fn: () => void, coalesceKey?: string): void {
    // The one place every edit passes through, so a view-only document can't change from anywhere.
    if (this.isReadOnly) return;

    const now = Date.now();
    const coalesce =
      coalesceKey !== undefined &&
      coalesceKey === this.#lastCoalesceKey &&
      now - this.#lastMutationAt < COALESCE_WINDOW_MS;

    if (!coalesce) {
      const snapshot = $state.snapshot(this.#pageTree) as RootNode;
      this.#past = [...this.#past, snapshot].slice(-HISTORY_LIMIT);
    }

    if (this.#future.length > 0) this.#future = [];
    this.#lastCoalesceKey = coalesceKey ?? null;
    this.#lastMutationAt = now;

    fn();
  }

  #resetHistory(): void {
    this.#past = [];
    this.#future = [];
    this.#lastCoalesceKey = null;
    this.#lastMutationAt = 0;
  }

  #afterHistoryJump(): void {
    this.#lastCoalesceKey = null;
    this.#hoveredComponentPath = null;
    // The selected component may not exist in the state we jumped to.
    if (this.#selectedId && !this.#findById(this.#selectedId)) {
      this.#resetSelection();
    }
  }

  #clone<T>(value: T): T {
    return structuredClone($state.snapshot(value)) as T;
  }

  #normalizeComponent(component: PartialComponentNode): ComponentNode {
    // Clone everything the registry hands us. Its objects are module-level,
    // so sharing them would let an edit to one new component leak into the next.
    const node: ComponentNode = {
      ...component,
      id: component.id ?? crypto.randomUUID(),
      props: this.#clone(component.props ?? {}),
      data: this.#clone(component.data ?? {}),
      meta: {
        locked: false,
        hidden: false,
        label: component.name,
        ...this.#clone(component.meta ?? {}),
      },
      children: component.children?.map((child) => this.#normalizeComponent(child)),
    };

    // Component-specific setup lives on the component's definition.
    getComponentDefinition(component.name)?.onCreate?.(node);

    return node;
  }

  #findById(id: string): Selection | null {
    const walk = (nodes: PageTreeNode[] | undefined, prefix: number[]): Selection | null => {
      if (!nodes) return null;

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const path = [...prefix, i];
        if (node.type === "component" && node.id === id) return { node, path };

        const found = walk(node.children, path);
        if (found) return found;
      }
      return null;
    };

    return walk(this.#pageTree.children, []);
  }

  #collectIds(): Set<string> {
    const ids = new Set<string>();
    const walk = (nodes: PageTreeNode[] | undefined) => {
      for (const node of nodes ?? []) {
        if (node.id) ids.add(node.id);
        walk(node.children);
      }
    };
    walk(this.#pageTree.children);
    return ids;
  }

  /** Give `node` and its descendants new ids wherever one is already taken. */
  #dedupeIds(node: ComponentNode, taken: Set<string>): void {
    if (!node.id || taken.has(node.id)) node.id = crypto.randomUUID();
    taken.add(node.id);
    for (const child of node.children ?? []) {
      if (child.type === "component") this.#dedupeIds(child, taken);
    }
  }

  #regenerateIds(node: ComponentNode): void {
    node.id = crypto.randomUUID();
    // Older content stored a second id here. Nothing reads it any more.
    delete (node.meta as Record<string, unknown> | undefined)?.id;
    for (const child of node.children ?? []) {
      if (child.type === "component") this.#regenerateIds(child);
    }
  }

  /**
   * Make freshly loaded content safe for id-based selection: every component
   * has an id, and no two share one (duplicating used to copy child ids), and
   * page settings written under dotted keys are moved to where they are read.
   */
  #repairTree(root: RootNode): void {
    const seen = new Set<string>();
    const walk = (nodes: PageTreeNode[] | undefined) => {
      for (const node of nodes ?? []) {
        if (node.type === "component") {
          if (!node.id || seen.has(node.id)) node.id = crypto.randomUUID();
          seen.add(node.id);
          migrateLegacyHeading(node);
        }
        walk(node.children);
      }
    };
    walk(root.children);

    if (root.settings) root.settings = this.#expandDottedKeys(root.settings);
    if (root.heading) root.heading = this.#expandDottedKeys(root.heading);
  }

  #expandDottedKeys<T extends Record<string, any>>(source: T): T {
    const result: Record<string, any> = {};
    for (const [key, value] of Object.entries(source)) {
      if (key.includes(".")) continue;
      result[key] = value;
    }
    // Dotted keys are applied last so an explicit value written by the old
    // code wins over a stale nested one.
    for (const [key, value] of Object.entries(source)) {
      if (key.includes(".")) this.#setNestedValue(result, key.split("."), value);
    }
    return result as T;
  }

  #resetSelection(): void {
    this.#selectedId = null;
    this.#isPropertiesPanelOpen = false;
  }

  #parseAddress(propertyPath: string): Address | null {
    const [root, ...keyParts] = propertyPath.split(".");

    if (root === "props" || root === "data" || root === "meta") {
      if (!this.#selected) return null;
    } else if (root !== "page" && root !== "heading") {
      return null;
    }

    return { root: root as AddressRoot, keyParts };
  }

  /**
   * The object an address starts from. With `create`, a missing settings or
   * heading object is created. Only call that inside #mutate, so the undo
   * snapshot is taken before the object appears.
   */
  #rootObject(root: AddressRoot, create: boolean): Record<string, any> | null {
    switch (root) {
      case "page":
        if (create) this.#pageTree.settings = this.#pageTree.settings ?? {};
        return this.#pageTree.settings ?? null;
      case "heading":
        if (create) this.#pageTree.heading = this.#pageTree.heading ?? {};
        return this.#pageTree.heading ?? null;
      default: {
        const node = this.#selected?.node;
        if (!node) return null;
        if (create) {
          if (root === "props") node.props = node.props ?? {};
          if (root === "data") node.data = node.data ?? {};
          if (root === "meta") node.meta = node.meta ?? ({} as typeof node.meta);
        }
        return (node[root] as Record<string, any> | undefined) ?? null;
      }
    }
  }

  #setNestedValue(target: Record<string, any>, keyParts: string[], value: any): void {
    let current = target;

    for (let i = 0; i < keyParts.length - 1; i++) {
      const key = keyParts[i];
      const nextKey = keyParts[i + 1];
      const nextIsIndex = /^\d+$/.test(nextKey);

      const existing = current[key];
      const existingIsContainer = existing !== null && typeof existing === "object";

      if (!existingIsContainer) {
        // Create the container the NEXT key implies. Writing "headings.0.text"
        // with a plain {} here builds { headings: { "0": { text } } } — an
        // object keyed by "0", not an array — and every Array.isArray check
        // downstream (getArrayValue included) then fails silently.
        current[key] = nextIsIndex ? [] : {};
      }

      current = current[key];
    }

    current[keyParts[keyParts.length - 1]] = value;
  }

  #getNestedValue(source: Record<string, any>, keyParts: string[]): any {
    let current = source;

    for (const key of keyParts) {
      if (current && typeof current === "object" && key in current) {
        current = current[key];
      } else {
        return undefined;
      }
    }

    return current;
  }
}

export function setAppState(): AppState {
  return setContext(APP_KEY, new AppState());
}

export function getAppState(): AppState {
  return getContext<AppState>(APP_KEY);
}
