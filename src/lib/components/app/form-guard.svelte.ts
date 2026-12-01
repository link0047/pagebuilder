import debounce from "#lib/utils/debounced.js";

/** The part of a SvelteKit remote form that the guard uses. */
export type GuardedForm = {
  validate: () => unknown;
  pending: number;
  fields: Record<string, { issues?: () => { message: string }[] | undefined }>;
};

/**
 * When a form shows its validation messages. They wait until the person leaves a field that has something in it,
 * or has tried to submit, and never show on the field being typed in.
 */
export function createFormGuard(form: GuardedForm) {
  let hasSubmitted = $state(false);
  let activeField = $state<string | null>(null);

  const revalidate = debounce(() => {
    if (hasSubmitted) form.validate();
  }, 300);

  return {
    /** Returns the message for a field, or undefined for none. */
    error(name: string): string | undefined {
      if (form.pending || activeField === name) return undefined;
      return form.fields[name]?.issues?.()?.[0]?.message;
    },
    onsubmit() {
      hasSubmitted = true;
      activeField = null;
      revalidate.cancel();
      form.validate();
    },
    oninput() {
      revalidate();
    },
    onfocusin({ target }: FocusEvent) {
      activeField = (target as HTMLInputElement).name;
    },
    onfocusout({ target }: FocusEvent) {
      activeField = null;
      if (hasSubmitted || (target as HTMLInputElement).value?.length > 0) form.validate();
    },
    reset() {
      hasSubmitted = false;
      activeField = null;
      revalidate.cancel();
    },
  };
}
