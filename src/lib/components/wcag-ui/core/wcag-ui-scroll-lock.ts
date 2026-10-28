let count = 0;
let previousOverflow = "";

/**
 * Refcounted page scroll lock. Every lock() must be paired with one unlock();
 * the page only becomes scrollable again when the last holder releases.
 */
export const WCAGUIScrollLock = {
  lock(): void {
    if (count++ === 0) {
      previousOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
    }
  },

  unlock(): void {
    if (count > 0 && --count === 0) {
      document.documentElement.style.overflow = previousOverflow;
    }
  },
};
