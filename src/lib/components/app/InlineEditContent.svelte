<script lang="ts">
  import type { InlineEditState } from "./inline-edit-state.svelte";

  type Props = {
    editor: InlineEditState;
    /** The committed value shown while not editing. */
    value?: string | null;
  };

  let { editor, value }: Props = $props();
</script>

<span class="wcag-ui-inline-edit" data-editing={editor.isEditing || undefined}>
  <!-- Also sizes the button: it shows the draft while editing so the button grows with the text. -->
  <span
    class="wcag-ui-inline-edit__text"
    id={editor.textId}
    aria-hidden={editor.isEditing || undefined}
  >
    {editor.isEditing ? editor.draft : (value ?? "")}
  </span>
  <input
    bind:this={editor.inputRef}
    bind:value={editor.draft}
    type="text"
    class="wcag-ui-inline-edit__input"
    aria-labelledby={editor.textId}
    aria-hidden={editor.isEditing ? undefined : true}
    tabindex={editor.isEditing ? 0 : -1}
    onkeydown={editor.handleKeydown}
    onblur={editor.handleBlur}
  />
</span>

<style>
  :root {
    --wcag-ui-inline-edit-border-radius: 0.125rem;
    --wcag-ui-inline-edit-outline-width: 2px;
    --wcag-ui-inline-edit-outline-offset: 2px;
    --wcag-ui-inline-edit-focus-color: var(--wcag-ui-focus-color, #007acc);
  }

  .wcag-ui-inline-edit__text {
    font-size: inherit;
  }

  .wcag-ui-inline-edit__input {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0;
    z-index: -1;
    border: none;
    border-radius: var(--wcag-ui-inline-edit-border-radius);
    outline: var(--wcag-ui-inline-edit-outline-width) solid currentcolor;
    outline-offset: var(--wcag-ui-inline-edit-outline-offset);
    color: inherit;
    font-family: inherit;
    font-size: inherit;
    font-weight: inherit;
    text-align: inherit;
    padding: 0;
    margin: 0;
  }

  [data-editing] .wcag-ui-inline-edit__text {
    opacity: 0;
  }

  [data-editing] .wcag-ui-inline-edit__input {
    opacity: 1;
    pointer-events: unset;
    z-index: 1;
  }

  [data-editing] .wcag-ui-inline-edit__input:focus {
    outline-color: var(--wcag-ui-inline-edit-focus-color);
  }
</style>
