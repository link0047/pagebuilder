import { getContext, setContext } from "svelte";

const KEY = Symbol("account");

/** What the account layout gives its sections: a way to show one message in the banner over the grey area. */
export type AccountContext = {
  notify: (text: string) => void;
};

export function setAccountContext(context: AccountContext): void {
  setContext(KEY, context);
}

export function getAccountContext(): AccountContext {
  return getContext<AccountContext>(KEY);
}
