<script lang="ts">
  import { onMount, setContext, tick, type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import Button from "./Button.svelte";
  import Field from "./Field.svelte";
  import Listbox from "./Listbox.svelte";
  import { floating, useDisclosure } from "./attachments";
  import { Typeahead, parsePlacement, type Placement } from "./core";
  import type { ListboxValue } from "./listbox-state.svelte";

  type Variant = "filled" | "outlined" | "ghost";
  type Color = "primary" | "secondary" | "success" | "danger" | "warning" | "info" | "default" | "neutral";
  type Size = "xs" | "sm" | "md" | "lg" | "xl";
  type LabelPosition = "above" | "left";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onchange"> & {
    /** The options: `ListboxOption`s. */
    children?: Snippet;
    label: string;
    hideLabel?: boolean;
    labelPosition?: LabelPosition;
    description?: string | Snippet;
    /** Error message. Shown (and the trigger marked invalid) when set. */
    error?: string;
    invalid?: boolean;
    required?: boolean;
    /** Shown when a required select is submitted empty. Leave `error` unset to let this manage it. */
    requiredMessage?: string;
    /** The selected option's `value`; with `multiple`, an array of them. */
    value?: ListboxValue;
    /** Several options can be chosen. The list stays open while you choose. */
    multiple?: boolean;
    /** Shown when nothing is selected. */
    placeholder?: string;
    /** A button that clears the selection. */
    clearable?: boolean;
    clearLabel?: string;
    /** What the trigger shows for the selected options' labels. Default: the labels, or a count past two. */
    summary?: (labels: string[]) => string;
    variant?: Variant;
    color?: Color;
    size?: Size;
    fullWidth?: boolean;
    disabled?: boolean;
    /** Submits with a form under this name; a `multiple` select submits one entry per option. */
    name?: string;
    form?: string;
    open?: boolean;
    placement?: Placement;
    /** Pixels between the trigger and the list. */
    gap?: number;
    onchange?: (value: ListboxValue) => void;
    /** The trigger button. */
    ref?: HTMLButtonElement | null;
  };

  const generatedId = $props.id();

  let {
    children,
    label,
    hideLabel = false,
    labelPosition = "above",
    description,
    error,
    invalid,
    required = false,
    requiredMessage,
    value = $bindable(),
    multiple = false,
    placeholder = "Select",
    clearable = false,
    clearLabel = "Clear selection",
    summary,
    variant = "outlined",
    color = "default",
    size = "md",
    fullWidth = false,
    disabled = false,
    name,
    form,
    open = $bindable(false),
    placement: rawPlacement = "bottom-start",
    gap = 4,
    onchange,
    onkeydown,
    ref = $bindable(null),
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const id = $derived(idProp ?? `wcag-ui-dropdown-select-${generatedId}`);
  const labelId = $derived(`${id}-label`);
  const valueId = $derived(`${id}-value`);
  const listId = $derived(`${id}-list`);
  const placement = $derived(parsePlacement(rawPlacement));

  let listEl = $state<HTMLElement>();
  let activeId = $state<string | null>(null);
  let labels = $state<string[]>([]);
  let managedMessage = $state("");
  let checker = $state<HTMLInputElement>();

  const keys = $derived(Array.isArray(value) ? value : value === undefined || value === "" ? [] : [value]);
  const message = $derived(error ?? managedMessage);

  // Listbox keeps focus where it is and takes its keys from here.
  const combobox = $state<{ activeKey: string | null; activeDescendant: string | null }>({ activeKey: null, activeDescendant: null });
  setContext("combobox", combobox);

  // The button is the trigger: it toggles the list and is what the list anchors to.
  const trigger = useDisclosure({
    disclosure: () => undefined,
    anchor: () => ref,
    target: {
      id: () => listId,
      popup: () => "listbox",
      open: () => open,
      setOpen: (next) => (open = next),
    },
  });

  const attachFloating = floating({
    open: () => open,
    setOpen: (next) => (open = next),
    anchor: () => trigger.anchor,
    placement: () => placement,
    gap: () => gap,
    isTrigger: (path) => trigger.disclosure.includes(path),
  });

  const typeahead = new Typeahead();
  const NAVIGATION = new Set(["ArrowDown", "ArrowUp", "Home", "End"]);

  // --- Options are found in the DOM, like everywhere else in the library ---

  const options = () =>
    listEl ? Array.from(listEl.querySelectorAll<HTMLElement>("[role='option']:not([aria-disabled='true'])")) : [];
  const textOf = (option: HTMLElement) =>
    (option.querySelector(".wcag-ui-listbox__option-content")?.textContent ?? option.textContent ?? "").trim();

  function readLabels() {
    const all = listEl ? Array.from(listEl.querySelectorAll<HTMLElement>("[role='option']")) : [];
    labels = keys.flatMap((key) => {
      const option = all.find((o) => o.dataset.value === key);
      return option ? [textOf(option)] : [];
    });
  }

  $effect(() => {
    keys;
    listEl;
    readLabels();
  });

  $effect(() => {
    if (!listEl) return;
    const observer = new MutationObserver(readLabels);
    observer.observe(listEl, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  });

  const shown = $derived(
    labels.length === 0 ? "" : summary ? summary(labels) : labels.length > 2 ? `${labels.length} selected` : labels.join(", "),
  );

  // --- Opening ---

  $effect(() => {
    if (!open) {
      activeId = null;
      combobox.activeDescendant = null;
      typeahead.clear();
      return;
    }
    if (ref && listEl) listEl.style.minWidth = `${ref.offsetWidth}px`;

    // Start on the selected option, else the first.
    tick().then(() => {
      if (!open) return;
      const all = options();
      const chosen = all.find((o) => o.dataset.value !== undefined && keys.includes(o.dataset.value)) ?? all[0];
      activeId = chosen?.id ?? null;
      chosen?.scrollIntoView?.({ block: "nearest" });
    });
  });

  function setValue(next: ListboxValue) {
    value = next;
    onchange?.(next);
  }

  function handleSelect() {
    // The listbox has set `value`; tell the consumer and, for a single choice, close.
    onchange?.(value);
    if (!multiple) open = false;
    if (managedMessage) managedMessage = "";
  }

  function move(key: string) {
    // Same-key presses in a row still count: the listbox clears the key once it has used it.
    combobox.activeKey = key;
  }

  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onkeydown?.(event as never);
    swallowKeyup = false;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;

    const key = event.key;
    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault();
        open = true;
      } else if (Typeahead.handles(event) && !multiple) {
        // Closed, typing picks the matching option, as a native select does.
        const all = options();
        const current = all.findIndex((o) => keys.includes(o.dataset.value ?? ""));
        const match = typeahead.push(key, all.map(textOf), current);
        const found = all[match]?.dataset.value;
        if (found !== undefined) setValue(found);
      }
      return;
    }

    if (NAVIGATION.has(key)) {
      event.preventDefault();
      move(key);
    } else if (key === "Enter" || key === " ") {
      // The trigger's own click would toggle the list; choosing the active option wins.
      const active = activeId ? document.getElementById(activeId) : null;
      if (active) {
        event.preventDefault();
        swallowKeyup = key === " ";
        active.click();
      }
    } else if (key === "Tab") {
      open = false;
    } else if (Typeahead.handles(event)) {
      const all = options();
      const current = all.findIndex((o) => o.id === activeId);
      const match = typeahead.push(key, all.map(textOf), current);
      if (match >= 0) {
        activeId = all[match].id;
        all[match].scrollIntoView?.({ block: "nearest" });
      }
    }
  }

  // A space that chose an option must not also click the button when it is released.
  let swallowKeyup = false;
  function handleKeyup(event: KeyboardEvent) {
    if (swallowKeyup && event.key === " ") event.preventDefault();
    swallowKeyup = false;
  }

  // Focus left the control (not for the list, which never takes focus).
  function handleFocusout(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (open && !(next && (event.currentTarget as HTMLElement).contains(next))) open = false;
  }

  function clear(event: Event) {
    event.stopPropagation();
    setValue(multiple ? [] : undefined);
    ref?.focus();
  }

  // --- Forms ---

  function handleInvalid(event: Event) {
    // Our own message, and focus to the control the person can actually use.
    event.preventDefault();
    if (requiredMessage && error === undefined) managedMessage = requiredMessage;
    ref?.focus();
  }

  onMount(() => {
    const initial = Array.isArray(value) ? [...value] : value;
    const owner = checker?.form;
    if (!owner) return;
    const reset = () => {
      managedMessage = "";
      value = Array.isArray(initial) ? [...initial] : initial;
    };
    owner.addEventListener("reset", reset);
    return () => owner.removeEventListener("reset", reset);
  });

  // Chosen options can't be clicked away from the list: keep focus on the trigger.
  const keepFocus = (event: MouseEvent) => event.preventDefault();
