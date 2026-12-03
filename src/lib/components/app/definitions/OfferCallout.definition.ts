import { defineComponent } from "../defineComponent";
import OfferCallout from "#lib/components/spn-ui/OfferCallout.svelte";

// Three short sections. The offer is read out for screen readers by the component itself, so there is
// no accessibility field to fill in.
export const offerCallout = defineComponent({
  name: "OfferCallout",
  component: OfferCallout,
  schema: {
    sections: [
      {
        title: "Content",
        icon: "content",
        controls: [
          {
            // Starting points. Picking one fills Offer below, which can then be edited.
            type: "presets",
            label: "Start from",
            property: "props.value",
            presets: [
              { label: "25% off", value: "25% off" },
              { label: "$10 off", value: "$10 off" },
              { label: "$15.99", value: "$15.99" },
              { label: "Free", value: "Free" }
            ]
          },
          {
            type: "textfield",
            label: "Offer",
            property: "props.value",
            placeholder: "e.g. 40% off, $15.99, Free",
            description: "The big number. Percents, dollar amounts and Free get the styled look; anything else shows as typed."
          },
          {
            type: "textfield",
            label: "Text above",
            property: "props.heading",
            placeholder: "e.g. Sale, Save, Up to"
          },
          {
            type: "textfield",
            label: "Fine print",
            property: "props.legalText",
            placeholder: "e.g. *Exclusions apply"
          }
        ]
      },
      {
        title: "Size",
        icon: "size",
        controls: [
          {
            type: "device-segmented",
            label: "Offer size",
            // props.size.mobile, props.size.tablet and props.size.desktop. A build saved with one size reads as Mobile.
            property: "props.size",
            defaultValue: "md",
            options: [
              { value: "sm", text: "S" },
              { value: "md", text: "M" },
              { value: "lg", text: "L" },
            ]
          }
        ]
      },
      {
        title: "Appearance",
        icon: "appearance",
        collapsed: true,
        controls: [
          {
            type: "colorpicker",
            label: "Color",
            property: "props.color",
            defaultValue: "#212121"
          },
          {
            // Lines the text above, the offer and the fine print up with each other
            type: "segmentedbutton",
            label: "Alignment",
            property: "props.alignment",
            options: ["left", "center", "right"],
            defaultValue: "left"
          }
        ]
      },
      {
        title: "Position",
        icon: "position",
        collapsed: true,
        controls: [
          {
            type: "device-position",
            // props.freeform.enabled, then props.freeform.<device>.x / y, as percentages
            property: "props.freeform"
          }
        ]
      },
      {
        // Rarely needed, so it stays out of the way
        title: "Advanced",
        icon: "advanced",
        collapsed: true,
        controls: [
          {
            type: "textfield",
            label: "Small text before the offer",
            property: "props.prefix",
            placeholder: "e.g. Up to",
            description: "Sits beside the offer on the same line. Text above sits on its own line."
          }
        ]
      }
    ]
  },
});
