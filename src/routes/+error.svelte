<script lang="ts">
  import { page } from "$app/state";
  import Page from "#lib/components/wcag-ui/Page.svelte";
  import Heading from "#lib/components/wcag-ui/Heading.svelte";
  import P from "#lib/components/wcag-ui/P.svelte";
  import Text from "#lib/components/wcag-ui/Text.svelte";
  import Link from "#lib/components/wcag-ui/Link.svelte";
</script>

<svelte:head>
  <title>{page.status} · Something went wrong</title>
</svelte:head>

<Page spacing="0.75rem" style="min-height: 60vh; place-content: center; text-align: center;">
  <Heading tag="h1" size="lg" alignment="center">{page.status}</Heading>
  <P alignment="center">{page.error?.message ?? "Something went wrong."}</P>
  {#if page.error?.errorId}
    <P size="sm" alignment="center">
      Reference: <Text weight="semibold">{page.error.errorId}</Text>
    </P>
  {/if}
  <div><Link href="/" variant="button" color="primary">Back to the editor</Link></div>
</Page>
