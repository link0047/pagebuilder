const TEST_KEY = "__storage_availability_test__";

/**
 * The Web Storage areas supported by these utilities.
 */
export type StorageType = "localStorage" | "sessionStorage";
/**
 * Result of probing a storage area.
 */
export type StorageStatus = "available" | "quota_exceeded" | "security_error" | "unavailable";

/**
 * Guards against callers that bypass the type system.
 *
 * @param type - Value to check.
 * @throws {TypeError} If the value is not a supported storage type.
 */
export function assertStorageType(type: unknown): asserts type is StorageType {
  if (type !== "localStorage" && type !== "sessionStorage") {
    throw new TypeError(`Invalid storage type "${String(type)}".`);
  }
}

/**
 * Probes storage with a real write. Not cached, so the result is current.
 *
 * @param type - Storage area to probe.
 * @returns The current status. "unavailable" outside a browser.
 * @throws {TypeError} If the type is invalid.
 */
export function getStorageStatus(type: StorageType): StorageStatus {
  assertStorageType(type);
  if (typeof window === "undefined") return "unavailable";

  let storage: Storage | undefined;

  try {
    storage = window[type];
    storage.setItem(TEST_KEY, "1");
    storage.removeItem(TEST_KEY);
    return "available";
  } catch (error) {
    // Duck-typed to avoid cross-realm instanceof issues.
    const name = (error as { name?: unknown } | null)?.name;

    if (name === "SecurityError") return "security_error";

    if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED") {
      // Empty storage that rejects a tiny write has no usable quota.
      return storage && storage.length > 0 ? "quota_exceeded" : "unavailable";
    }

    return "unavailable";
  }
}

/**
 * Checks whether storage can be used, even if it is currently full.
 *
 * @param type - Storage area to check.
 * @returns True if the status is "available" or "quota_exceeded".
 * @throws {TypeError} If the type is invalid.
 */
export function isStorageSupported(type: StorageType): boolean {
  const status = getStorageStatus(type);
  return status === "available" || status === "quota_exceeded";
}

/**
 * Checks whether a tiny write succeeds now. A larger write can still fail.
 *
 * @param type - Storage area to check.
 * @returns True if the write succeeded.
 * @throws {TypeError} If the type is invalid.
 */
export function canWriteToStorage(type: StorageType): boolean {
  return getStorageStatus(type) === "available";
}
