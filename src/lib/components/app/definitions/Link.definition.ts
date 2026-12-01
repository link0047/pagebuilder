import { defineComponent } from "../defineComponent";
import CtaLink from "#lib/components/spn-ui/CtaLink.svelte";
import { ctaSections } from "../cta-sections";

// Rendered by CtaLink, which adds the on-dark color, per-device size and free-form position to Link.
export const link = defineComponent({
  name: "Link",
  component: CtaLink,
  schema: { sections: ctaSections() },
});
