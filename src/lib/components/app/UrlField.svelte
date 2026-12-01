<script lang="ts">
  import type { Snippet } from "svelte";

  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import { isSafeUrl, LINK_PROTOCOLS } from "#lib/utils/url.js";

  type Props = {
    label?: string;
    hideLabel?: boolean;
    placeholder?: string;
    description?: string;
    value?: string;
    /** Accept site-relative paths such as "/category/outdoor-decor". */
    allowRelative?: boolean;
    /** Absolute-URL protocols to accept. */
    protocols?: readonly string[];
    /**
     * Cleans a value on blur, before it is validated and committed. The default
     * trims and upgrades http:// to https://. An image field can pass a CDN
     * provider's `normalize` here to strip transform parameters on paste.
     */
    normalize?: (value: string) => string;
    /** Called only with a safe, normalized value. */
    onUpdate?: (value: string) => void;
    /** Extra controls rendered under the input (LinkField's "new tab" box). */
    children?: Snippet;
  };

  let {
    label = "URL",
    hideLabel = false,
    placeholder,
    description,
    // $bindable so the field also works standalone, without a parent wiring
    // `onUpdate` back into `value`.
    value = $bindable(""),
    allowRelative = true,
    protocols = LINK_PROTOCOLS,
    normalize = defaultNormalize,
    onUpdate,
    children,
  }: Props = $props();

  function defaultNormalize(raw: string): string {
    return raw.trim().replace(/^http:\/\//i, "https://");
  }

  const options = $derived({ allowRelative, protocols });

  // The input edits a local draft, and only safe values reach `onUpdate`.
  // Without the draft, the panel's sanitizer would blank an unsafe value and
  // the field would empty itself with no explanation.
  let draft = $state(value ?? "");
  let touched = $state(false);
  // The last value this field committed or received. Lets the effect below
  // tell an outside change (undo, selecting another component) from our own.
  let lastValue = value ?? "";

  $effect(() => {
    const next = value ?? "";
    if (next !== lastValue) {
      lastValue = next;
      draft = next;
      touched = false;
    }
  });

  const trimmed = $derived(draft.trim());
  const safe = $derived(isSafeUrl(trimmed, options));
  const status = $derived<"empty" | "valid" | "invalid">(
    !trimmed ? "empty" : safe ? "valid" : "invalid"
  );

  // Half-typed input ("htt") isn't an error until the user leaves the field.
  // Something that already parses with a disallowed protocol (javascript:), or
  // a protocol-relative path, is wrong however far along the typing is.
  const showError = $derived(
    status === "invalid" &&
      (touched || URL.canParse(trimmed) || trimmed.startsWith("//"))
  );

  const errorText = $derived.by(() => {
    if (URL.canParse(trimmed)) {
      const list = protocols.map((p) => `${p}${p.startsWith("http") ? "//" : ""}`).join(", ");
      return `Only ${list} links are allowed`;
    }
    return allowRelative
      ? "Enter a full URL (https://…) or a path starting with /"
      : "Enter a full URL (https://…)";
  });

  function commit(next: string) {
    if (next === lastValue) return;
    lastValue = next;
    value = next;
    onUpdate?.(next);
  }

  function handleInput(event: Event) {
    draft = (event.currentTarget as HTMLInputElement).value;
    if (isSafeUrl(draft, options)) commit(draft.trim());
  }

  function handleBlur() {
    touched = true;

    const next = normalize(draft);
    if (next !== draft) draft = next;

    if (isSafeUrl(next, options)) commit(next.trim());
  }
</script>

<div class="app-url-field" data-status={status}>
  <Textfield
    {label}
    {hideLabel}
    {placeholder}
    {description}
    shape="curved"
    type={allowRelative ? "text" : "url"}
    passThroughSides="leading"
    value={draft}
    error={showError ? errorText : undefined}
    oninput={handleInput}
    onblur={handleBlur}
  >
    {#snippet leading()}
      <Icon size="1rem">
        <path d="M15.707 8.293a1 1 0 0 1 0 1.414l-6 6a1 1 0 1 1-1.414-1.414l6-6a1 1 0 0 1 1.414 0 M19.242 4.757c2.343 2.344 2.342 6.143-.052 8.534l-.534.464a1 1 0 1 1-1.312-1.51l.483-.416a4 4 0 0 0 0-5.657c-1.562-1.563-4.095-1.563-5.607-.054l-.463.536a1 1 0 1 1-1.514-1.308l.513-.59a6 6 0 0 1 8.486.001M6.75 10.338a1 1 0 0 1-.088 1.411l-.483.425a3.97 3.97 0 0 0 0 5.649 4.064 4.064 0 0 0 5.678.038l.34-.458a1 1 0 1 1 1.606 1.194l-.397.534-.1.114a6.07 6.07 0 0 1-8.533 0A5.97 5.97 0 0 1 3 14.998c0-1.595.638-3.124 1.814-4.284l.524-.463a1 1 0 0 1 1.411.087"/>
      </Icon>
    {/snippet}
  </Textfield>

  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  .app-url-field {
    --app-url-field-gap: .5rem;
    --app-url-field-label-gap: .375rem;
    --app-url-field-label-font-weight: 600;
    --app-url-field-icon-color: #8a8a8a;
    --app-url-field-label-color: #8a8a8a;
    --app-url-field-valid-color: #2680eb;
    --app-url-field-input-border-color: #c9cdd2;
  }

  /* ── Base ── */
  .app-url-field {
    display: flex;
    flex-flow: column nowrap;
    gap: var(--app-url-field-gap);

    /* The leading icon takes its color from the textfield's label token. */
    --wcag-ui-textfield-icon-size: .875rem;
    --wcag-ui-icon-fill: var(--app-url-field-icon-color);
    --wcag-ui-textfield-label-color: var(--app-url-field-label-color);
    --wcag-ui-textfield-input-border-color: var(--app-url-field-input-border-color);
    --wcag-ui-field-label-font-weight: var(--app-url-field-label-font-weight);
  }

  /* Field declares its gap on its own element, so an ancestor can't set it. Child combinator keeps it off the Checkbox. */
  .app-url-field > :global(.wcag-ui-field) {
    --wcag-ui-field-gap: var(--app-url-field-label-gap);
  }

  /* ── States ── */
  .app-url-field[data-status="valid"] {
    --app-url-field-icon-color: var(--app-url-field-valid-color);
    --app-url-field-label-color: var(--app-url-field-valid-color);
  }
</style>
