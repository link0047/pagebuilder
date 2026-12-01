const CLOUDINARY_UPLOAD = "/image/upload/";

/**
 * A smaller copy of a profile photo, so a 32 px avatar doesn't download the full 512 px file.
 * Cloudinary makes it on first request: a square crop at twice the display size, in the best format the
 * browser accepts. An address that isn't from Cloudinary comes back as it was.
 */
export function avatarUrl(url: string | null | undefined, displaySize: number): string | undefined {
  if (!url) return undefined;
  const at = url.indexOf(CLOUDINARY_UPLOAD);
  if (at === -1) return url;
  const px = Math.round(displaySize * 2);
  const transform = `c_fill,g_auto,w_${px},h_${px},f_auto,q_auto`;
  const head = at + CLOUDINARY_UPLOAD.length;
  return `${url.slice(0, head)}${transform}/${url.slice(head)}`;
}

export const AVATAR_ACCEPT = "image/png,image/jpeg,image/webp";
const AVATAR_SIZE = 512;
// A photo straight off a phone can be 10 MB or more. This only guards against a file that is not a photo at all.
export const AVATAR_MAX_SOURCE_BYTES = 25 * 1024 * 1024;

/**
 * Crops the middle square out of a photo, shrinks it to 512 px and returns it as a JPEG data URL.
 * Drawing it onto a canvas also drops the camera's location and other hidden data. Throws if the file can't be read as an image.
 */
export async function photoToSquareDataUrl(file: File): Promise<string> {
  // imageOrientation applies the camera's rotation, so a phone photo isn't sideways.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(AVATAR_SIZE, side);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No canvas");
    // A transparent PNG would turn black in a JPEG, so the background goes down first.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height
    );
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    bitmap.close();
  }
}
