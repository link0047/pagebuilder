export type WCAGUIModalEntry = {
  host: HTMLElement;
  isInside: (path: EventTarget[]) => boolean;
  allowsEsc: () => boolean;
  allowsOutsideClick: () => boolean;
  requestClose: () => void;
  handleTab: (event: KeyboardEvent) => void;
};

const stack: WCAGUIModalEntry[] = [];
const hosts = new WeakSet<HTMLElement>();
const activatedAt = new WeakMap<WCAGUIModalEntry, number>();
let abortController: AbortController | null = null;
let pressedInside = false;

function top(): WCAGUIModalEntry | null {
  return stack[stack.length - 1] ?? null;
}

function onKeydown(event: KeyboardEvent): void {
  const entry = top();
  if (!entry || event.defaultPrevented || event.isComposing) return;

  if (event.key === "Escape" || event.key === "Esc") {
    if (entry.allowsEsc()) entry.requestClose();
    return;
  }

  if (event.key === "Tab") entry.handleTab(event);
}

// Remember where a press started, so a drag that begins inside the modal and
// ends outside it doesn't dismiss it.
function onPointerDown(event: PointerEvent): void {
  const entry = top();
  pressedInside = entry ? entry.isInside(event.composedPath()) : false;
}

function onClick(event: MouseEvent): void {
  const entry = top();
  const startedInside = pressedInside;
  pressedInside = false;

  if (!entry || startedInside) return;
  // Ignore the click that was already in flight when the modal opened.
  if (event.timeStamp <= (activatedAt.get(entry) ?? 0)) return;
  if (!entry.allowsOutsideClick()) return;
  if (entry.isInside(event.composedPath())) return;

  entry.requestClose();
}

function install(): void {
  abortController = new AbortController();
  const { signal } = abortController;
  document.addEventListener("keydown", onKeydown, { signal });
  document.addEventListener("pointerdown", onPointerDown, { signal, capture: true });
  document.addEventListener("click", onClick, { signal, capture: true });
}

function uninstall(): void {
  abortController?.abort();
  abortController = null;
  pressedInside = false;
}

/**
 * Tracks open modals so only the topmost one reacts to Esc, Tab and outside
 * clicks. Document listeners exist only while at least one modal is open.
 */
export const WCAGUIModalStack = {
  /** Register a modal host so idle (closed) hosts can be told apart. */
  register(host: HTMLElement): void {
    hosts.add(host);
  },

  unregister(host: HTMLElement): void {
    hosts.delete(host);
  },

  /** True for a registered modal host that isn't currently open. */
  isIdleHost(element: HTMLElement): boolean {
    return hosts.has(element) && !stack.some((entry) => entry.host === element);
  },

  push(entry: WCAGUIModalEntry): void {
    if (stack.includes(entry)) return;
    activatedAt.set(entry, performance.now());
    stack.push(entry);
    if (stack.length === 1) install();
  },

  remove(entry: WCAGUIModalEntry): void {
    const index = stack.indexOf(entry);
    if (index === -1) return;
    stack.splice(index, 1);
    if (stack.length === 0) uninstall();
  },

  isTop(entry: WCAGUIModalEntry): boolean {
    return top() === entry;
  },
};