</script>

<Field
  {label}
  {hideLabel}
  {labelPosition}
  {description}
  error={message || undefined}
  {invalid}
  {required}
  {id}
  class={className}
  {...restProps}
>
  {#snippet control(field)}
    <div class="wcag-ui-dropdown-select" data-full-width={fullWidth || undefined} onfocusout={handleFocusout}>
      <Button
        bind:ref
        id={field.id}
        class={["wcag-ui-dropdown-select__trigger", clearable && keys.length > 0 && "wcag-ui-dropdown-select__trigger--clearable"]}
        {variant}
        {color}
        {size}
        {fullWidth}
        {disabled}
        truncate={false}
        role="combobox"
        aria-controls={listId}
        aria-expanded={open}
        aria-labelledby="{labelId} {valueId}"
        aria-activedescendant={open ? (activeId ?? undefined) : undefined}
        aria-describedby={field["aria-describedby"]}
        aria-invalid={field["aria-invalid"]}
        aria-required={field["aria-required"]}
        onkeydown={handleKeydown}
        onkeyup={handleKeyup}
      >
        <span id={valueId} class={["wcag-ui-dropdown-select__value", shown === "" && "wcag-ui-dropdown-select__value--placeholder"]}>
          {shown === "" ? placeholder : shown}
        </span>
        <svg class="wcag-ui-dropdown-select__chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M7 10l5 5 5-5z" fill="currentColor" />
        </svg>
      </Button>

      {#if clearable && keys.length > 0 && !disabled}
        <button type="button" class="wcag-ui-dropdown-select__clear" aria-label={clearLabel} onclick={clear}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" />
          </svg>
        </button>
      {/if}

      <!-- What the form submits, and what a required select is checked against. -->
      {#if name}
        {#each keys as key (key)}
          <input type="hidden" {name} {form} value={key} {disabled} />
        {/each}
      {/if}
      <input
        bind:this={checker}
        class="wcag-ui-dropdown-select__checker"
        type="text"
        tabindex="-1"
        aria-hidden="true"
        {required}
        {form}
        {disabled}
        value={keys.length > 0 ? keys.join(",") : ""}
        oninvalid={handleInvalid}
      />

      <Listbox
        bind:ref={listEl}
        bind:value
        bind:activeId
        {multiple}
        id={listId}
        class="wcag-ui-dropdown-select__list"
        aria-labelledby={labelId}
        data-open={open || undefined}
        onselect={handleSelect}
        onmousedown={keepFocus}
        {@attach attachFloating}
      >
        {@render children?.()}
      </Listbox>
    </div>
  {/snippet}
</Field>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-dropdown-select-width: 14rem;
    --wcag-ui-dropdown-select-z-index: 999;
    --wcag-ui-dropdown-select-list-max-height: 18rem;
    --wcag-ui-dropdown-select-list-bg-color: #fff;
    --wcag-ui-dropdown-select-list-border-radius: .5rem;
    --wcag-ui-dropdown-select-list-padding: .25rem;
    --wcag-ui-dropdown-select-list-box-shadow: 0 8px 10px 1px rgba(0, 0, 0, .14), 0 3px 14px 2px rgba(0, 0, 0, .12), 0 5px 5px -3px rgba(0, 0, 0, .2);
    --wcag-ui-dropdown-select-placeholder-color: #6b6b6b;
    --wcag-ui-dropdown-select-clear-color: #5d5d5d;
    --wcag-ui-dropdown-select-focus-color: var(--wcag-ui-focus-color, #007acc);
  }

  /* ── Base ── */
  .wcag-ui-dropdown-select {
    position: relative;
    display: inline-flex;
    max-width: 100%;
  }

  .wcag-ui-dropdown-select[data-full-width] {
    display: flex;
    width: 100%;
  }

  /* ── Elements ── */
  .wcag-ui-dropdown-select :global(.wcag-ui-dropdown-select__trigger) {
    --wcag-ui-button-width: var(--wcag-ui-dropdown-select-width);
    max-width: 100%;
    text-align: start;
  }

  .wcag-ui-dropdown-select[data-full-width] :global(.wcag-ui-dropdown-select__trigger) {
    --wcag-ui-button-width: 100%;
  }

  .wcag-ui-dropdown-select :global(.wcag-ui-dropdown-select__trigger .wcag-ui-button__content) {
    width: 100%;
    justify-content: space-between;
    gap: .5rem;
    overflow: hidden;
  }

  /* The clear button sits between the text and the chevron. */
  .wcag-ui-dropdown-select :global(.wcag-ui-dropdown-select__trigger--clearable .wcag-ui-dropdown-select__value) {
    padding-inline-end: 1.75rem;
  }

  .wcag-ui-dropdown-select__value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: start;
  }

  .wcag-ui-dropdown-select__value--placeholder {
    color: var(--wcag-ui-dropdown-select-placeholder-color);
  }

  .wcag-ui-dropdown-select__chevron {
    flex-shrink: 0;
    width: 1.25rem;
    height: 1.25rem;
    transition: rotate .15s ease;
  }

  .wcag-ui-dropdown-select :global(.wcag-ui-dropdown-select__trigger[aria-expanded="true"] .wcag-ui-dropdown-select__chevron) {
    rotate: 180deg;
  }

  .wcag-ui-dropdown-select__clear {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 1.9rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.5rem;
    margin: auto 0;
    height: 1.5rem;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--wcag-ui-dropdown-select-clear-color);
    cursor: pointer;
  }

  .wcag-ui-dropdown-select__clear svg {
    width: .875rem;
    height: .875rem;
  }

  .wcag-ui-dropdown-select__clear:hover {
    background-color: color-mix(in srgb, currentColor 12%, transparent);
  }

  .wcag-ui-dropdown-select__clear:focus-visible {
    outline: 2px solid var(--wcag-ui-dropdown-select-focus-color);
    outline-offset: 1px;
  }

  /* Present for the browser's required check, not for people. */
  .wcag-ui-dropdown-select__checker {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    pointer-events: none;
    border: 0;
    padding: 0;
  }

  /* ── Variants ── */
  /* floating() positions the list: by CSS anchor positioning, or with a transform. */
  :global(.wcag-ui-dropdown-select__list) {
    position: fixed;
    inset: 0 auto auto 0;
    margin: 0;
    z-index: var(--wcag-ui-dropdown-select-z-index);
    box-sizing: border-box;
    width: max-content;
    max-width: min(100vw - 1rem, 37.5rem);
    max-height: var(--wcag-ui-dropdown-select-list-max-height);
    overflow: hidden auto;
    padding: var(--wcag-ui-dropdown-select-list-padding);
    border: 0;
    border-radius: var(--wcag-ui-dropdown-select-list-border-radius);
    background-color: var(--wcag-ui-dropdown-select-list-bg-color);
    box-shadow: var(--wcag-ui-dropdown-select-list-box-shadow);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    will-change: transform, opacity;
    transition: opacity .12s ease-out;
  }

  /* ── States ── */
  :global(.wcag-ui-dropdown-select__list[data-open]) {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }

  @starting-style {
    :global(.wcag-ui-dropdown-select__list[data-open]) {
      opacity: 0;
    }
  }

  /* A mark beside the chosen options, so the choice doesn't rest on color alone. */
  :global(.wcag-ui-dropdown-select__list .wcag-ui-listbox__option[aria-selected="true"]::after) {
    content: "";
    flex-shrink: 0;
    width: .3rem;
    height: .6rem;
    margin-inline: .25rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    rotate: 45deg;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    :global(.wcag-ui-dropdown-select__list),
    .wcag-ui-dropdown-select__chevron {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    :global(.wcag-ui-dropdown-select__list) {
      border: 1px solid CanvasText;
      box-shadow: none;
    }

    .wcag-ui-dropdown-select__value--placeholder {
      color: GrayText;
    }

    .wcag-ui-dropdown-select__clear {
      color: ButtonText;
    }
  }
</style>
