// Ties each hero video's pause button (wcag-ui-progresscontrol) to its video (spn-ui-video).
// Plain script with no imports: the editor imports it, and the HTML export inlines it.
//
// Markup it looks for:
//   <div data-spn-hero-video> <spn-ui-video>...</spn-ui-video> <wcag-ui-progresscontrol></wcag-ui-progresscontrol> </div>
//
// The ring lines up with the video: one lap is one pass of the video, it restarts when the video loops,
// and it follows the video when the video starts or stops by itself (scrolled away, hidden tab).
// Pressing the ring plays or pauses the video. Each side only acts when the video is not already in that
// state, so a pause the page made itself is not counted as the visitor pausing it.

/** @typedef {HTMLElement & { paused: boolean, currentTime: number, duration: number, play(): Promise<void>, pause(): void }} SpnVideo */
/** @typedef {HTMLElement & { playing: boolean, duration: number, reset(): void }} ProgressRing */

/** @type {WeakSet<Element>} */
const wired = new WeakSet();

/** @param {Element} root The element that holds one hero's video and its pause button. */
function wire(root) {
  const video = /** @type {SpnVideo | null} */ (root.querySelector("spn-ui-video"));
  const ring = /** @type {ProgressRing | null} */ (root.querySelector("wcag-ui-progresscontrol"));
  if (!video || !ring || wired.has(ring)) return;
  wired.add(ring);

  Promise.all([
    customElements.whenDefined("spn-ui-video"),
    customElements.whenDefined("wcag-ui-progresscontrol"),
  ]).then(() => {
    let lastPaused = video.paused;
    let lastTime = 0;
    let lastDuration = NaN;

    ring.playing = !video.paused;

    const sync = () => {
      if (!root.isConnected) return;

      const { paused, currentTime, duration } = video;

      if (Number.isFinite(duration) && duration !== lastDuration) {
        lastDuration = duration;
        ring.duration = duration * 1000;
        ring.reset();
      }

      if (currentTime < lastTime - 0.5) ring.reset();
      lastTime = currentTime;

      if (paused !== lastPaused) {
        lastPaused = paused;
        ring.playing = !paused;
      }

      requestAnimationFrame(sync);
    };
    requestAnimationFrame(sync);

    ring.addEventListener("start", () => {
      if (video.paused) video.play().catch(() => {});
    });
    ring.addEventListener("stop", () => {
      if (!video.paused) video.pause();
    });
  });
}

function wireAll() {
  for (const root of document.querySelectorAll("[data-spn-hero-video]")) wire(root);
}

wireAll();

// The editor adds and removes heroes while you work, so look again when the page changes
let pending = false;
new MutationObserver(() => {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    wireAll();
  });
}).observe(document.documentElement, { childList: true, subtree: true });
