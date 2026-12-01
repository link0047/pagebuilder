<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLFieldsetAttributes } from "svelte/elements";
  import type { ChoiceColor, ChoiceSize } from "./choice.types";
  import { setSegmentedContext, type SegmentedShape, type SegmentedVariant } from "./segmented-context";

  export type Props = Omit<HTMLFieldsetAttributes, "children"> & {
    /** SegmentedButtons. */
    children?: Snippet;
    /** The control's name: the legend, and so what a screen reader announces before each segment. */
    label: string;
    /** Keep the label for assistive tech but hide it visually. */
    hideLabel?: boolean;
    /**
     * The chosen segment's `value`, or with `multiple` the array of chosen values.
     * Nothing is chosen until this is set.
     */
    value?: string | string[];
    /** Allow several segments at once. Renders checkboxes instead of radios. */
    multiple?: boolean;
    /** Shared by the segments, and what a form submits the value under. Generated when omitted. */
    name?: string;
    variant?: SegmentedVariant;
    size?: ChoiceSize;
    /** Styles the selected segments. */
    color?: ChoiceColor;
    /** Unselected segments take a faint tint of `color` instead of grey. */
    tintUnselected?: boolean;
    /** `default` is a pill when outlined and rounded when filled. */
    shape?: SegmentedShape;
    /** Single-select only: a segment must be chosen before a form submits. */
    required?: boolean;
  };

  const generatedId = $props.id();

  let {
    children,
    label,
    hideLabel = false,
    value = $bindable(),
    multiple = false,
    name,
    variant = "filled",
    size = "md",
    color = "default",
    tintUnselected = false,
    shape = "default",
    disabled = false,
    required = false,
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const id = $derived(idProp ?? `wcag-ui-segmented-${generatedId}`);
  const selected = $derived(
    multiple ? (Array.isArray(value) ? value : value === undefined ? [] : [value]) : Array.isArray(value) ? value[0] : value,
  );

  setSegmentedContext({
    get name() { return name ?? `${id}-name`; },
    get multiple() { return multiple; },
    get variant() { return variant; },
    get size() { return size; },
    get color() { return color; },
    get shape() { return shape; },
    get disabled() { return !!disabled; },
    get required() { return required && !multiple; },
    isSelected(next) {
      return Array.isArray(selected) ? selected.includes(next) : selected === next;
    },
    toggle(next) {
      if (!Array.isArray(selected)) {
        value = next;
      } else {
        value = selected.includes(next) ? selected.filter((item) => item !== next) : [...selected, next];
      }
    },
  });
</script>

<fieldset
  {...restProps}
  {id}
  {disabled}
  role={multiple ? undefined : "radiogroup"}
  class={[
    "wcag-ui-segmented",
    `wcag-ui-segmented--${variant}`,
    color !== "default" && `wcag-ui-segmented--${color}`,
    size !== "md" && `wcag-ui-segmented--size-${size}`,
    shape !== "default" && `wcag-ui-segmented--shape-${shape}`,
    tintUnselected && "wcag-ui-segmented--tinted",
    className,
  ]}
>
  <legend class={["wcag-ui-segmented__label", hideLabel && "wcag-ui-segmented__label--hidden"]}>
    {label}
    {#if required && !multiple}
      <span class="wcag-ui-segmented__required" aria-hidden="true">*</span>
    {/if}
  </legend>

  <div class="wcag-ui-segmented__track">
    {@render children?.()}
  </div>
</fieldset>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-segmented-font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
    --wcag-ui-segmented-label-color: #212121;
    --wcag-ui-segmented-label-font-size: .875rem;
    --wcag-ui-segmented-required-color: var(--wcag-ui-error-text-color, #b22327);

    --wcag-ui-segmented-height: 2.5rem;
    --wcag-ui-segmented-font-size: .875rem;
    --wcag-ui-segmented-font-weight: 500;
    --wcag-ui-segmented-padding-inline: 1rem;
    --wcag-ui-segmented-radius: 0;
    --wcag-ui-segmented-border-width: 1px;
    --wcag-ui-segmented-track-padding: .25rem;
    /* Space between segments. The outlined variant also draws a divider between segments; set
       --wcag-ui-segmented-divider-width: 0 with a gap so no stray line is left in it. The filled variant
       starts at 2px. */
    --wcag-ui-segmented-gap: 0;

    --wcag-ui-segmented-transition-duration: .2s;
    --wcag-ui-segmented-focus-width: 2px;
  }

  /* ── Base ── */
  .wcag-ui-segmented {
    /* Per-instance tokens; the colors section overrides the accent ones */
    --wcag-ui-segmented-accent-border: #7a757f;
    --wcag-ui-segmented-accent-bg-color: #e6e6ea;
    --wcag-ui-segmented-accent-text: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-segmented-focus-color: var(--wcag-ui-focus-color, #007acc);

    --wcag-ui-segmented-border-color: #7a757f;
    --wcag-ui-segmented-text-color: #1d1b20;
    --wcag-ui-segmented-track-color: #f1f2f4;
    --wcag-ui-segmented-selected-bg-color: var(--wcag-ui-segmented-accent-bg-color);
    --wcag-ui-segmented-selected-text: var(--wcag-ui-segmented-accent-text);
    --wcag-ui-segmented-disabled-text-color: #909090;

    display: inline-grid;
    gap: .25rem;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
    font-family: var(--wcag-ui-segmented-font-family);
  }

  /* ── Elements ── */
  .wcag-ui-segmented__label {
    padding: 0;
    margin-block-end: .25rem;
    font-size: var(--wcag-ui-segmented-label-font-size);
    line-height: 1.4;
    color: var(--wcag-ui-segmented-label-color);
  }

  .wcag-ui-segmented__required {
    margin-inline-start: .125rem;
    color: var(--wcag-ui-segmented-required-color);
  }

  .wcag-ui-segmented__track {
    display: inline-flex;
    align-items: stretch;
    justify-self: start;
    gap: var(--wcag-ui-segmented-gap);
    max-width: 100%;
    box-sizing: border-box;
    border-radius: var(--wcag-ui-segmented-radius);
  }

  /* ── Variants ── */
  .wcag-ui-segmented--filled {
    /* Filled segments draw no divider, so a small gap keeps the selected one from touching its neighbours. */
    --wcag-ui-segmented-gap: 2px;
    --wcag-ui-segmented-radius: .75rem;
    --wcag-ui-segmented-text-color: #4b4b4b;
    --wcag-ui-segmented-selected-bg-color: #fff;
    --wcag-ui-segmented-selected-text: #1a1a1a;
  }

  .wcag-ui-segmented--filled .wcag-ui-segmented__track {
    padding: var(--wcag-ui-segmented-track-padding);
    background: var(--wcag-ui-segmented-track-color);
  }

  .wcag-ui-segmented--outlined {
    --wcag-ui-segmented-radius: 999px;
  }

  .wcag-ui-segmented--outlined .wcag-ui-segmented__track {
    overflow: hidden;
    border: var(--wcag-ui-segmented-border-width) solid var(--wcag-ui-segmented-border-color);
  }

  /* ── Colors ── */
  /* `color` styles the selected segments. A filled control keeps a white chip until it has a color. */
  .wcag-ui-segmented--primary {
    --wcag-ui-segmented-accent-border: #5079bd;
    --wcag-ui-segmented-accent-bg-color: #dce6f7;
    --wcag-ui-segmented-accent-text: #1f3f73;
    --wcag-ui-segmented-focus-color: #5077b5;
  }

  .wcag-ui-segmented--secondary {
    --wcag-ui-segmented-accent-border: #a8a8a8;
    --wcag-ui-segmented-accent-bg-color: #e8e8ea;
    --wcag-ui-segmented-accent-text: #4d4d50;
    --wcag-ui-segmented-focus-color: #777779;
  }

  .wcag-ui-segmented--success {
    --wcag-ui-segmented-accent-border: #008a00;
    --wcag-ui-segmented-accent-bg-color: #d9f0d9;
    --wcag-ui-segmented-accent-text: #065506;
    --wcag-ui-segmented-focus-color: #00a700;
  }

  .wcag-ui-segmented--warning {
    --wcag-ui-segmented-accent-border: #d98c00;
    --wcag-ui-segmented-accent-bg-color: #ffefc7;
    --wcag-ui-segmented-accent-text: #6b4300;
    --wcag-ui-segmented-focus-color: #d98c00;
  }

  .wcag-ui-segmented--danger {
    --wcag-ui-segmented-accent-border: #cb2a2f;
    --wcag-ui-segmented-accent-bg-color: #fbdcdd;
    --wcag-ui-segmented-accent-text: #8f1a1e;
    --wcag-ui-segmented-focus-color: #f76469;
  }

  .wcag-ui-segmented--info {
    --wcag-ui-segmented-accent-border: #0062d1;
    --wcag-ui-segmented-accent-bg-color: #d8e8fb;
    --wcag-ui-segmented-accent-text: #0b4a96;
    --wcag-ui-segmented-focus-color: #4a98ff;
  }

  /* Colored filled controls: the chip takes the accent, not white */
  .wcag-ui-segmented--filled.wcag-ui-segmented--primary,
  .wcag-ui-segmented--filled.wcag-ui-segmented--secondary,
  .wcag-ui-segmented--filled.wcag-ui-segmented--success,
  .wcag-ui-segmented--filled.wcag-ui-segmented--warning,
  .wcag-ui-segmented--filled.wcag-ui-segmented--danger,
  .wcag-ui-segmented--filled.wcag-ui-segmented--info {
    --wcag-ui-segmented-selected-bg-color: var(--wcag-ui-segmented-accent-bg-color);
    --wcag-ui-segmented-selected-text: var(--wcag-ui-segmented-accent-text);
  }

  /* Tinted: unselected segments borrow the color too, faintly */
  .wcag-ui-segmented--tinted.wcag-ui-segmented--outlined {
    --wcag-ui-segmented-border-color: var(--wcag-ui-segmented-accent-border);
    --wcag-ui-segmented-text-color: var(--wcag-ui-segmented-accent-text);
  }

  .wcag-ui-segmented--tinted.wcag-ui-segmented--filled {
    --wcag-ui-segmented-track-color: color-mix(in srgb, var(--wcag-ui-segmented-accent-bg-color) 55%, #e0e0e0);
    --wcag-ui-segmented-text-color: color-mix(in srgb, var(--wcag-ui-segmented-accent-text) 80%, #4b4b4b);
  }

  /* ── Sizes ── */
  .wcag-ui-segmented--size-xs {
    --wcag-ui-segmented-height: 1.5rem;
    --wcag-ui-segmented-font-size: .75rem;
    --wcag-ui-segmented-padding-inline: .5rem;
  }

  .wcag-ui-segmented--size-sm {
    --wcag-ui-segmented-height: 2rem;
    --wcag-ui-segmented-font-size: .8125rem;
    --wcag-ui-segmented-padding-inline: .75rem;
  }

  .wcag-ui-segmented--size-lg {
    --wcag-ui-segmented-height: 3rem;
    --wcag-ui-segmented-font-size: 1rem;
    --wcag-ui-segmented-padding-inline: 1.25rem;
  }

  .wcag-ui-segmented--size-xl {
    --wcag-ui-segmented-height: 3.5rem;
    --wcag-ui-segmented-font-size: 1.125rem;
    --wcag-ui-segmented-padding-inline: 1.5rem;
  }

  /* ── Shapes ── */
  .wcag-ui-segmented--shape-square {
    --wcag-ui-segmented-radius: 0;
  }

  .wcag-ui-segmented--shape-pill {
    --wcag-ui-segmented-radius: 999px;
  }

  /* ── Accessibility ── */
  /* Visually hidden, still announced */
  .wcag-ui-segmented__label--hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    .wcag-ui-segmented,
    .wcag-ui-segmented--tinted {
      --wcag-ui-segmented-border-color: ButtonBorder;
    }

    .wcag-ui-segmented__label {
      color: CanvasText;
    }

    .wcag-ui-segmented--filled .wcag-ui-segmented__track,
    .wcag-ui-segmented--outlined .wcag-ui-segmented__track {
      background: Canvas;
      border: 1px solid ButtonBorder;
    }
  }
</style>
