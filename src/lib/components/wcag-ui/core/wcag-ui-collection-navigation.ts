export type Orientation = "vertical" | "horizontal";

/**
 * The index a navigation key moves to, or null when the key isn't one. With
 * nothing current (-1), "next" goes to the first item and "previous" to the last.
 */
export function indexForKey(
  key: string,
  current: number,
  length: number,
  { orientation = "vertical", wrap = true }: { orientation?: Orientation; wrap?: boolean } = {},
): number | null {
  if (length === 0) return null;

  const next = orientation === "vertical" ? "ArrowDown" : "ArrowRight";
  const previous = orientation === "vertical" ? "ArrowUp" : "ArrowLeft";

  switch (key) {
    case next:
      if (current < 0) return 0;
      return current + 1 < length ? current + 1 : wrap ? 0 : length - 1;
    case previous:
      if (current < 0) return length - 1;
      return current > 0 ? current - 1 : wrap ? length - 1 : 0;
    case "Home":
      return 0;
    case "End":
      return length - 1;
    default:
      return null;
  }
}

/** Collects typed characters for a moment and finds the item whose label starts with them. */
export class Typeahead {
  #buffer = "";
  #timer: ReturnType<typeof setTimeout> | undefined;
  #timeout: number;

  constructor(timeout = 500) {
    this.#timeout = timeout;
  }

  /** Is this key a character that should be collected? */
  static handles(event: KeyboardEvent): boolean {
    return event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey;
  }

  /** Add a character; returns the index of the match, or -1. */
  push(character: string, labels: string[], current: number): number {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.clear(), this.#timeout);
    this.#buffer += character.toLowerCase();

    // One letter, or the same letter repeated, cycles through the items that start
    // with it. A longer word narrows from the current item instead.
    const cycling = [...this.#buffer].every((char) => char === this.#buffer[0]);
    const query = cycling ? this.#buffer[0] : this.#buffer;
    const start = cycling ? current + 1 : Math.max(current, 0);

    for (let offset = 0; offset < labels.length; offset++) {
      const index = (start + offset) % labels.length;
      if (labels[index].trim().toLowerCase().startsWith(query)) return index;
    }
    return -1;
  }

  clear(): void {
    clearTimeout(this.#timer);
    this.#buffer = "";
  }
}
