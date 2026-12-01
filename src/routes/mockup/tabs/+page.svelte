<script lang="ts">
  import Tabs from "#lib/components/wcag-ui/Tabs.svelte";
  import TabList from "#lib/components/wcag-ui/TabList.svelte";
  import Tab from "#lib/components/wcag-ui/Tab.svelte";
  import TabPanel from "#lib/components/wcag-ui/TabPanel.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Select from "#lib/components/wcag-ui/Select.svelte";
  import type { TabsVariant, TabsSize, TabsColor, TabsShape } from "#lib/components/wcag-ui/tabs.types.ts";

  // 1. Basic, controlled with bind:value
  let basicValue = $state("account");

  // 2. Playground
  const variants: TabsVariant[] = ["underline", "enclosed", "outlined", "filled"];
  const sizes: TabsSize[] = ["sm", "md", "lg"];
  const colors: TabsColor[] = ["default", "primary"];
  const shapes: TabsShape[] = ["default", "square", "pill"];

  let variant = $state<TabsVariant>("underline");
  let size = $state<TabsSize>("md");
  let color = $state<TabsColor>("primary");
  let shape = $state<TabsShape>("default");
  let fullWidth = $state(false);
  let playgroundValue = $state("overview");

  // 3. Dynamic tabs
  let nextId = 4;
  let items = $state([
    { id: 1, label: "Tab 1" },
    { id: 2, label: "Tab 2" },
    { id: 3, label: "Tab 3" },
  ]);
  let dynamicValue = $state("tab-1");

  function addItem() {
    const id = nextId++;
    items.push({ id, label: `Tab ${id}` });
    dynamicValue = `tab-${id}`;
  }

  function removeItem(id: number) {
    items = items.filter((item) => item.id !== id);
  }

  // 4. Controlling the selection from outside
  let externalValue = $state("one");
</script>

<main>
  <h1>Tabs examples</h1>

  <!-- 1. Basic -->
  <section>
    <h2>Basic (bind:value)</h2>
    <Tabs bind:value={basicValue}>
      <TabList heading="Settings" headingLevel="h3">
        <Tab value="account">Account</Tab>
        <Tab value="security">Security</Tab>
        <Tab value="billing">Billing</Tab>
        <Tab value="beta" disabled>Beta</Tab>
      </TabList>

      <TabPanel value="account">Manage your name, email and avatar.</TabPanel>
      <TabPanel value="security">Change your password and enable two-factor authentication.</TabPanel>
      <TabPanel value="billing">View invoices and update your payment method.</TabPanel>
      <TabPanel value="beta">Not available yet.</TabPanel>
    </Tabs>
    <p>Selected: <code>{basicValue}</code></p>
  </section>

  <!-- 2. Playground -->
  <section>
    <h2>Playground</h2>

    <div class="controls">
      <Select label="Variant" size="sm" bind:value={variant}>
        {#each variants as v (v)}<option value={v}>{v}</option>{/each}
      </Select>
      <Select label="Size" size="sm" bind:value={size}>
        {#each sizes as s (s)}<option value={s}>{s}</option>{/each}
      </Select>
      <Select label="Color" size="sm" bind:value={color}>
        {#each colors as c (c)}<option value={c}>{c}</option>{/each}
      </Select>
      <Select label="Shape" size="sm" bind:value={shape}>
        {#each shapes as s (s)}<option value={s}>{s}</option>{/each}
      </Select>
      <label class="checkbox">
        <input type="checkbox" bind:checked={fullWidth} />
        Full width
      </label>
    </div>

    <Tabs {variant} {size} {color} {shape} {fullWidth} bind:value={playgroundValue}>
      <TabList aria-label="Playground tabs">
        <Tab value="overview">Overview</Tab>
        <Tab value="activity">Activity</Tab>
        <Tab value="members">Members</Tab>
      </TabList>

      <TabPanel value="overview">A summary of the project.</TabPanel>
      <TabPanel value="activity">Recent changes and comments.</TabPanel>
      <TabPanel value="members">Who has access to this project.</TabPanel>
    </Tabs>
  </section>

  <!-- 3. Dynamic -->
  <section>
    <h2>Dynamic tabs</h2>
    <p>Removing the selected tab moves the selection to its neighbour.</p>

    <Tabs bind:value={dynamicValue} variant="enclosed">
      <TabList aria-label="Dynamic tabs">
        {#each items as item (item.id)}
          <Tab value={`tab-${item.id}`}>{item.label}</Tab>
        {/each}
      </TabList>

      {#each items as item (item.id)}
        <TabPanel value={`tab-${item.id}`}>
          <p>Content for {item.label}.</p>
          <Button variant="outlined" color="danger" size="sm" onclick={() => removeItem(item.id)}>
            Remove this tab
          </Button>
        </TabPanel>
      {/each}
    </Tabs>

    <div class="actions">
      <Button color="primary" onclick={addItem}>Add tab</Button>
    </div>
    <p>Selected: <code>{dynamicValue}</code></p>
  </section>

  <!-- 4. Controlled from outside -->
  <section>
    <h2>Controlled from outside</h2>

    <div class="actions">
      <Button variant="outlined" size="sm" onclick={() => (externalValue = "one")}>Go to One</Button>
      <Button variant="outlined" size="sm" onclick={() => (externalValue = "two")}>Go to Two</Button>
      <Button variant="outlined" size="sm" onclick={() => (externalValue = "three")}>Go to Three</Button>
    </div>

    <Tabs bind:value={externalValue} variant="filled" shape="pill">
      <TabList aria-label="Externally controlled tabs">
        <Tab value="one">One</Tab>
        <Tab value="two">Two</Tab>
        <Tab value="three">Three</Tab>
      </TabList>

      <TabPanel value="one">First panel.</TabPanel>
      <TabPanel value="two">Second panel.</TabPanel>
      <TabPanel value="three">Third panel.</TabPanel>
    </Tabs>
  </section>
</main>

<style>
  main {
    max-width: 48rem;
    margin: 2rem auto;
    padding-inline: 1rem;
    font-family: system-ui, sans-serif;
  }

  section {
    margin-block: 2.5rem;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 1rem;
    margin-bottom: 1.5rem;
  }

  .checkbox {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.875rem;
    height: 2.25rem;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-block: 1rem;
  }
</style>
