<script lang="ts">
  import Swatch from "#lib/components/wcag-ui/Swatch.svelte";
  import SwatchGroup from "#lib/components/wcag-ui/SwatchGroup.svelte";

  let background = $state("white");
</script>

<SwatchGroup label="Page background" bind:value={background}>
  <Swatch value="white" color="#ffffff" label="White" />
  <Swatch value="light-grey" color="#efeff0" label="Light grey" />
  <Swatch value="warm-grey" color="#e4e0d9" label="Warm grey" />
  <Swatch value="black" color="#131313" label="Black" />
</SwatchGroup>
