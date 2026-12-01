<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import type { ChoiceSize } from "./choice.types";
  import { getSwatchGroupContext } from "./swatch-group-context";

  export type Props = Omit<HTMLInputAttributes, "size" | "type" | "group" | "value" | "checked" | "color"> & {
    /** What `group` becomes when this swatch is chosen. */
    value?: string | number;
    /**
     * Swatches that share a bound `group` are one set: `<Swatch bind:group={choice} value="a" />`.
     * Inside a SwatchGroup, bind the group's `value` instead.
     */
    group?: string | number;
    /** Any CSS color: "#e4e0d9", "rgb(0 0 0)", "var(--brand)". */
    color: string;
    /**
     * The swatch's name: "White", "Warm grey". The color alone is not a name. It is read aloud,
     * and also set as the tooltip, but it is not shown on the page.
     */
    label: string;
    size?: ChoiceSize;
    error?: boolean;
  };

  const generatedId = $props.id();

  let {
    value,
    group = $bindable(),
    color,
    label,
    size,
    error,
    id: idProp,
    class: className,
    disabled,
    required,
    name,
    onchange,
    ...restProps
  }: Props = $props();

  const parent = getSwatchGroupContext();

  const id = $derived(idProp ?? generatedId);

  const resolvedSize = $derived(size ?? parent?.size ?? "md");
  const invalid = $derived(error ?? parent?.invalid ?? false);

  // With a group (a SwatchGroup, or a bound `group`) the swatch is controlled.
  // Without one it stays a native radio and the browser tracks the set by `name`.
  const controlled = $derived(parent !== undefined || group !== undefined);
  const checked = $derived(parent ? parent.value === value : group === value);

  function handleChange(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    if (parent) parent.select(value);
    else group = value;
    onchange?.(event);
  }
</script>

<!--
  The input fills the swatch, invisible, so a click anywhere on it hits a real radio. The label wraps it,
  so the visually hidden text is the radio's name.
-->
<label
  class={["wcag-ui-swatch", resolvedSize !== "md" && `wcag-ui-swatch--size-${resolvedSize}`, className]}
  title={label}
>
  <input
    {id}
    class="wcag-ui-swatch__input"
    type="radio"
    {value}
    name={name ?? parent?.name}
    disabled={disabled ?? parent?.disabled}
    required={required ?? (parent?.required || undefined)}
    data-invalid={invalid || undefined}
    {...restProps}
    {...(controlled ? { checked } : {})}
    onchange={handleChange}
  />
  <span class="wcag-ui-swatch__fill" style:--wcag-ui-swatch-color={color} aria-hidden="true"></span>
  <span class="wcag-ui-swatch__label">{label}</span>
