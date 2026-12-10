import { defineComponent } from "../defineComponent";
import { layoutSection, DEFAULT_LAYOUT, headingsSection, heroSection, blockShapeControl } from "../control-schema";
import { generateId } from "#lib/utils/unique-id-generator.js";
import RecommendationBlock from "#lib/components/spn-ui/RecommendationBlock.svelte";
import { RecommendationThumb } from "../section-thumbnails/index";

export const recommendationBlock = defineComponent({
  name: "RecommendationBlock",
  component: RecommendationBlock,
  schema: {
    sections: [
      {
        title: "Content",
        icon: "content",
        controls: [
          {
            type: "textfield",
            label: "Block ID",
            property: "props.blockId",
            description: "Unique identifier used to inject recommendations"
          }
        ]
      },
      layoutSection(),
      headingsSection(),
      heroSection(),
      {
        title: "Appearance",
        icon: "styling",
        collapsed: true,
        controls: [
          blockShapeControl(),
          // Title Color moved into each heading (headingsSection -> Type card).
          {
            type: "colorpicker",
            label: "Background Color",
            property: "props.backgroundColor"
          }
        ]
      }
    ]
  },
  section: {
    label: "Recommendation Block",
    description: "A row of recommended products",
    thumbnail: RecommendationThumb,
    defaultProps: {
      layout: structuredClone(DEFAULT_LAYOUT),
      headings: [
        { text: "Recommended For You", size: "24px", weight: "500", color: "#000000" },
      ],
      titleAlignment: "center",
    },
    defaultData: {},
  },
  // Each recommendation block needs its own id for the injection service.
  onCreate(node) {
    if (!node.props.blockId) {
      node.props.blockId = `spn-ui-recblock-${generateId("recblock")}`;
    }
  },
});
