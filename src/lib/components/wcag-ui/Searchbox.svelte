<script module lang="ts">
  import type { ComponentProps, Snippet } from "svelte";
  import type TextfieldComponent from "./Textfield.svelte";
  import type ButtonComponent from "./Button.svelte";

  export type SearchSource = "input" | "submit";

  /**
   * What `onsearch` receives. Call `preventDefault()` on a "submit" search to keep the
   * Searchbox from submitting the surrounding form, so the page can handle it instead.
   */
  export type SearchEvent = {
    query: string;
    source: SearchSource;
    readonly defaultPrevented: boolean;
    preventDefault: () => void;
  };

  type TextfieldProps = ComponentProps<typeof TextfieldComponent>;

  export type Props = Omit<
    TextfieldProps,
    "label" | "labelPosition" | "leading" | "trailing" | "value" | "type" | "size" | "ref" | "class" | "results"
  > & {
    /** The accessible name of the field. */
    label?: string;
    labelPosition?: "above" | "left" | "notched";
    size?: "sm" | "md" | "lg" | "xl";
    /** The accessible name of the submit button. */
    buttonLabel?: string;
    /** attached: beside the field. leading / trailing: inside it. none: no button, Enter still submits. */
    buttonPosition?: "attached" | "leading" | "trailing" | "none";
    color?: ComponentProps<typeof ButtonComponent>["color"];
    /** Milliseconds to wait after typing before an "input" search fires. 0 turns it off. */
    debounce?: number;
    /** Text announced to assistive technology, such as "5 of 12 reviews match". */
    status?: string;
    value?: string;
    ref?: HTMLInputElement | null;
    class?: string;
    onsearch?: (event: SearchEvent) => void;
    /** Extra content at the start of the field. An inside button comes before it. */
    leading?: Snippet;
    /** Extra content at the end of the field. An inside button comes after it. */
    trailing?: Snippet;
    /** Optional area under the field. Only rendered when provided. */
    results?: Snippet;
  };
</script>

<script lang="ts">
  import Textfield from "./Textfield.svelte";
  import Button from "./Button.svelte";

  // The field's size mapped to the size of a button that sits inside the field.
  const INNER_BUTTON_SIZE = { sm: "xs", md: "sm", lg: "md", xl: "lg" } as const;
  const INNER_BUTTON_HEIGHT = { xs: "1.5rem", sm: "2rem", md: "2.5rem", lg: "3rem" } as const;

  let {
    label = "Search",
    hideLabel = false,
    labelPosition = "above",
    buttonLabel = "Search",
    buttonPosition = "attached",
    size = "md",
    variant = "outlined",
    shape = "default",
    color,
    debounce = 250,
    status = "",
    disabled = false,
    value = $bindable(""),
    ref = $bindable(null),
    class: className,
    onsearch,
    oninput,
    onkeydown,
    leading,
    trailing,
    results,
    ...restProps
  }: Props = $props();

  // Remembered so a form reset can return to it.
  // svelte-ignore state_referenced_locally
  const initialValue = value;

  let root = $state<HTMLElement>();
  let dir = $state<"ltr" | "rtl">("ltr");
  let timer: ReturnType<typeof setTimeout> | undefined;

  // The notched outline draws its own border in three segments, which an attached
  // button can't square off against.
  const notchedConflict = $derived(buttonPosition === "attached" && labelPosition === "notched");
  const position = $derived(notchedConflict ? "trailing" : buttonPosition);
  const inside = $derived(position === "leading" || position === "trailing");

  const buttonSize = $derived(inside ? INNER_BUTTON_SIZE[size] : size);
  const buttonShape = $derived.by(() => {
    if (position === "attached") {
      return ({ pill: "pill", rounded: "rounded-square", square: "square" } as const)[
        shape as "pill" | "rounded" | "square"
      ] ?? "default";
    }
    return shape === "square" ? "square" : "circle";
  });
  const attachedEdge = $derived(
    position === "attached" ? (dir === "rtl" ? "right" : "left") : "none",
  );

  // Room inside the field for the button, plus whatever the page slotted next to it.
  const iconSize = $derived.by(() => {
    if (!inside) return undefined;
    const extra = (position === "leading" ? leading : trailing) ? " + 1.25rem" : "";
    return `calc(${INNER_BUTTON_HEIGHT[buttonSize as keyof typeof INNER_BUTTON_HEIGHT]}${extra})`;
  });

  $effect(() => {
    if (notchedConflict) {
      console.warn(
        "Searchbox: a notched label can't sit against an attached button, using buttonPosition=\"trailing\".",
      );
    }
  });

  $effect(() => {
    if (root) dir = getComputedStyle(root).direction === "rtl" ? "rtl" : "ltr";
  });

  // The native reset runs after the reset event, so restore the text a tick later.
  $effect(() => {
    const form = root?.closest("form");
    if (!form) return;

    const handleReset = () => {
      clearTimer();
      setTimeout(() => {
        value = initialValue;
        if (ref) ref.value = initialValue;
      }, 0);
    };

    form.addEventListener("reset", handleReset);
    return () => form.removeEventListener("reset", handleReset);
  });

  $effect(() => clearTimer);

  function clearTimer(): void {
    clearTimeout(timer);
    timer = undefined;
  }

  function dispatchSearch(source: SearchSource, query: string): void {
    clearTimer();

    let prevented = false;
    const event: SearchEvent = {
      query: query.trim(),
      source,
      get defaultPrevented() {
        return prevented;
      },
      preventDefault() {
        if (source === "submit") prevented = true;
      },
    };

    onsearch?.(event);

    // An explicit submit goes on to the form unless the page handled it.
    if (source === "submit" && !prevented) root?.closest("form")?.requestSubmit();
  }

  function handleInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }): void {
    oninput?.(event);

    clearTimer();
    const query = event.currentTarget.value;

    if (debounce === 0 || query.trim() === "") {
      dispatchSearch("input", query);
    } else {
      timer = setTimeout(() => dispatchSearch("input", query), debounce);
    }
  }

  // The input sits inside the page's form, so Enter would submit it natively.
  // Taking over lets the page cancel the search first.
  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }): void {
    onkeydown?.(event);
    if (event.key !== "Enter" || event.isComposing || event.defaultPrevented) return;

    event.preventDefault();
    dispatchSearch("submit", event.currentTarget.value);
  }

  function handleButtonClick(): void {
    dispatchSearch("submit", ref?.value ?? value);
  }
