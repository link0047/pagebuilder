<script lang="ts">
  import UrlField from "./UrlField.svelte";
  import { IMAGE_PROTOCOLS } from "#lib/utils/url.js";

  type Props = {
    label?: string;
    hideLabel?: boolean;
    placeholder?: string;
    description?: string;
    value?: string;
    /**
     * Cleans a pasted URL before it is stored. The image provider layer's
     * `normalize` plugs in here to strip CDN transform parameters.
     */
    normalize?: (value: string) => string;
    onUpdate?: (value: string) => void;
  };

  let {
    label = "Image URL",
    hideLabel = false,
    placeholder,
    description,
    value = $bindable(""),
    normalize,
    onUpdate,
  }: Props = $props();
</script>

<!--
  Images are absolute URLs on a CDN, so relative paths and mailto:/tel: are off.
  The thumbnail, load-error state and size hint from the image helper (item 22)
  belong here, next to the UrlField, not inside it.
-->
<UrlField
  {label}
  {hideLabel}
  {placeholder}
  {description}
  {normalize}
  {onUpdate}
  bind:value
  allowRelative={false}
  protocols={IMAGE_PROTOCOLS}
/>
