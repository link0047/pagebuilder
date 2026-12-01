export const BREAKPOINTS = {
  mobile: 0,
  tablet: 668,
  desktop: 1025,
  desktopWide: 1200,
} as const;

export const PREVIEW_WIDTHS = {
  mobile: 390,
  tablet: 768,
  desktop: 1400,
} as const;

export type PreviewMode = keyof typeof PREVIEW_WIDTHS;
