<script lang="ts">
  import { tick } from "svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import Toolbar from "#lib/components/wcag-ui/Toolbar.svelte";
  import ToolbarButton from "#lib/components/wcag-ui/ToolbarButton.svelte";
  import ToolbarSeparator from "#lib/components/wcag-ui/ToolbarSeparator.svelte";
  import { cleanRichText, normalizeHref } from "#lib/utils/rich-text.ts";

  // A small rich text field: paragraphs, bold, italic, links and lists. What it hands back is always
  // cleaned (see rich-text.ts), whatever the browser put in the page while the author typed or pasted.

  export type Props = {
    label: string;
    hideLabel?: boolean;
    description?: string;
    /** The saved text, as clean HTML. */
    value?: string;
    placeholder?: string;
    disabled?: boolean;
    /** Show the Link button and allow Ctrl+K. Turn off where the whole block already has a link. Links in the text are then shown as plain text. */
    links?: boolean;
    /** Called with the clean HTML each time the text changes. */
    onchange?: (html: string) => void;
  };

  let { label, hideLabel = false, description, value = "", placeholder = "", disabled = false, links = true, onchange }: Props = $props();

  const uid = $props.id();
  const labelId = `${uid}-label`;
  const descriptionId = `${uid}-description`;

  const modifier = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";

  let body = $state<HTMLDivElement>();
  let linkBar = $state<HTMLDivElement>();
  let empty = $state(true);
  let active = $state({ bold: false, italic: false, bullets: false, numbers: false, link: false });

  let linkOpen = $state(false);
  let linkHref = $state("");
  let linkText = $state("");
  let linkNeedsText = $state(false);
  let linkExisting = $state(false);
  let linkError = $state("");

  // The last text this field sent or accepted, so a change that came from here isn't written back into the page.
  let lastSeen: string | null = null;
  // Where the cursor was when focus left the text, so a toolbar button can act there.
  let saved: Range | null = null;

  // With links off, the <a> tags are dropped and their text stays. The cleaned HTML has only plain <a href> tags.
  const clean = (html: string): string => (links ? html : html.replace(/<\/?a(?:\s[^>]*)?>/gi, ""));

  // A change that came from outside (a build loaded, an undo, a restored version).
  $effect(() => {
    const next = clean(cleanRichText(value));
    if (!body || next === lastSeen) return;
    body.innerHTML = next;
    lastSeen = next;
    empty = next === "";
  });

  function emit(): void {
    if (!body) return;
    const html = clean(cleanRichText(body.innerHTML));
    empty = html === "";
    if (html === lastSeen) return;
    lastSeen = html;
    onchange?.(html);
  }

  // ---- Selection ----

  function selectionInside(): boolean {
    const selection = getSelection();
    return !!body && !!selection && selection.rangeCount > 0 && body.contains(selection.anchorNode);
  }

  function currentLink(): HTMLAnchorElement | null {
    const node = getSelection()?.anchorNode;
    const element = node instanceof Element ? node : node?.parentElement;
    const link = element?.closest("a");
    return link && body?.contains(link) ? link : null;
  }

  function refreshState(): void {
    if (!selectionInside()) return;
    active = {
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      bullets: document.queryCommandState("insertUnorderedList"),
      numbers: document.queryCommandState("insertOrderedList"),
      link: !!currentLink(),
    };
  }

  $effect(() => {
    const onSelectionChange = () => {
      if (!selectionInside()) return;
      saved = getSelection()!.getRangeAt(0).cloneRange();
      refreshState();
    };
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  });

  function restoreSelection(): void {
    if (!body) return;
    if (selectionInside()) return;
    body.focus({ preventScroll: true });
    if (saved) {
      const selection = getSelection();
      selection?.removeAllRanges();
      selection?.addRange(saved);
    }
  }

  // ---- Commands ----

  // With the keyboard, focus stays on the toolbar button so the next key still works there. With the mouse, back to the text.
  function afterCommand(event: MouseEvent): void {
    emit();
    refreshState();
    if (event.detail > 0) body?.focus({ preventScroll: true });
  }

  function run(command: string, event: MouseEvent): void {
    if (disabled || !body) return;
    restoreSelection();
    document.execCommand(command);
    afterCommand(event);
  }

  function clearFormatting(event: MouseEvent): void {
    if (disabled || !body) return;
    restoreSelection();
    document.execCommand("removeFormat");
    document.execCommand("unlink");
    afterCommand(event);
  }

  // ---- Links ----

  async function openLink(): Promise<void> {
    if (disabled || !body) return;
    restoreSelection();

    const selection = getSelection();
    // selectionchange arrives a moment late, so take the live selection now.
    if (selection && selection.rangeCount > 0 && selectionInside()) saved = selection.getRangeAt(0).cloneRange();
    const link = currentLink();
    linkExisting = !!link;
    linkError = "";
    linkText = "";

    if (link && selection) {
      // Select the whole link, so changing the address changes all of it.
      const range = document.createRange();
      range.selectNodeContents(link);
      selection.removeAllRanges();
      selection.addRange(range);
      saved = range.cloneRange();
      linkHref = link.getAttribute("href") ?? "";
      linkNeedsText = false;
    } else {
      linkHref = "";
      // With nothing selected there is no text to link, so ask for it.
      linkNeedsText = !selection || selection.isCollapsed;
    }

    linkOpen = true;
    await tick();
    linkBar?.querySelector<HTMLInputElement>("input")?.focus();
  }

  function closeLink(returnFocus = true): void {
    linkOpen = false;
    linkError = "";
    if (returnFocus) restoreSelection();
  }

  function applyLink(): void {
    if (!body) return;
    const href = normalizeHref(linkHref);
    if (!href) {
      linkError = "Enter a web address like https://example.com, or an email address.";
      return;
    }

    restoreSelection();
    if (linkNeedsText) {
      const anchor = document.createElement("a");
      anchor.setAttribute("href", href);
      anchor.textContent = linkText.trim() || href;
      document.execCommand("insertHTML", false, anchor.outerHTML);
    } else {
      document.execCommand("createLink", false, href);
    }

    closeLink();
    emit();
    refreshState();
  }

  function removeLink(): void {
    restoreSelection();
    document.execCommand("unlink");
    closeLink();
    emit();
    refreshState();
  }

  function onLinkKeydown(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeLink();
    } else if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      applyLink();
    }
  }

  // ---- The text ----

  function plainToHtml(text: string): string {
    const escape = (line: string) => line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return text
      .split(/\r?\n\s*\r?\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .map((paragraph) => `<p>${paragraph.split(/\r?\n/).map(escape).join("<br>")}</p>`)
      .join("");
  }

  // Whatever is pasted is cleaned first, so styles, classes and other markup from Word or a web page never get in.
  function onpaste(event: ClipboardEvent): void {
    if (disabled) return;
    event.preventDefault();
    const data = event.clipboardData;
    if (!data) return;

    const html = data.getData("text/html");
    let pasted = clean(cleanRichText(html ? html : plainToHtml(data.getData("text/plain"))));
    // One paragraph goes into the current one instead of splitting it.
    const single = /^<p>((?:(?!<\/?p>)[\s\S])*)<\/p>$/.exec(pasted);
    if (single) pasted = single[1];
    if (pasted) document.execCommand("insertHTML", false, pasted);
    emit();
  }

  function onfocus(): void {
    // New lines make paragraphs, not divs.
    document.execCommand("defaultParagraphSeparator", false, "p");
    document.execCommand("styleWithCSS", false, "false");
  }

  function onkeydown(event: KeyboardEvent): void {
    if (links && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openLink();
    }
  }
</script>

<div class="app-rich-text">
  <span id={labelId} class={["app-rich-text__label", hideLabel && "app-rich-text__label--hidden"]}>{label}</span>
  {#if description}
    <span id={descriptionId} class="app-rich-text__description">{description}</span>
  {/if}

  <div class="app-rich-text__field">
    <Toolbar label="{label} formatting">
      <ToolbarButton label="Bold" icon="bold" shortcut="{modifier}B" pressed={active.bold} {disabled} onclick={(event) => run("bold", event)} />
      <ToolbarButton label="Italic" icon="italic" shortcut="{modifier}I" pressed={active.italic} {disabled} onclick={(event) => run("italic", event)} />
      <ToolbarSeparator />
      {#if links}
        <ToolbarButton label="Link" icon="link" shortcut="{modifier}K" pressed={active.link} {disabled} onclick={openLink} />
        <ToolbarSeparator />
      {/if}
      <ToolbarButton label="Bulleted list" icon="list-bullet" pressed={active.bullets} {disabled} onclick={(event) => run("insertUnorderedList", event)} />
      <ToolbarButton label="Numbered list" icon="list-number" pressed={active.numbers} {disabled} onclick={(event) => run("insertOrderedList", event)} />
      <ToolbarSeparator />
      <ToolbarButton label="Clear formatting" icon="clear-format" {disabled} onclick={clearFormatting} />
      <ToolbarSeparator />
      <ToolbarButton label="Undo" icon="undo" shortcut="{modifier}Z" {disabled} onclick={(event) => run("undo", event)} />
      <ToolbarButton label="Redo" icon="redo" {disabled} onclick={(event) => run("redo", event)} />
    </Toolbar>

    {#if linkOpen}
      <!-- Enter and Escape in the fields below bubble up to here. -->
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div class="app-rich-text__link" role="group" aria-label="Link" bind:this={linkBar} onkeydown={onLinkKeydown}>
        {#if linkNeedsText}
          <Textfield label="Link text" shape="curved" value={linkText} oninput={(event: Event) => (linkText = (event.target as HTMLInputElement).value)} />
        {/if}
        <Textfield
          label="Web address"
          placeholder="https://example.com"
          shape="curved"
          value={linkHref}
          oninput={(event: Event) => {
            linkHref = (event.target as HTMLInputElement).value;
            linkError = "";
          }}
        />
        {#if linkError}
          <p class="app-rich-text__error" role="alert">{linkError}</p>
        {/if}
        <div class="app-rich-text__link-actions">
          <Button size="sm" color="primary" onclick={applyLink}>Apply</Button>
          {#if linkExisting}
            <Button size="sm" variant="outlined" color="neutral" onclick={removeLink}>Remove link</Button>
          {/if}
          <Button size="sm" variant="ghost" onclick={() => closeLink()}>Cancel</Button>
        </div>
      </div>
    {/if}

    <div
      bind:this={body}
      class={["app-rich-text__body", empty && "app-rich-text__body--empty"]}
      role="textbox"
      tabindex="0"
      aria-multiline="true"
      aria-labelledby={labelId}
      aria-describedby={description ? descriptionId : undefined}
      aria-placeholder={placeholder || undefined}
      aria-readonly={disabled || undefined}
      contenteditable={!disabled}
      spellcheck="true"
      data-placeholder={placeholder}
      oninput={emit}
      {onpaste}
      {onfocus}
      {onkeydown}
    ></div>
  </div>
</div>

<style>
  /* ── Variables ── */
  .app-rich-text {
    --app-rich-text-border-color: var(--app-properties-panel-field-border-color, #8b929c);
    --app-rich-text-border-radius: var(--app-properties-panel-field-border-radius, .75rem);
    --app-rich-text-focus-color: #2a508f;
    --app-rich-text-link-color: #2a508f;
    --app-rich-text-muted-color: #5d5d5d;
    --app-rich-text-error-color: #b22327;
    --app-rich-text-bg-color: #fff;
    --app-rich-text-min-height: 7rem;
    --app-rich-text-max-height: 18rem;
  }

  /* ── Base ── */
  .app-rich-text {
    display: flex;
    flex-flow: column nowrap;
    gap: .25rem;
    min-width: 0;
  }

  /* ── Elements ── */
  .app-rich-text__label {
    font-size: .875rem;
    font-weight: var(--wcag-ui-field-label-font-weight, 600);
  }

  .app-rich-text__label--hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .app-rich-text__description {
    font-size: .8125rem;
    color: var(--app-rich-text-muted-color);
  }

  .app-rich-text__field {
    display: flex;
    flex-flow: column nowrap;
    min-width: 0;
    overflow: hidden;
    background-color: var(--app-rich-text-bg-color);
    border: 1px solid var(--app-rich-text-border-color);
    border-radius: var(--app-rich-text-border-radius);
  }

  .app-rich-text__field:focus-within {
    /* A 2px ring that starts at the border, with no gap. */
    border-color: var(--app-rich-text-focus-color);
    box-shadow: 0 0 0 1px var(--app-rich-text-focus-color);
  }

  .app-rich-text__link {
    display: flex;
    flex-flow: column nowrap;
    gap: .5rem;
    padding: .75rem;
    border-block-end: 1px solid var(--app-rich-text-border-color);
  }

  .app-rich-text__link-actions {
    display: flex;
    flex-flow: row wrap;
    gap: .5rem;
  }

  .app-rich-text__error {
    margin: 0;
    font-size: .8125rem;
    color: var(--app-rich-text-error-color);
  }

  .app-rich-text__body {
    box-sizing: border-box;
    min-height: var(--app-rich-text-min-height);
    max-height: var(--app-rich-text-max-height);
    padding: .75rem;
    overflow-y: auto;
    font-size: .9375rem;
    line-height: 1.5;
    outline: none;
    overflow-wrap: anywhere;
  }

  /* The field's outline shows focus, so the text has none of its own. */
  .app-rich-text__body[aria-readonly="true"] {
    color: var(--app-rich-text-muted-color);
  }

  .app-rich-text__body--empty::before {
    content: attr(data-placeholder);
    color: var(--app-rich-text-muted-color);
    pointer-events: none;
  }

  /* The browser's own markup (div, b, i) looks like what is saved (p, strong, em). */
  .app-rich-text__body :global(p),
  .app-rich-text__body :global(div),
  .app-rich-text__body :global(ul),
  .app-rich-text__body :global(ol) {
    margin: 0 0 .5rem;
  }

  .app-rich-text__body :global(:last-child) {
    margin-block-end: 0;
  }

  .app-rich-text__body :global(ul),
  .app-rich-text__body :global(ol) {
    padding-inline-start: 1.5rem;
  }

  .app-rich-text__body :global(a) {
    color: var(--app-rich-text-link-color);
    text-decoration: underline;
  }

  @media (forced-colors: active) {
    .app-rich-text__body--empty::before {
      color: GrayText;
    }
  }
</style>
