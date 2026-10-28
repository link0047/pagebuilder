/** Set on every floating element (popover, menu, ...) so a modal can recognise the overlays it owns. */
export const FLOATING_ATTRIBUTE = "data-wcag-ui-floating";

/** Set on a modal's host element, so a floating element opened inside it can portal into it. */
export const MODAL_HOST_ATTRIBUTE = "data-wcag-ui-modal-host";

export type OverlayStrategy = "auto" | "portal";

export type OverlayConfig = {
  /** Never use the native Popover API: portal floating elements instead. For testing the fallback. */
  forcePortal: boolean;
  /** Never use CSS anchor positioning: position from script. For testing the fallback. */
  forceScriptPositioning: boolean;
};

export const overlayConfig: OverlayConfig = {
  forcePortal: false,
  forceScriptPositioning: false,
};

/** Change the global overlay behavior, e.g. `configureOverlays({ forcePortal: true })` in a test setup. */
export function configureOverlays(options: Partial<OverlayConfig>): void {
  Object.assign(overlayConfig, options);
}

export function supportsPopover(): boolean {
  return typeof HTMLElement !== "undefined" && "popover" in HTMLElement.prototype;
}

export function supportsAnchorPositioning(): boolean {
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("anchor-name: --x") &&
    CSS.supports("position-area: bottom")
  );
}

/** Whether a floating element should use the Popover API (top layer) rather than a portal. */
export function usesNativePopover(strategy: OverlayStrategy = "auto"): boolean {
  return strategy !== "portal" && !overlayConfig.forcePortal && supportsPopover();
}

export function usesCSSAnchorPositioning(): boolean {
  return !overlayConfig.forceScriptPositioning && supportsAnchorPositioning();
}
