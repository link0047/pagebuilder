// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
/// <reference types="node" />

import type { Session, User } from "better-auth";

declare global {
  namespace App {
    interface Error {
      errorId?: string
    }
    interface Locals {
      session?: Session
      user?: User
    }
    // interface PageData {}
    // interface PageState {}
    // interface Platform {}
  }
}

export {};
