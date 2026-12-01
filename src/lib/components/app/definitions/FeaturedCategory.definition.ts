import { defineComponent } from "../defineComponent";
import FeaturedCategory from "#lib/components/spn-ui/FeaturedCategory.svelte";

export const featuredCategory = defineComponent({
  name: "FeaturedCategory",
  component: FeaturedCategory,
  schema: {
    sections: [
      {
        title: "Content",
        icon: "content",
        controls: [
          {
            type: "textfield",
            label: "Label",
            property: "props.text",
            placeholder: "e.g. Women, Men, Kids"
          },
          {
            type: "link-field",
            label: "Link URL",
            property: "props.href",
            hrefOnly: true,
            placeholder: "https://example.com/category",
            description: "Where the category links to"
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
            placeholder: "https://example.com/image.jpg"
          },
          {
            type: "textfield",
            label: "Alt text",
            property: "props.alt",
            badge: "All devices",
            placeholder: "Describe the image for accessibility"
          }
        ]
      }
    ]
  },
});