</label>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-swatch-size: 2.5rem;
    /* 3.1:1 on white. The pale grey that suits a white swatch best is 1.6:1, too faint to see the edge. */
    --wcag-ui-swatch-border-color: #8e919b;
    --wcag-ui-swatch-border-width: 2px;
    --wcag-ui-swatch-hover-border-color: #5d5d66;

    /* The selected ring, drawn outside the swatch with a gap of clear space between */
    --wcag-ui-swatch-ring-color: #2a508f;
    --wcag-ui-swatch-ring-width: 3px;
    --wcag-ui-swatch-ring-gap: 2px;

    --wcag-ui-swatch-focus-color: var(--wcag-ui-focus-color, #007acc);
    --wcag-ui-swatch-focus-width: 2px;
    --wcag-ui-swatch-focus-gap: 2px;
    --wcag-ui-swatch-error-color: var(--wcag-ui-error-color, #cb2a2f);
    --wcag-ui-swatch-disabled-opacity: .45;

    --wcag-ui-swatch-transition-duration: .15s;
  }

  /* ── Base ── */
  .wcag-ui-swatch {
    position: relative;
    display: inline-flex;
    flex: none;
    width: var(--wcag-ui-swatch-size);
    height: var(--wcag-ui-swatch-size);
    cursor: pointer;
  }

  /* ── Elements ── */
  .wcag-ui-swatch__input {
    position: absolute;
    inset: 0;
    z-index: 1;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    appearance: none;
    border-radius: 50%;
    opacity: 0;
    cursor: inherit;
  }

  .wcag-ui-swatch__fill {
    position: relative;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    border: var(--wcag-ui-swatch-border-width) solid var(--wcag-ui-swatch-border-color);
    border-radius: 50%;
    background-color: var(--wcag-ui-swatch-color);
    transition: border-color var(--wcag-ui-swatch-transition-duration) ease;
  }

  /* The selected ring. A shape, not just a color, so it reads without seeing blue. */
  .wcag-ui-swatch__fill::after {
    content: "";
    position: absolute;
    inset: calc(-1 * (var(--wcag-ui-swatch-ring-gap) + var(--wcag-ui-swatch-ring-width) + var(--wcag-ui-swatch-border-width)));
    box-sizing: border-box;
    border: var(--wcag-ui-swatch-ring-width) solid var(--wcag-ui-swatch-ring-color);
    border-radius: 50%;
    opacity: 0;
    transition: opacity var(--wcag-ui-swatch-transition-duration) ease;
  }

  .wcag-ui-swatch__label {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* ── Sizes ── */
  .wcag-ui-swatch--size-xs {
    --wcag-ui-swatch-size: 1.5rem;
    --wcag-ui-swatch-ring-width: 2px;
    --wcag-ui-swatch-ring-gap: 1px;
  }

  .wcag-ui-swatch--size-sm {
    --wcag-ui-swatch-size: 2rem;
  }

  .wcag-ui-swatch--size-lg {
    --wcag-ui-swatch-size: 3rem;
  }

  .wcag-ui-swatch--size-xl {
    --wcag-ui-swatch-size: 3.5rem;
    --wcag-ui-swatch-ring-width: 4px;
  }

  /* ── States ── */
  .wcag-ui-swatch__input:hover:not(:disabled) + .wcag-ui-swatch__fill {
    border-color: var(--wcag-ui-swatch-hover-border-color);
  }

  .wcag-ui-swatch__input:checked + .wcag-ui-swatch__fill::after {
    opacity: 1;
  }

  /* Outside the ring when the swatch is selected, so the focus ring never hides the selection */
  .wcag-ui-swatch__input:focus-visible + .wcag-ui-swatch__fill {
    outline: var(--wcag-ui-swatch-focus-width) solid var(--wcag-ui-swatch-focus-color);
    outline-offset: var(--wcag-ui-swatch-focus-gap);
  }

  .wcag-ui-swatch__input:checked:focus-visible + .wcag-ui-swatch__fill {
    outline-offset: calc(var(--wcag-ui-swatch-focus-gap) + var(--wcag-ui-swatch-ring-gap) + var(--wcag-ui-swatch-ring-width) + var(--wcag-ui-swatch-border-width));
  }

  .wcag-ui-swatch__input[data-invalid]:not(:checked) + .wcag-ui-swatch__fill {
    border-color: var(--wcag-ui-swatch-error-color);
  }

  .wcag-ui-swatch__input:disabled {
    cursor: not-allowed;
  }

  .wcag-ui-swatch__input:disabled + .wcag-ui-swatch__fill {
    opacity: var(--wcag-ui-swatch-disabled-opacity);
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-swatch__fill,
    .wcag-ui-swatch__fill::after {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    /* The fill is the content, so it keeps its color. The edge and the ring use system colors. */
    .wcag-ui-swatch__fill {
      forced-color-adjust: none;
      border-color: ButtonText;
    }

    .wcag-ui-swatch__fill::after {
      border-color: Highlight;
    }

    .wcag-ui-swatch__input:focus-visible + .wcag-ui-swatch__fill {
      outline-color: ButtonText;
    }

    .wcag-ui-swatch__input:disabled + .wcag-ui-swatch__fill {
      border-color: GrayText;
    }
  }
</style>
