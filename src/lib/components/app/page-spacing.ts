// Presets and length helpers for the Page panel. Spacing is the gap between sections; edges is the padding around the page.
export type TilePreset = { label: string; value: string; hint?: string };

export const SPACING_PRESETS: TilePreset[] = [
  { label: "Tight", value: ".5rem", hint: "8px" },
  { label: "Standard", value: "1rem", hint: "16px" },
  { label: "Roomy", value: "2rem", hint: "32px" },
];

export const EDGE_PRESETS: TilePreset[] = [
  { label: "None", value: "0", hint: "0" },
  { label: "Standard", value: "1rem", hint: "16px" },
  { label: "Wide", value: "1.5rem", hint: "24px" },
];

export const DEFAULT_SPACING = "1rem";
export const DEFAULT_EDGE = "1rem";
export const SIZE_CHIPS: TilePreset[] = [20, 24, 28, 32, 40].map((px) => ({ label: String(px), value: `${px}px` }));

const ROOT_PX = 16;

/** A CSS length in px, so "1rem" and "16px" compare equal. Anything it cannot read is null. */
export function toPx(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const match = String(value).trim().toLowerCase().match(/^(-?\d*\.?\d+)\s*(px|rem|em)?$/);
  if (!match) return null;
  const n = parseFloat(match[1]);
  return match[2] === "rem" || match[2] === "em" ? n * ROOT_PX : n;
}

/** The preset that every one of `values` is the same length as, or undefined when any differ or match none. */
export function matchPreset<T extends { value: string }>(presets: T[], ...values: unknown[]): T | undefined {
  const px = values.map(toPx);
  if (px.some((n) => n === null || n !== px[0])) return undefined;
  return presets.find((preset) => toPx(preset.value) === px[0]);
}

const orDefault = (value: unknown, fallback: string) => (value === undefined || value === null || value === "" ? fallback : String(value));

/** The page's own values, with what an unset one means. */
export function pageLengths(get: (path: string) => any) {
  return {
    spacing: orDefault(get("spacing"), DEFAULT_SPACING),
    block: orDefault(get("padding.block"), DEFAULT_EDGE),
    inline: orDefault(get("padding.inline"), DEFAULT_EDGE),
  };
}

/** True when the page holds exact values that match no preset pair, so no tile is selected. */
export function pageHasExactValues(get: (path: string) => any): boolean {
  const { spacing, block, inline } = pageLengths(get);
  return !matchPreset(SPACING_PRESETS, spacing) || !matchPreset(EDGE_PRESETS, block, inline);
}

export function pageSummary(get: (path: string) => any): string {
  const { spacing, block, inline } = pageLengths(get);
  return `Spacing ${spacing}, padding ${block === inline ? block : `${block} / ${inline}`}`;
}
