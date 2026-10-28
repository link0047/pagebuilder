// wcag-ui-anchor-position.ts — pure geometry for anchored floating elements.
// No DOM access; callers pass in rects and read back coordinates.

export type Side = "top" | "bottom" | "left" | "right";
export type Alignment = "start" | "end";
export type Placement = Side | `${Side}-${Alignment}`;

export type Size = { width: number; height: number };
export type Rect = { top: number; left: number; right: number; bottom: number; width: number; height: number };
export type Point = { x: number; y: number };

const SIDES: readonly string[] = ["top", "bottom", "left", "right"];
const ALIGNMENTS: readonly string[] = ["start", "end"];

// Returns a canonical placement ("bottom", "top-start", ...), or "bottom-start"
// for anything that isn't one. Case and surrounding spaces are ignored.
export function parsePlacement(value: unknown): Placement {
  if (typeof value !== "string") return "bottom-start";

  const parts = value.trim().toLowerCase().split("-");
  const [side, alignment] = parts;
  const valid =
    parts.length <= 2 &&
    SIDES.includes(side) &&
    (parts.length === 1 || ALIGNMENTS.includes(alignment));

  if (!valid) return "bottom-start";
  return (alignment ? `${side}-${alignment}` : side) as Placement;
}

// Of the two sides on an axis, the one to use. The preferred side wins if it
// fits. Otherwise the other side wins if it fits, or, when neither does, if it
// has more room.
function chooseSide(
  preferred: Side,
  beforeSide: Side,
  afterSide: Side,
  slackBefore: number,
  slackAfter: number,
): Side {
  const preferBefore = preferred === beforeSide;
  const slackPreferred = preferBefore ? slackBefore : slackAfter;
  const slackOther = preferBefore ? slackAfter : slackBefore;

  if (slackPreferred >= 0) return preferred;
  return slackOther > slackPreferred ? (preferBefore ? afterSide : beforeSide) : preferred;
}

// Choose the actual side/alignment given available space — the flip logic.
export function chooseFit(preferred: Placement, anchor: Rect, floating: Size, viewport: Size, gap: number): Placement {
  const [preferredSide, preferredAlignment] = preferred.split("-") as [Side, Alignment | undefined];
  const vertical = preferredSide === "top" || preferredSide === "bottom";

  // Along the axis the floating box sits on: the room before and after the anchor.
  const floatingMain = vertical ? floating.height : floating.width;
  const slackBefore = (vertical ? anchor.top : anchor.left) - gap - floatingMain;
  const slackAfter = (vertical ? viewport.height - anchor.bottom : viewport.width - anchor.right) - gap - floatingMain;
  const side = vertical
    ? chooseSide(preferredSide, "top", "bottom", slackBefore, slackAfter)
    : chooseSide(preferredSide, "left", "right", slackBefore, slackAfter);

  // Across it: the alignments in the order to try them. Each is tried against
  // the viewport, so a flip never swaps one overflow for another.
  const crossStart = vertical ? anchor.left : anchor.top;
  const crossSize = vertical ? anchor.width : anchor.height;
  const floatingCross = vertical ? floating.width : floating.height;
  const limit = vertical ? viewport.width : viewport.height;

  const position = {
    start: crossStart,
    end: crossStart + crossSize - floatingCross,
    center: crossStart + (crossSize - floatingCross) / 2,
  };
  type CrossAlignment = keyof typeof position;
  const fits = (alignment: CrossAlignment) => position[alignment] >= 0 && position[alignment] + floatingCross <= limit;

  let order: CrossAlignment[];
  if (preferredAlignment === "start") order = ["start", "end", "center"];
  else if (preferredAlignment === "end") order = ["end", "start", "center"];
  else order = position.center < 0 ? ["center", "start", "end"] : ["center", "end", "start"];

  // If nothing fits, keep the preferred alignment; clampToViewport does the rest.
  const alignment = order.find(fits) ?? order[0];

  return (alignment === "center" ? side : `${side}-${alignment}`) as Placement;
}

// Given a resolved placement, return the top-left the floating box should sit at.
export function offsetFor(placement: Placement, anchor: Rect, floating: Size, gap: number): Point {
  const [side, alignment] = placement.split("-") as [Side, Alignment | undefined];
  let x = 0;
  let y = 0;

  if (side === "top" || side === "bottom") {
    y = side === "top" ? anchor.top - gap - floating.height : anchor.bottom + gap;
    if (alignment === "start") x = anchor.left;
    else if (alignment === "end") x = anchor.right - floating.width;
    else x = anchor.left + (anchor.width - floating.width) / 2;
  } else {
    x = side === "left" ? anchor.left - gap - floating.width : anchor.right + gap;
    if (alignment === "start") y = anchor.top;
    else if (alignment === "end") y = anchor.bottom - floating.height;
    else y = anchor.top + (anchor.height - floating.height) / 2;
  }

  return { x, y };
}

// Slide the box back inside the viewport, keeping `padding` from each edge.
// This is the last resort when no side or alignment fits: the box may then
// overlap the anchor, but it stays on screen. A box larger than the viewport
// is pinned to the top-left padding.
export function clampToViewport(position: Point, floating: Size, viewport: Size, padding = 8): Point {
  const clamp = (value: number, size: number, limit: number) => Math.max(padding, Math.min(value, limit - size - padding));

  return {
    x: clamp(position.x, floating.width, viewport.width),
    y: clamp(position.y, floating.height, viewport.height),
  };
}

// Is the anchor still visible enough to keep the popover attached?
// Mirrors position-visibility: anchors-visible — hide once the anchor is
// fully outside the viewport, or fully outside any of the scroll containers
// that clip it. Pass each clipping ancestor's rect in `clips`.
export function anchorVisible(anchor: Rect, viewport: Size, clips: Rect[] = []): boolean {
  const overlaps = (area: Pick<Rect, "top" | "left" | "bottom" | "right">) =>
    anchor.bottom > area.top &&
    anchor.top < area.bottom &&
    anchor.right > area.left &&
    anchor.left < area.right;

  return overlaps({ top: 0, left: 0, bottom: viewport.height, right: viewport.width }) && clips.every(overlaps);
}
