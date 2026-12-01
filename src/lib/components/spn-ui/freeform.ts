// Free-form placement shared by the text, heading, offer callout and CTA group. CtaLink has its own copy of
// the same rules. The element leaves the normal flow and sits at x / y, as a percentage across and down its
// container, with a per-device value that inherits like everything else. freeform.css does the placing.

import "./freeform.css";

export type Device = "mobile" | "tablet" | "desktop";

export type FreeformBox = {
  x?: number | string;
  y?: number | string;
};

/** Off unless enabled is true. Each device inherits the one before it, one field at a time. */
export type Freeform = { enabled?: boolean | string } & Partial<Record<Device, FreeformBox>>;

export const FREEFORM_CLASS = "spn-ui-freeform";

// Centered until the author moves it, so switching Free-form on shows an obvious change
const DEFAULT_PERCENT = 50;
const DEVICES: readonly Device[] = ["mobile", "tablet", "desktop"];
const SUFFIX: Record<Device, string> = { mobile: "m", tablet: "t", desktop: "d" };

// CMS data isn't type-checked, so a stored string or an out-of-range number is cleaned up here.
function toPercent(value: unknown): number | undefined {
  if (value === "" || value == null) return undefined;
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : undefined;
}

const isOn = (value: unknown) => value === true || value === "true";

/** The CSS variables for a freeform, or an empty list when it is not switched on. */
export function freeformVars(freeform: Freeform | null | undefined): string[] {
  if (!freeform || !isOn(freeform.enabled)) return [];

  const field = (key: keyof FreeformBox) => {
    const mobile = toPercent(freeform.mobile?.[key]) ?? DEFAULT_PERCENT;
    const tablet = toPercent(freeform.tablet?.[key]) ?? mobile;
    const desktop = toPercent(freeform.desktop?.[key]) ?? tablet;
    return { mobile, tablet, desktop };
  };
  const x = field("x");
  const y = field("y");

  return DEVICES.flatMap((device) => [
    `--spn-ui-freeform-x-${SUFFIX[device]}: ${x[device]}%`,
    `--spn-ui-freeform-y-${SUFFIX[device]}: ${y[device]}%`,
  ]);
}

export const isFreeform = (freeform: Freeform | null | undefined): boolean => isOn(freeform?.enabled);
