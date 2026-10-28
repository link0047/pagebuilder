/**
 * Props like `size` and `weight` accept either a named value ("sm", "bold")
 * that maps to a CSS class, or a raw CSS value ("1.3rem", "650") that is
 * applied through a custom property instead.
 */

/** True when `value` is one of the known names, i.e. it maps to a CSS class. */
export function isNamedValue(value: string | undefined, names: readonly string[]): boolean {
  return !!value && names.includes(value);
}

/** Returns `value` when it is NOT a known name (a raw CSS value), otherwise undefined. */
export function rawValue(value: string | undefined, names: readonly string[]): string | undefined {
  return value && !names.includes(value) ? value : undefined;
}

/** A number means pixels; a string is passed through as any valid CSS length ("1.5rem", "clamp(...)"). */
export function toCssLength(value: string | number | null | undefined): string | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  return typeof value === "number" ? `${value}px` : value;
}
