<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";

  type Variant = "filled" | "outlined";
  type Size = "sm" | "md" | "lg";
  type Severity = "info" | "success" | "warning" | "error";
  type Title = string | Snippet;

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> & {
    variant?: Variant;
    size?: Size;
    severity?: Severity;
    title?: Title;
    dismissible?: boolean;
    /** Accessible name of the dismiss button. */
    dismissLabel?: string;
    dismissAfter?: number;
    onDismiss?: () => void;
    showIcon?: boolean;
    icon?: Snippet;
    children?: Snippet;
    actions?: Snippet<[{ dismiss: () => void }]>;
  };

  let {
    severity = "info",
    variant = "filled",
    title,
    size = "md",
    dismissible = false,
    dismissLabel = "Dismiss alert",
    dismissAfter,
    onDismiss,
    showIcon = true,
    icon,
    children,
    actions,
    class: className,
    ...restProps
  }: Props = $props();

  let dismissed = $state(false);
  let paused = $state(false);
  let remaining = $derived(dismissAfter ? dismissAfter * 1000 : 0);
  let startTime: number | null = null;
  let autoDismissTimer: ReturnType<typeof setTimeout> | null = null;

  const icons = {
    info: "M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22A10,10 0 0,1 2,12A10,10 0 0,1 12,2M11,6.5V9.5H13V6.5H11M11,11V17H13V11H11Z",
    success: "M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22A10,10 0 0,1 2,12A10,10 0 0,1 12,2M11,16.5L18,9.5L16.59,8.09L11,13.67L7.91,10.59L6.5,12L11,16.5Z",
    warning: "M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16",
    error: "M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22A10,10 0 0,1 2,12A10,10 0 0,1 12,2M12,7A1,1 0 0,0 11,8V13A1,1 0 0,0 12,14A1,1 0 0,0 13,13V8A1,1 0 0,0 12,7M12,17.5A1.5,1.5 0 0,0 10.5,16A1.5,1.5 0 0,0 12,14.5A1.5,1.5 0 0,0 13.5,16A1.5,1.5 0 0,0 12,17.5Z"
  };
  const iconPath = $derived(icons[severity]);
  const ariaRole = $derived(severity === "error" || severity === "warning" ? "alert" : "status");

  function handleDismiss() {
    dismissed = true;

    if (autoDismissTimer) {
      clearTimeout(autoDismissTimer);
    }

    onDismiss?.();
  }

  function handlePause() {
    if (startTime !== null) {
      remaining = remaining - (Date.now() - startTime);
      startTime = null;
    }
    paused = true;
  }

  function handlePointerLeave({ currentTarget }: PointerEvent) {
    if (!(currentTarget instanceof HTMLElement)) return;
    if (!currentTarget.contains(document.activeElement)) {
      paused = false;
    }
  }

  function handleFocusOut({ currentTarget }: FocusEvent) {
    if (!(currentTarget instanceof HTMLElement)) return;
    if (!currentTarget.matches(":hover")) {
      paused = false;
    }
  }

  $effect(() => {
    if (dismissAfter && !dismissed && !paused) {
      startTime = Date.now();
      autoDismissTimer = setTimeout(handleDismiss, remaining);
    }
    return () => {
      if (autoDismissTimer) clearTimeout(autoDismissTimer);
    };
  });
</script>

