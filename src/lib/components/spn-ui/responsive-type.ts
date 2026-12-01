// Shared by ResponsiveText and ResponsiveHeading: one value or a value per device, resolved to CSS.

export type Device = "mobile" | "tablet" | "desktop";
export type PerDevice<T> = Partial<Record<Device, T>>;

/** One value (applies to every device) or a per-device map. Tablet inherits mobile, desktop inherits tablet. */
export type Responsive<T> = T | PerDevice<T>;

export const DEVICES = ["mobile", "tablet", "desktop"] as const;
export const SUFFIX = { mobile: "m", tablet: "t", desktop: "d" } as const;

const isPerDevice = (value: unknown): value is PerDevice<unknown> =>
  typeof value === "object" && value !== null && DEVICES.some((d) => d in value);

/** A plain value is the mobile value, which then cascades up. Existing builds store one plain value. */
export function perDevice<T>(value: Responsive<T> | null | undefined): PerDevice<T> {
  if (value == null) return {};
  return isPerDevice(value) ? (value as PerDevice<T>) : { mobile: value as T };
}

/** Fills every device: a device with no value takes the one before it, and mobile takes `base`. */
export function cascade<T>(value: PerDevice<T>, base: T): Record<Device, T> {
  const mobile = value.mobile ?? base;
  const tablet = value.tablet ?? mobile;
  const desktop = value.desktop ?? tablet;
  return { mobile, tablet, desktop };
}

/** "" and null count as unset, so a cleared field inherits instead of blanking the text. */
export const clean = (value: unknown): string | undefined => {
  if (value == null || typeof value === "object") return undefined;
  const text = String(value).trim();
  return text === "" ? undefined : text;
};

export function cleanDevices(value: Responsive<unknown> | null | undefined): PerDevice<string> {
  const by = perDevice(value);
  return { mobile: clean(by.mobile), tablet: clean(by.tablet), desktop: clean(by.desktop) };
}

/** Bare numbers are px; named sizes come from the component's own scale; anything with a unit passes through. */
export function toSize(value: string, named: Record<string, string>): string {
  if (Object.hasOwn(named, value)) return named[value];
  return /^-?\d+(\.\d+)?$/.test(value) ? `${value}px` : value;
}

const WEIGHTS: Record<string, string> = {
  normal: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
  extrabold: "800",
};

export const toWeight = (value: string): string => WEIGHTS[value] ?? value;

export const isOn = (value: unknown): boolean => value === true || value === "true";
