<script lang="ts">
  import SplitButton, { type Props as SplitButtonProps } from "../wcag-ui/SplitButton.svelte";
  import InlineEditContent from "./InlineEditContent.svelte";
  import InlineEditStatus from "./InlineEditStatus.svelte";
  import { InlineEditState } from "./inline-edit-state.svelte";

  // `menuItems` is already part of SplitButtonProps.
  type Props = Omit<SplitButtonProps, "children"> & {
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
<SplitButton
  {...restProps}
  aria-describedby={editor.descriptionId}
  onpointerdown={editor.handlePointerdown}
  onclick={editor.handleClick}
  menuHidden={editor.isEditing}
  aria-disabled={editor.isEditing || undefined}
  bind:ref={editor.buttonRef}
>
  <InlineEditContent {editor} {value} />
</SplitButton>
