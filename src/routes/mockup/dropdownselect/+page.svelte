<script lang="ts">
  import DropdownSelect from "#lib/components/wcag-ui/DropdownSelect.svelte";
  import ListboxOption from "#lib/components/wcag-ui/ListboxOption.svelte";

  const options = ["test", "foo", "bar"];
  let value = $state<string>();
</script>

<DropdownSelect label="Choose an option" bind:value>
  {#each options as option (option)}
    <ListboxOption value={option}>{option}</ListboxOption>
  {/each}
</DropdownSelect>
