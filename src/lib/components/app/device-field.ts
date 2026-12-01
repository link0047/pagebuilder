// Shared by the per-device controls (DeviceSegmentedField, DevicePositionField).
// Mobile is the base, Tablet inherits Mobile and Desktop inherits Tablet, the same chain spn-ui uses.

export const DEVICES = [
  { id: "mobile", label: "Mobile" },
  { id: "tablet", label: "Tablet" },
  { id: "desktop", label: "Desktop" },
] as const;

export type Device = (typeof DEVICES)[number]["id"];
export type Source = Device | "default";

export function labelOf(device: Device): string {
  return DEVICES.find((item) => item.id === device)?.label ?? device;
}

/** The device a Tablet or Desktop value is measured against. */
export function parentOf(device: Device): Device {
  return device === "desktop" ? "tablet" : "mobile";
}

/**
 * What a device shows: its own value, else the nearest one below it, else the fallback.
 * `source` says where it came from, so the field can say "Same as Mobile".
 */
export function resolveChain<T>(
  device: Device,
  own: (device: Device) => T | undefined,
  fallback: T
): { value: T; source: Source } {
  for (let i = DEVICES.findIndex((item) => item.id === device); i >= 0; i--) {
    const value = own(DEVICES[i].id);
    if (value !== undefined) return { value, source: DEVICES[i].id };
  }
  return { value: fallback, source: "default" };
}