{#if !dismissed}
  <div
    {...restProps}
    class={[
      "wcag-ui-alert",
      `wcag-ui-alert--severity-${severity}`,
      variant === "outlined" && "wcag-ui-alert--outlined",
      size !== "md" && `wcag-ui-alert--size-${size}`,
      className,
    ]}
    role={ariaRole}
    aria-atomic="true"
    onpointerenter={dismissAfter ? handlePause : undefined}
    onpointerleave={dismissAfter ? handlePointerLeave : undefined}
    onfocusin={dismissAfter ? handlePause : undefined}
    onfocusout={dismissAfter ? handleFocusOut : undefined}
  >
    {#if showIcon}
      <div class="wcag-ui-alert__icon" aria-hidden="true">
        {#if icon}
          {@render icon()}
        {:else}
          <Icon>
            <path d={iconPath} />
          </Icon>
        {/if}
      </div>
    {/if}
    <div class="wcag-ui-alert__content">
      {#if title}
        <strong class="wcag-ui-alert__title">
          {#if typeof title === "string"}
            {title}
          {:else}
            {@render title()}
          {/if}
        </strong>
      {/if}
      {#if children}
        <div class="wcag-ui-alert__description">
          {@render children()}
        </div>
      {/if}
    </div>
    {#if actions || dismissible}
      <div class="wcag-ui-alert__controls">
        {@render actions?.({ dismiss: handleDismiss })}
        {#if dismissible}
          <Button
            variant="ghost"
            shape="circle"
            onclick={handleDismiss}
            aria-label={dismissLabel}
          >
            <Icon>
              <path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z" />
            </Icon>
          </Button>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-alert-bg-color: #ecfaff;
    --wcag-ui-alert-border-color: #0062d1;
    --wcag-ui-alert-color: #0853a0;
    --wcag-ui-alert-padding-block: .75rem;
    --wcag-ui-alert-padding-inline: 1rem;
    --wcag-ui-alert-gap: .75rem;
    --wcag-ui-alert-font-size: .875rem;
    --wcag-ui-alert-icon-size: 1.5rem;
  }

  /* ── Base ── */
  .wcag-ui-alert {
    box-sizing: border-box;
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--wcag-ui-alert-gap);
    padding-block: var(--wcag-ui-alert-padding-block);
    padding-inline: var(--wcag-ui-alert-padding-inline);
    background-color: var(--wcag-ui-alert-bg-color);
    color: var(--wcag-ui-alert-color);
    border: 1px solid var(--wcag-ui-alert-border-color);
    border-radius: .5rem;
    font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
  }

  /* ── Elements ── */
  .wcag-ui-alert__icon,
  .wcag-ui-alert__controls {
    flex-shrink: 0;
  }

  .wcag-ui-alert__icon {
    display: inline-flex;
    --wcag-ui-icon-width: var(--wcag-ui-alert-icon-size);
    --wcag-ui-icon-height: var(--wcag-ui-alert-icon-size);
  }

  .wcag-ui-alert__content {
    display: flex;
    flex-direction: column;
    gap: .25rem;
    flex: 1;
    font-size: var(--wcag-ui-alert-font-size);
  }

  .wcag-ui-alert__title {
    font-weight: 600;
  }

  .wcag-ui-alert__controls {
    display: flex;
    gap: .5rem;
    align-items: center;
  }

  /* ── Variants ── */
  /* A direct property, so the severity tokens below can't override it */
  .wcag-ui-alert--outlined {
    background-color: #fff;
  }

  /* ── Colors ── */
  .wcag-ui-alert--severity-success {
    --wcag-ui-alert-bg-color: #edf7ee;
    --wcag-ui-alert-border-color: #2e7d32;
    --wcag-ui-alert-color: #1b5e20;
  }

  .wcag-ui-alert--severity-warning {
    --wcag-ui-alert-bg-color: #fffbeb;
    --wcag-ui-alert-border-color: #b7791f;
    --wcag-ui-alert-color: #7a4f06;
  }

  .wcag-ui-alert--severity-error {
    --wcag-ui-alert-bg-color: #fdecee;
    --wcag-ui-alert-border-color: var(--wcag-ui-error-color, #cb2a2f);
    --wcag-ui-alert-color: #8a0019;
  }

  /* ── Sizes ── */
  .wcag-ui-alert--size-sm {
    --wcag-ui-alert-padding-block: .5rem;
    --wcag-ui-alert-padding-inline: .75rem;
    --wcag-ui-alert-gap: .5rem;
    --wcag-ui-alert-font-size: .8125rem;
    --wcag-ui-alert-icon-size: 1.25rem;
  }

  .wcag-ui-alert--size-lg {
    --wcag-ui-alert-padding-block: 1rem;
    --wcag-ui-alert-padding-inline: 1.25rem;
    --wcag-ui-alert-gap: 1rem;
    --wcag-ui-alert-font-size: 1rem;
    --wcag-ui-alert-icon-size: 1.75rem;
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    /* Backgrounds are removed; the border and icon carry the alert's shape */
    .wcag-ui-alert {
      border-color: CanvasText;
    }
  }
</style>
