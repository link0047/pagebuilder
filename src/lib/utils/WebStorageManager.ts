import { assertStorageType, isStorageSupported, type StorageType } from "./storage-utils.js";

/**
 * The kind of operation that failed.
 */
export type StorageOperation = "get" | "set" | "remove" | "clear";
/**
 * Receives storage and serialization failures.
 */
export type ErrorHandler = (error: unknown, context: { operation: StorageOperation; key?: string }) => void;

/**
 * Optional settings for WebStorageManager.
 */
export interface Options {
  /**
   * Storage area to use. Defaults to "localStorage".
   */
  type?: StorageType;
  /**
   * Called on failure. Does nothing by default.
   */
  onError?: ErrorHandler;
}

type Backend = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

/** In-memory stand-in for Web Storage. Data is lost when the page unloads. */
class MemoryStorage implements Backend {
  readonly #data = new Map<string, string>();

  get length(): number {
    return this.#data.size;
  }

  key(index: number): string | null {
    return Array.from(this.#data.keys())[index] ?? null;
  }

  getItem(key: string): string | null {
    return this.#data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.#data.set(key, value);
  }

  removeItem(key: string): void {
    this.#data.delete(key);
  }
}

/** One backend per storage type, so all managers on a page see the same data. */
const backends = new Map<StorageType, Backend>();

/**
 * Chooses the backend on first use and keeps it for the life of the page.
 * Full storage stays native, so saved data remains readable.
 * Browser only: callers must return early on the server.
 */
function getBackend(type: StorageType): Backend {
  let backend = backends.get(type);

  if (!backend) {
    backend = isStorageSupported(type) ? window[type] : new MemoryStorage();
    backends.set(type, backend);
  }

  return backend;
}

/**
 * Namespaced access to Web Storage with JSON helpers.
 * Falls back to memory if the browser's storage is unusable.
 *
 * @example
 * const store = new WebStorageManager("myapp");
 * store.setJSON("user", { id: 1 });
 */
export class WebStorageManager {
  readonly #type: StorageType;
  readonly #prefix: string;
  readonly #onError: ErrorHandler;

  /**
   * @param namespace - Key prefix owned by this instance. Cannot contain ":".
   * @param options - Storage type and error handler.
   * @throws {TypeError} If the namespace or storage type is invalid.
   */
  constructor(namespace: string, { type = "localStorage", onError = () => {} }: Options = {}) {
    if (typeof namespace !== "string" || namespace === "" || namespace.includes(":")) {
      throw new TypeError("Namespace must be a non-empty string without \":\".");
    }
    assertStorageType(type);

    this.#type = type;
    this.#prefix = `${namespace}:`;
    this.#onError = onError;
  }

  /**
   * Checks whether native Web Storage is usable by performing a test write.
   *
   * @returns False if unusable, including on the server.
   */
  isSupported(): boolean {
    return isStorageSupported(this.#type);
  }

  /**
   * Checks whether data is going to memory instead of Web Storage.
   *
   * @returns True if writes will be lost on reload. False on the server.
   */
  usingFallback(): boolean {
    if (typeof window === "undefined") return false;
    return getBackend(this.#type) instanceof MemoryStorage;
  }

  /**
   * Reads a string value.
   *
   * @param key - Key without the namespace prefix.
   * @returns The value, or null if missing or unreadable.
   */
  getItem(key: string): string | null {
    if (typeof window === "undefined") return null;

    try {
      return getBackend(this.#type).getItem(this.#prefix + key);
    } catch (error) {
      this.#report(error, "get", key);
      return null;
    }
  }

  /**
   * Writes a string value. Use setJSON for anything else.
   *
   * @param key - Key without the namespace prefix.
   * @param value - String to store.
   * @returns True if the write succeeded.
   * @throws {TypeError} If the value is not a string.
   */
  setItem(key: string, value: string): boolean {
    if (typeof value !== "string") {
      throw new TypeError("setItem only accepts strings. Use setJSON.");
    }

    if (typeof window === "undefined") return false;

    try {
      getBackend(this.#type).setItem(this.#prefix + key, value);
      return true;
    } catch (error) {
      this.#report(error, "set", key);
      return false;
    }
  }

  /**
   * Reads, parses and validates a JSON value.
   *
   * @param key - Key without the namespace prefix.
   * @param fallback - Returned if the value is missing, unreadable or rejected.
   * @param validate - Type guard that checks the parsed value.
   * @returns The validated value or the fallback.
   *
   * @example
   * const isString = (v: unknown): v is string => typeof v === "string";
   * const theme = store.getJSON("theme", "light", isString);
   */
  getJSON<T, F = T>(key: string, fallback: F, validate: (value: unknown) => value is T): T | F {
    const raw = this.getItem(key);
    if (raw === null) return fallback;

    try {
      const value: unknown = JSON.parse(raw);
      if (validate(value)) return value;
      throw new TypeError("Stored value failed validation.");
    } catch (error) {
      this.#report(error, "get", key);
      return fallback;
    }
  }

  /**
   * Serializes a value to JSON and writes it.
   *
   * @param key - Key without the namespace prefix.
   * @param value - JSON serializable value.
   * @returns False if serialization or the write failed.
   */
  setJSON(key: string, value: unknown): boolean {
    let json: string | undefined;

    try {
      json = JSON.stringify(value);
      if (json === undefined) throw new TypeError("Value is not JSON serializable.");
    } catch (error) {
      this.#report(error, "set", key);
      return false;
    }

    return this.setItem(key, json);
  }

  /**
   * Removes a value.
   *
   * @param key - Key without the namespace prefix.
   * @returns False if storage could not be accessed.
   */
  removeItem(key: string): boolean {
    if (typeof window === "undefined") return false;

    try {
      getBackend(this.#type).removeItem(this.#prefix + key);
      return true;
    } catch (error) {
      this.#report(error, "remove", key);
      return false;
    }
  }

  /**
   * Removes only the keys in this namespace.
   *
   * @returns False if clearing failed.
   */
  clear(): boolean {
    if (typeof window === "undefined") return false;

    try {
      const storage = getBackend(this.#type);
      // Snapshot the keys first: removing while iterating shifts indexes.
      Array.from({ length: storage.length }, (_, index) => storage.key(index))
        .filter((key) => key !== null && key.startsWith(this.#prefix))
        .forEach((key) => storage.removeItem(key as string));
      return true;
    } catch (error) {
      this.#report(error, "clear");
      return false;
    }
  }

  /** Calls the error handler without letting it break the caller. */
  #report(error: unknown, operation: StorageOperation, key?: string): void {
    try {
      this.#onError(error, { operation, key });
    } catch {
      // A failing logger must not turn a handled error into a crash.
    }
  }
}
