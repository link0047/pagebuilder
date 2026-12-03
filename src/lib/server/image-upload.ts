/**
 * Reading an image that arrives as a data URL, for the avatar and thumbnail uploads.
 *
 * The browser checks the file before sending it (the avatar picker redraws it as a square on a canvas), but
 * that only helps people using the page. The server is called directly too, so it decides for itself.
 * Nothing the caller says about the file is believed:
 *
 * - The data URL header ("data:image/png;base64,") is only a claim. It has to be PNG, JPEG or WebP. SVG is
 *   refused on purpose, because it can carry scripts.
 * - The decoded bytes must start the way that kind of file starts (the magic bytes), and the kind they show
 *   must be the kind the header claims. A text file, a script or a renamed archive behind an image header is
 *   refused, and so is a JPEG sent as `image/png`.
 * - The decoded size has to be under `maxBytes`. Checking the length of the base64 text alone is not enough,
 *   because that is about a third larger than the file.
 * - What comes back is a new Blob made from the bytes, typed by what they are, not by what the caller said.
 *
 * This confirms the file starts like a real image. It does not prove the rest is well formed: a file with a
 * PNG header and garbage after it passes. Where that matters, decode and re-encode the file on the server
 * (for example with `sharp`), and store the re-encoded copy. Cloudinary also reads the file when it is stored.
 */

export type RasterType = "image/png" | "image/jpeg" | "image/webp";

export type RasterImage = {
  blob: Blob;
  /** The kind the bytes show. */
  type: RasterType;
  /** The size of the decoded file. */
  bytes: number;
};

/** The upload is not an acceptable image. The message is safe to show to the person. */
export class InvalidImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidImageError";
  }
}

const HEADER = /^data:(image\/(?:png|jpeg|webp));base64,/;

/** The kind of image these bytes start as, or null when they are none of PNG, JPEG or WebP. */
export function sniffRasterType(bytes: Uint8Array): RasterType | null {
  const startsWith = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte);

  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (startsWith(0xff, 0xd8, 0xff)) return "image/jpeg";
  // "RIFF", four size bytes, then "WEBP"
  if (startsWith(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return "image/webp";
  }
  return null;
}

/**
 * Decodes a PNG, JPEG or WebP data URL and checks that it really is one.
 * @param dataUrl `data:image/png;base64,...` (or jpeg, webp).
 * @param options.maxBytes The most the decoded file may be.
 * @throws {InvalidImageError} For anything else: another type, bad base64, too large, or bytes that are not that image.
 */
export function readRasterDataUrl(dataUrl: string, options: { maxBytes: number }): RasterImage {
  const header = HEADER.exec(dataUrl);
  if (!header) throw new InvalidImageError("Use a PNG, JPEG or WebP image.");

  const encoded = dataUrl.slice(header[0].length);
  // The decoded size is known from the text before anything is decoded, so a huge upload is refused cheaply.
  if ((encoded.length * 3) / 4 > options.maxBytes + 3) throw new InvalidImageError("That image is too large.");

  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
  } catch {
    throw new InvalidImageError("That image could not be read.");
  }
  if (bytes.length > options.maxBytes) throw new InvalidImageError("That image is too large.");

  const type = sniffRasterType(bytes);
  if (!type || type !== header[1]) throw new InvalidImageError("That file is not a PNG, JPEG or WebP image.");

  return { blob: new Blob([bytes], { type }), type, bytes: bytes.length };
}
