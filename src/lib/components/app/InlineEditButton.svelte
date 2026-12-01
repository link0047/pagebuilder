<script lang="ts">
  import Button, { type Props as ButtonProps } from "#lib/components/wcag-ui/Button.svelte";
  import InlineEditContent from "./InlineEditContent.svelte";
  import InlineEditStatus from "./InlineEditStatus.svelte";
  import { InlineEditState } from "./inline-edit-state.svelte";

  type Props = Omit<ButtonProps, "children"> & {
    value?: string | undefined | null;
    editMode?: boolean;
    /** Called once per edit, and only when the value changed. */
    oncommit?: (value: string) => void;
  };

  const id = $props.id();

  let {
    value = $bindable(""),
    editMode = $bindable(false),
    oncommit,
    ...restProps
  }: Props = $props();

  const editor = new InlineEditState({
    id,
    getValue: () => value,
    setValue: (v) => (value = v),
    getEditMode: () => editMode,
    setEditMode: (v) => (editMode = v),
    oncommit: (v) => oncommit?.(v),
  });
</script>

<InlineEditStatus {editor} />

<!-- restProps first so it can't replace the editing wiring below. -->
<Button
  {...restProps}
  aria-describedby={editor.descriptionId}
  onpointerdown={editor.handlePointerdown}
  onclick={editor.handleClick}
  aria-disabled={editor.isEditing || undefined}
  bind:ref={editor.buttonRef}
>
  <InlineEditContent {editor} {value} />
</Button>
