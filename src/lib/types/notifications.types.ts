export type NotificationKind = "review" | "comment" | "edit-request" | "approval" | "changed";

export type NotificationAction = {
  id: string;
  label: string;
  /** The filled button. Leave it off for the quiet one ("Not now"). */
  primary?: boolean;
};

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  /** Who did it. For "changed" this is the thing that changed ("Gift guide"). */
  actor: string;
  /** The rest of the sentence: "asked you to review". */
  text: string;
  /** The build it happened in. */
  target?: string;
  /** ISO 8601 */
  createdAt: string;
  read: boolean;
  actions?: NotificationAction[];
};
