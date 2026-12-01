import { createContext } from "svelte";
import type { BuildViewContext } from "./build.types";

export const [getBuildView, setBuildView] = createContext<BuildViewContext>();
