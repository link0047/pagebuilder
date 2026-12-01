<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import type { Tone } from "./build-helpers";

  export type Props = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
    tone?: Tone;
    /** A small leading icon. */
    icon?: "lock";
    children: Snippet;
  };

  let { tone = "neutral", icon, class: className, children, ...restProps }: Props = $props();
</script>

<span {...restProps} class={["app-build-tag", `app-build-tag--${tone}`, className]}>
  {#if icon === "lock"}
    <svg class="app-build-tag__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
    </svg>
  {/if}
  <span>{@render children()}</span>
</span>

<style>
  /*
   * A quiet highlight for a value: "Up to date", "2 days overdue", "Samantha is editing".
   * The status chip is the loud element in a row, so this stays tinted and small.
   *
   * Public variables, so a dark theme can override them:
   *   --app-build-tag-surface          what the tag sits on (the tint is mixed into it)
   *   --app-build-tag-{tone}-tint      the tone's color
   *   --app-build-tag-{tone}-fg        the text color, dark enough for 4.5:1 on the tint
   */

  /* ── Variables ── */
  .app-build-tag {
    --app-build-tag-gap: .25rem;
    --app-build-tag-padding-block: .125rem;
    --app-build-tag-padding-inline: .5rem;
    --app-build-tag-border-radius: .375rem;
    --app-build-tag-font-size: .75rem;
    --app-build-tag-font-weight: 600;
    --app-build-tag-tint-strength: 16%;
    --app-build-tag-icon-size: .875em;

    /* Set per tone below */
    --_tint: var(--app-build-tag-neutral-tint, #66676a);
    --_fg: var(--app-build-tag-neutral-fg, #3a3b3e);
  }

  /* ── Base ── */
  .app-build-tag {
    display: inline-flex;
    align-items: center;
    gap: var(--app-build-tag-gap);
    padding-block: var(--app-build-tag-padding-block);
    padding-inline: var(--app-build-tag-padding-inline);
    border: 1px solid transparent;
    border-radius: var(--app-build-tag-border-radius);
    background: color-mix(in srgb, var(--_tint) var(--app-build-tag-tint-strength), var(--app-build-tag-surface, #fff));
    color: var(--_fg);
    font-size: var(--app-build-tag-font-size);
    font-weight: var(--app-build-tag-font-weight);
    line-height: 1.4;
    white-space: nowrap;
  }

  /* ── Elements ── */
  .app-build-tag__icon {
    flex: none;
    width: var(--app-build-tag-icon-size);
    height: var(--app-build-tag-icon-size);
    fill: currentColor;
  }

  /* ── Variants ── */
  .app-build-tag--success {
    --_tint: var(--app-build-tag-success-tint, #008a00);
    --_fg: var(--app-build-tag-success-fg, #005c00);
  }

  .app-build-tag--warning {
    --_tint: var(--app-build-tag-warning-tint, #ffb224);
    --_fg: var(--app-build-tag-warning-fg, #4c2100);
  }

  .app-build-tag--danger {
    --_tint: var(--app-build-tag-danger-tint, #cb2a2f);
    --_fg: var(--app-build-tag-danger-fg, #9c1a1f);
  }

  /* ── Accessibility ── */
  /* A tint is invisible in forced colors, so the border carries the shape. */
  @media (forced-colors: active) {
    .app-build-tag {
      border-color: CanvasText;
      background: Canvas;
      color: CanvasText;
    }
  }
</style>
