<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import Icon from "./Icon.svelte";

  type Variant = "neutral" | "info";
  type Size = "sm" | "md" | "lg";
  /** Long names are still accepted and mapped to sm / md / lg. */
  type SizeAlias = "small" | "medium" | "large";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    variant?: Variant;
    size?: Size | SizeAlias;
    /** Show the icon column. Renders `icon` when given, otherwise the default info icon. */
    showIcon?: boolean;
    /** Replaces the default icon. Only shown when `showIcon` is true. */
    icon?: Snippet;
    children?: Snippet;
  };

  const sizeAliases: Record<SizeAlias, Size> = { small: "sm", medium: "md", large: "lg" };

  let {
    children,
    variant = "neutral",
    size = "md",
    showIcon = false,
    icon,
    class: className,
    ...restProps
  }: Props = $props();

  const resolvedSize = $derived<Size>(size in sizeAliases ? sizeAliases[size as SizeAlias] : (size as Size));
</script>

<div
  role="note"
  {...restProps}
  class={[
    "wcag-ui-note",
    variant !== "neutral" && `wcag-ui-note--${variant}`,
    resolvedSize !== "md" && `wcag-ui-note--size-${resolvedSize}`,
    showIcon && "wcag-ui-note--has-icon",
    className,
  ]}
>
  {#if showIcon}
    <div class="wcag-ui-note__icon" aria-hidden="true">
      {#if icon}
        {@render icon()}
      {:else}
        <Icon size="1rem">
          <path d="M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z"/>
        </Icon>
      {/if}
    </div>
  {/if}
  <div class="wcag-ui-note__message">
    {@render children?.()}
  </div>
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-note-bg-color: #f6f6f6;
    --wcag-ui-note-border-color: #989898;
    --wcag-ui-note-color: #111;
    --wcag-ui-note-padding: .5rem;
    --wcag-ui-note-font-size: .8125rem;
    --wcag-ui-note-gap: .5rem;
  }

  /* ── Base ── */
  .wcag-ui-note {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: "message";
    padding: var(--wcag-ui-note-padding);
    color: var(--wcag-ui-note-color);
    box-sizing: border-box;
    background-color: var(--wcag-ui-note-bg-color);
    border: 1px solid var(--wcag-ui-note-border-color);
    border-radius: .5rem;
  }

  /* ── Elements ── */
  .wcag-ui-note__icon {
    grid-area: icon;
  }

  .wcag-ui-note__message {
    grid-area: message;
    font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
    font-size: var(--wcag-ui-note-font-size);
    line-height: 1.2;
  }

  /* ── Variants ── */
  .wcag-ui-note--info {
    --wcag-ui-note-bg-color: #ecfaff;
    --wcag-ui-note-border-color: #0062d1;
    --wcag-ui-note-color: #0853a0;
  }

  /* ── Sizes ── */
  .wcag-ui-note--size-sm {
    --wcag-ui-note-padding: .375rem;
    --wcag-ui-note-font-size: .75rem;
  }

  .wcag-ui-note--size-lg {
    --wcag-ui-note-padding: .75rem;
    --wcag-ui-note-font-size: .875rem;
  }

  /* ── Layouts ── */
  /* The icon column and its gap exist only when there is an icon */
  .wcag-ui-note--has-icon {
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas: "icon message";
    column-gap: var(--wcag-ui-note-gap);
  }
</style>
