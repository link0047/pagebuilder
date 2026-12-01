// What a banner image is asked for before an author sets anything: one width per device, so a phone is not sent a desktop-sized
// file. These are Scene7 `wid` and `qlt` values. Shared by the block section that draws the image and the editor panel that
// says what they are.
export const AUTO_IMAGE_WIDTH = { mobile: 750, tablet: 1200, desktop: 1600 } as const;
export const AUTO_IMAGE_QUALITY = 85;
