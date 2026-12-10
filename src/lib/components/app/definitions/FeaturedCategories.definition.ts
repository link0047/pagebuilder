import { defineComponent } from "../defineComponent";
import { layoutSection, DEFAULT_LAYOUT, headingsSection, heroSection, blockShapeControl } from "../control-schema";
import FeaturedCategories from "#lib/components/spn-ui/FeaturedCategories.svelte";
import { CategoriesThumb } from "../section-thumbnails/index";

export const featuredCategories = defineComponent({
  name: "FeaturedCategories",
  component: FeaturedCategories,
  schema: {
    sections: [
      layoutSection(),
      headingsSection(),
      heroSection(),
      {
        title: "Appearance",
        icon: "styling",
        collapsed: true,
        controls: [
          blockShapeControl(),
          {
            type: "colorpicker",
            label: "Background Color",
            property: "props.backgroundColor"
          }
        ]
      }
    ]
  },
  addChildren: {
    label: "Add Category",
    options: [
      {
        label: "Featured Category",
        icon: "card",
        description: "An image with a category name and a link.",
        childName: "FeaturedCategory",
        defaultProps: {
          image: "https://placehold.co/232x232",
          text: "",
          href: "",
        },
        defaultMeta: { label: "Featured Category" },
      },
    ],
  },
  section: {
    label: "Featured Categories",
    description: "Round image links to categories",
    thumbnail: CategoriesThumb,
    defaultProps: {
      layout: structuredClone(DEFAULT_LAYOUT),
      headings: [
        { text: "Featured Categories", size: "24px", weight: "500", color: "#000000" },
      ],
      titleAlignment: "center",
    },
    defaultData: {},
    defaultChildren: [
      {
        type: "component",
        name: "FeaturedCategory",
        data: {},
        props: { image: "https://placehold.co/232x232", text: "", href: "" },
        meta: { label: "Featured Category" },
      },
    ],
  },
});
