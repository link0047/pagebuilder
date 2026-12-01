import type { ChoiceColor } from "#lib/components/wcag-ui/choice.types.ts";
import type { BrandId, Build, BuildStatus } from "./build.types";

export type Tone = "neutral" | "success" | "warning" | "danger";

export type Tag = { label: string; tone: Tone };

export const BRANDS: Record<BrandId, { label: string; color: string }> = {
  spencers: { label: "Spencer's", color: "#1f7a6d" },
  spirit: { label: "Spirit", color: "#c2491d" },
};

export const STATUS_COLORS: Record<BuildStatus, ChoiceColor> = {
  Draft: "secondary",
  "In Review": "warning",
  Approved: "info",
  Ready: "primary",
  Live: "success",
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function plural(count: number, unit: string) {
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** "Oct 3", or "Oct 3, 2025" when it isn't this year. */
export function formatDate(iso: string, now: Date = new Date()) {
  const date = new Date(iso);
  const options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  if (date.getFullYear() !== now.getFullYear()) options.year = "numeric";
  return new Intl.DateTimeFormat("en-US", options).format(date);
}

/** "2 min ago", "7 hours ago", "Yesterday", then a date. */
export function formatRelative(iso: string, now: Date = new Date()) {
  const date = new Date(iso);
  const elapsed = now.getTime() - date.getTime();

  if (elapsed < MINUTE) return "just now";
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)} min ago`;
  if (elapsed < DAY && startOfDay(date).getTime() === startOfDay(now).getTime()) {
    return `${plural(Math.floor(elapsed / HOUR), "hour")} ago`;
  }
  const days = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / DAY);
  if (days === 1) return "Yesterday";
  return formatDate(iso, now);
}

export function isLockedByOther(build: Build, currentUser: string) {
  return !!build.lockedBy && build.lockedBy !== currentUser;
}

export type SyncState = {
  copied: boolean;
  /** "3 hours ago", "Yesterday", "Oct 3" or "Never copied". */
  label: string;
  tag: Tag | null;
};

export function getSyncState(build: Build, now: Date = new Date()): SyncState {
  if (!build.lastCopiedToCmsAt) return { copied: false, label: "Never copied", tag: null };

  const tag: Tag =
    build.changesSinceCopy > 0
      ? { label: `${plural(build.changesSinceCopy, "change")} since`, tone: "warning" }
      : { label: "Up to date", tone: "success" };

  return { copied: true, label: formatRelative(build.lastCopiedToCmsAt, now), tag };
}

export type GoLiveState = {
  /** "Tomorrow", "Nov 1", "Went live Oct 6" or "Not set". */
  label: string;
  /** The plain date, for sentences like "Goes live Nov 1". */
  date: string | null;
  tag: Tag | null;
  muted: boolean;
};

export function getGoLiveState(build: Build, now: Date = new Date()): GoLiveState {
  if (!build.goesLiveAt) return { label: "Not set", date: null, tag: null, muted: true };

  const date = formatDate(build.goesLiveAt, now);

  if (build.status === "Live") {
    return { label: `Went live ${date}`, date, tag: null, muted: false };
  }

  const days = Math.round(
    (startOfDay(new Date(build.goesLiveAt)).getTime() - startOfDay(now).getTime()) / DAY,
  );

  if (days < 0) {
    return { label: date, date, tag: { label: `${plural(-days, "day")} overdue`, tone: "danger" }, muted: false };
  }
  if (days <= 1) {
    return {
      label: days === 0 ? "Today" : "Tomorrow",
      date,
      tag: { label: "Soon", tone: "warning" },
      muted: false,
    };
  }
  return { label: date, date, tag: { label: `in ${plural(days, "day")}`, tone: "neutral" }, muted: false };
}
