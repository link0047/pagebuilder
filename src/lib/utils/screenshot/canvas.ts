import { createForeignObjectSVG, loadSerializedSVG } from "./detect";

export type CaptureResult = {
  canvas: HTMLCanvasElement;
  toDataURL: (type?: string, quality?: number) => string;
};

export const toBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error("Failed to create blob")),
      "image/png"
    )
  );

// An attribute name that is safe to write as XML: no colons (a prefix would have to be declared) and nothing else odd.
const XML_ATTRIBUTE_NAME = /^[A-Za-z_][A-Za-z0-9_.-]*$/;

function greyImage(width: number, height: number): string {
  const placeholder = document.createElement("canvas");
  placeholder.width = width;
  placeholder.height = height;
  const pCtx = placeholder.getContext("2d");
  if (pCtx) {
    pCtx.fillStyle = "#D3D3D3";
    pCtx.fillRect(0, 0, width, height);
  }
  return placeholder.toDataURL();
}

async function fetchImageAsBase64(src: string): Promise<string> {
  const proxyUrl = `/api/image-proxy?url=${encodeURIComponent(src)}`;
  const response = await fetch(proxyUrl);
  // An error page would otherwise be inlined as if it were the picture.
  if (!response.ok) throw new Error(`Image request failed (${response.status})`);
  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) throw new Error(`Not an image (${blob.type || "unknown type"})`);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export async function capture(element: HTMLElement): Promise<CaptureResult> {
  const { width, height } = element.getBoundingClientRect();
  const scale = 1;

  const iframe = element.querySelector("iframe");
  const iframeDoc = iframe?.contentDocument;
  const contentWidth = iframeDoc?.documentElement.scrollWidth ?? width;

  // measure natural height of clone without iframe constraints
  let contentHeight = iframeDoc?.documentElement.scrollHeight ?? height;
  if (iframeDoc) {
    const probe = document.createElement("div");
    probe.style.cssText = `position:fixed;top:-9999px;left:-9999px;width:${contentWidth}px;visibility:hidden;`;
    probe.appendChild(iframeDoc.documentElement.cloneNode(true));
    document.body.appendChild(probe);
    await new Promise(resolve => requestAnimationFrame(resolve));
    contentHeight = Math.max(contentHeight, probe.scrollHeight);
    document.body.removeChild(probe);
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(contentWidth * scale);
  canvas.height = Math.floor(contentHeight * scale);

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not get canvas context");

  ctx.scale(scale, scale);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, contentWidth, contentHeight);

  if (iframe && iframeDoc) {
    const iframeCanvas = document.createElement("canvas");
    iframeCanvas.width = Math.floor(contentWidth * scale);
    iframeCanvas.height = Math.floor(contentHeight * scale);

    const iframeCtx = iframeCanvas.getContext("2d", { willReadFrequently: true });
    if (iframeCtx) {
      iframeCtx.scale(scale, scale);
      iframeCtx.fillStyle = "#ffffff";
      iframeCtx.fillRect(0, 0, contentWidth, contentHeight);

      const iframeClone = iframeDoc.documentElement.cloneNode(true) as HTMLElement;

      const base = document.createElement("base");
      base.href = window.location.origin;
      const head = iframeClone.querySelector("head");
      if (head) head.insertBefore(base, head.firstChild);

      // Browser extensions and page tools add attributes to the page that HTML allows but XML doesn't (a name like
      // push::2.57.5::frame-bid, or a prefix that isn't declared). One of them makes the browser refuse the drawing.
      [iframeClone, ...Array.from(iframeClone.querySelectorAll("*"))].forEach((node) => {
        Array.from(node.attributes).forEach((attribute) => {
          if (attribute.namespaceURI) return;
          if (!XML_ATTRIBUTE_NAME.test(attribute.name)) node.removeAttribute(attribute.name);
        });
      });

      // Nothing runs inside the drawing, and the app's own scripts only add size and text that has to be valid XML.
      iframeClone.querySelectorAll("script, noscript").forEach((node) => node.remove());

      // replace picture elements with correct desktop source
      const pictures = Array.from(iframeClone.querySelectorAll("picture"));
      pictures.forEach((picture) => {
        const img = picture.querySelector("img");
        if (!img) return;

        const sources = Array.from(picture.querySelectorAll("source"));
        const desktopSource = sources.find(s => s.media?.includes("min-width")) ?? sources[sources.length - 1];

        if (desktopSource) {
          const srcset = desktopSource.getAttribute("srcset");
          if (srcset) {
            const firstSrc = srcset.split(",")[0].trim().split(" ")[0];
            img.setAttribute("src", firstSrc);
          }
        }

        picture.replaceWith(img);
      });

      // inline all images as base64
      const images = Array.from(iframeClone.querySelectorAll("img"));
      await Promise.all(images.map(async (img) => {
        const src = img.getAttribute("src");
        if (!src || src.startsWith("data:")) return;
        try {
          const base64 = await fetchImageAsBase64(src);
          img.setAttribute("src", base64);
        } catch {
          const w = parseInt(img.getAttribute("width") ?? "100") || 100;
          const h = parseInt(img.getAttribute("height") ?? "100") || 100;
          img.setAttribute("src", greyImage(w, h));
        }
      }));

      const svg = createForeignObjectSVG(contentWidth, contentHeight, 0, 0, iframeClone);
      let img: HTMLImageElement;
      try {
        img = await loadSerializedSVG(svg);
      } catch (error) {
        // Try once more with grey blocks for the pictures, so a picture still comes out if one of them was the problem.
        console.warn("Screenshot failed, trying again without images:", error);
        const grey = greyImage(1, 1);
        iframeClone.querySelectorAll("img").forEach((node) => {
          node.removeAttribute("srcset");
          node.setAttribute("src", grey);
        });
        try {
          img = await loadSerializedSVG(svg);
        } catch {
          throw error;
        }
      }
      iframeCtx.drawImage(img, 0, 0);
      ctx.drawImage(iframeCanvas, 0, 0);
    }
  }

  return {
    canvas,
    toDataURL: (type = "image/png", quality?: number) => canvas.toDataURL(type, quality),
  };
}
