import { getContext, setContext } from "svelte";

// What the Library layout gives its pages: a way to show a message in the banner over the page.
// The message stays until it is closed, and a new one replaces it.
export type LibraryContext = {
  notify: (message: string) => void | Promise<void>;
};

const KEY = Symbol("library");

export function setLibraryContext(context: LibraryContext): LibraryContext {
  return setContext(KEY, context);
}

export function getLibraryContext(): LibraryContext {
  return getContext<LibraryContext>(KEY);
}
