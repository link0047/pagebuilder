import { defineComponent } from "../defineComponent";
import CategoryNavItem from "#lib/components/spn-ui/CategoryNavItem.svelte";

export const categoryNavItem = defineComponent({
  name: "CategoryNavItem",
  component: CategoryNavItem,
  schema: {
    sections: [
      {
        title: "Content",
        icon: "content",
        controls: [
          {
            type: "textfield",
            label: "Name",
            property: "props.text",
            placeholder: "e.g. Wigs, Masks, Top sellers"
          },
          {
            type: "link-field",
            label: "Link URL",
            property: "props.href",
            hrefOnly: true,
            placeholder: "/wigs",
            description: "Where the category goes"
          }
        ]
      },
      {
        title: "Media",
        icon: "image",
        controls: [
          {
            type: "image-url-field",
            label: "Image URL",
            property: "props.image",
            placeholder: "https://example.scene7.com/is/image/...",
            description: "Shown round. Square images work best."
          },
          {
            type: "textfield",
            label: "Alt text",
            property: "props.alt",
            badge: "All devices",
            placeholder: "Leave empty when the name says it all",
            description: "The name is already next to the image, so most images need none."
          }
        ]
      }
    ]
  },
});
