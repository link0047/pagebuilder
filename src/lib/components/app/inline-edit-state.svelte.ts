import { tick, untrack } from "svelte";

type InlineEditStateOptions = {
  /** Base for the generated element ids. Pass the component's `$props.id()`. */
  id: string;
  getValue: () => string | undefined | null;
  setValue: (value: string) => void;
  getEditMode: () => boolean;
  setEditMode: (editMode: boolean) => void;
  /** Called once per edit, and only when the value actually changed. */
  oncommit?: (value: string) => void;
};

export class InlineEditState {
  // Ids come from `$props.id()` so they match between server and client
  // renders and don't need a secure context (unlike crypto.randomUUID).
  readonly textId: string;
  readonly descriptionId: string;
  readonly liveRegionId: string;

  // Refs. The components set these with `bind:this` and `bind:ref`.
  inputRef: HTMLInputElement | undefined = $state();
  buttonRef: HTMLButtonElement | undefined = $state();

  isEditing: boolean = $state(false);
  announcement: string = $state("");

  /**
   * What the input shows while editing. The real value is only written on
   * commit, so typing never mutates the page tree and Escape has nothing to undo.
   */
  draft: string = $state("");

  #snapshot = "";
  #opts: InlineEditStateOptions;

  constructor(opts: InlineEditStateOptions) {
    this.#opts = opts;
    this.textId = `${opts.id}-text`;
    this.descriptionId = `${opts.id}-description`;
    this.liveRegionId = `${opts.id}-live`;

    $effect(() => {
      // Only react to the editMode prop edge.
      const editMode = opts.getEditMode();
      // startEditing reads and writes state, so keep it untracked. Otherwise
      // this effect re-runs (and re-selects the input) on every change.
      untrack(() => {
        if (editMode && !this.isEditing) {
          this.startEditing();
        }
      });
    });
  }

  get descriptionText(): string {
    return this.isEditing ? "Press Enter to confirm, Escape to cancel" : "Press to edit";
  }

  handleBlur = () => {
    // Blur means focus is already going somewhere else (Tab, a click).
    // Don't pull it back to the button.
    this.commitEdit(false);
  };

  handleKeydown = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault();
      this.commitEdit();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      this.cancelEdit();
    }
  };

  handlePointerdown = (event: PointerEvent) => {
    if (this.isEditing) return;

    if (event.pointerType !== "") {
      event.preventDefault();
      this.startEditing();
    }
  };

  handleClick = (event: MouseEvent) => {
    if (!this.isEditing && (event.detail === 0 || (event as PointerEvent).pointerType === "")) {
      this.startEditing();
    }
  };

  startEditing = async () => {
    if (this.isEditing) return;

    this.#snapshot = this.#opts.getValue() ?? "";
    this.draft = this.#snapshot;
    this.isEditing = true;
    await tick();
    this.inputRef?.focus();
    this.inputRef?.select();
  };

  cancelEdit = () => {
    if (!this.isEditing) return;
    // Leave edit mode first. The blur caused by focusing the button below then
    // reaches commitEdit, which sees `isEditing` is false and does nothing.
    this.isEditing = false;
    this.#opts.setEditMode(false);
    this.announcement = "Edit cancelled";
    this.buttonRef?.focus();
  };

  commitEdit = (restoreFocus = true) => {
    if (!this.isEditing) return;
    // Same ordering as cancelEdit: focus() below blurs the input.
    this.isEditing = false;
    this.#opts.setEditMode(false);

    // An empty label is not allowed, so fall back to what it was.
    const next = this.draft.trim() || this.#snapshot;
    const changed = next !== this.#snapshot;

    if (changed) {
      this.#opts.setValue(next);
      this.#opts.oncommit?.(next);
    }

    this.announcement = changed ? `Label updated to ${next}` : "No changes";
    if (restoreFocus) this.buttonRef?.focus();
  };
}
