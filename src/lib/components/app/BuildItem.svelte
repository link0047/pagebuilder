<script lang="ts">
  import { getBuildView } from "./build-list-context";
  import type { Build, BuildAction } from "./build.types";
  import BuildRow from "./BuildRow.svelte";
  import BuildCard from "./BuildCard.svelte";

  type Props = {
    build: Build;
    currentUser: string;
    isAdmin?: boolean;
    onaction?: (action: BuildAction, build: Build) => void;
  };

  let { build, currentUser, isAdmin = false, onaction }: Props = $props();

  const buildView = getBuildView();
</script>

{#if buildView.view === "list"}
  <BuildRow {build} {currentUser} {isAdmin} {onaction} />
{:else}
  <BuildCard {build} {currentUser} {isAdmin} {onaction} />
{/if}
