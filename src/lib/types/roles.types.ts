// What each role can do. The server checks these before it changes anything (lib/server/session.ts), and the page
// uses the same table to hide what a person can't use, so the two never disagree.

export const ROLES = ["viewer", "editor", "reviewer", "lead", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const CAPABILITIES = ["view", "comment", "edit", "sendForReview", "approve", "manageTemplates", "manageUsers"] as const;
export type Capability = (typeof CAPABILITIES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  viewer: "Viewer",
  editor: "Editor",
  reviewer: "Reviewer",
  lead: "Lead",
  admin: "Admin",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  viewer: "Can look at builds and leave comments. For stakeholders who don't build.",
  editor: "Builds pages and sends them for review. Can't approve.",
  reviewer: "Reviews builds, comments and approves. Can't edit.",
  lead: "Builds pages, approves them, and manages page templates.",
  admin: "Everything a Lead can do, plus changing any template, and managing users and roles.",
};

// "edit" is create, edit and duplicate. "manageTemplates" is saving a build as a template and changing or deleting
// templates: a template starts every new build of its brand, so it is for the people who approve pages.
export const ROLE_CAPABILITIES: Record<Role, readonly Capability[]> = {
  viewer: ["view", "comment"],
  editor: ["view", "comment", "edit", "sendForReview"],
  reviewer: ["view", "comment", "approve"],
  lead: ["view", "comment", "edit", "sendForReview", "approve", "manageTemplates"],
  admin: ["view", "comment", "edit", "sendForReview", "approve", "manageTemplates", "manageUsers"],
};

/** Anything that isn't a known role is a Viewer, so a missing or misspelled role never grants access. */
export function parseRole(value: unknown): Role {
  return (ROLES as readonly unknown[]).includes(value) ? (value as Role) : "viewer";
}

export function roleCan(role: Role, capability: Capability): boolean {
  return ROLE_CAPABILITIES[role].includes(capability);
}

export const USER_STATUSES = ["active", "pending", "denied"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** The teams in the Users screen. Add one here and it shows up in every team menu and is accepted by the server. */
export const TEAMS = ["Category", "Content", "Creative", "IT", "Marketing", "SEO", "UX"] as const;

/** One row of the Users screen. */
export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  status: UserStatus;
  team: string | null;
  brands: string[];
  /** ISO time of the most recent sign-in activity, or null if there is none. */
  lastActive: string | null;
  /** What the person asked for when they requested access. */
  requestedTeam: string | null;
  requestedBrands: string[];
};

/** Someone waiting for access, as the live list of requests sends it. */
export type AccessRequest = {
  id: string;
  name: string;
  email: string;
  /** ISO time the account was created, which is when the request was made. */
  createdAt: string;
  requestedTeam: string | null;
  requestedBrands: string[];
};