</script>

{#snippet searchButton()}
  <Button
    class="wcag-ui-searchbox__submit"
    type="button"
    aria-label={buttonLabel}
    size={buttonSize}
    shape={buttonShape}
    variant={inside ? "ghost" : "filled"}
    {color}
    attached={attachedEdge}
    {disabled}
    onclick={handleButtonClick}
  >
    <svg xmlns="http://www.w3.org/2000/svg" class="wcag-ui-searchbox__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.49,19l-5.73-5.73C15.53,12.2,16,10.91,16,9.5C16,5.91,13.09,3,9.5,3S3,5.91,3,9.5C3,13.09,5.91,16,9.5,16 c1.41,0,2.7-0.47,3.77-1.24L19,20.49L20.49,19z M5,9.5C5,7.01,7.01,5,9.5,5S14,7.01,14,9.5S11.99,14,9.5,14S5,11.99,5,9.5z" />
    </svg>
  </Button>
{/snippet}

{#snippet leadingContent()}
  {#if position === "leading"}
    {@render searchButton()}
  {/if}
  {@render leading?.()}
{/snippet}

{#snippet trailingContent()}
  {@render trailing?.()}
  {#if position === "trailing"}
    {@render searchButton()}
  {/if}
{/snippet}

<search
  bind:this={root}
  class={["wcag-ui-searchbox", className]}
  data-button-position={position}
  data-shape={shape}
>
  <div class="wcag-ui-searchbox__row">
    <div class="wcag-ui-searchbox__field" style:--wcag-ui-textfield-icon-size={iconSize}>
      <Textfield
        enterkeyhint="search"
        autocomplete="off"
        {...restProps}
        type="search"
        {label}
        {hideLabel}
        {labelPosition}
        {size}
        {variant}
        {shape}
        {disabled}
        bind:value={() => value, (next) => (value = String(next ?? ""))}
        bind:ref
        leading={position === "leading" || leading ? leadingContent : undefined}
        trailing={position === "trailing" || trailing ? trailingContent : undefined}
        oninput={handleInput}
        onkeydown={handleKeydown}
      />
    </div>

    {#if position === "attached"}
      {@render searchButton()}
    {/if}
  </div>

  <div class="wcag-ui-searchbox__status" aria-live="polite" aria-atomic="true">{status}</div>

  {#if results}
    <div class="wcag-ui-searchbox__results">
      {@render results()}
    </div>
  {/if}
</search>

<style>
  .wcag-ui-searchbox {
    position: relative;
    display: grid;
    gap: .5rem;
  }

  /* The textfield has no support text here, so the bottom of the field and the
     bottom of the textfield are the same line, whether the label is above the
     field, beside it, or inside it. */
  .wcag-ui-searchbox__row {
    display: flex;
    align-items: flex-end;
  }

  .wcag-ui-searchbox__field {
    flex: 1 1 auto;
    min-width: 0;
  }

  /* Attached: square off the field's end edge where the button meets it. */
  .wcag-ui-searchbox[data-button-position="attached"] .wcag-ui-searchbox__field :global(.wcag-ui-textfield__input) {
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }

  /* The default field is less rounded than the default button, so the button's
     outer corners are brought down to match. The other shapes already agree. */
  .wcag-ui-searchbox[data-button-position="attached"][data-shape="default"] :global(.wcag-ui-searchbox__submit) {
    border-start-end-radius: .25rem;
    border-end-end-radius: .25rem;
  }

  .wcag-ui-searchbox :global(.wcag-ui-searchbox__icon) {
    width: 1.25rem;
    height: 1.25rem;
    fill: currentcolor;
  }

  /* Always hidden, so it is styled directly instead of through a modifier. */
  .wcag-ui-searchbox__status {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }
</style>
