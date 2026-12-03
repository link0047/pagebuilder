import { defineComponent } from "../defineComponent";
import Hero from "#lib/components/spn-ui/HeroBanner.svelte";
import { HeroThumb } from "../section-thumbnails/index";

const HERO_LAYOUT_OPTIONS = [
  { value: "split-start", text: "Left" },
  { value: "split-end", text: "Right" },
  { value: "stacked", text: "Above" },
  { value: "stacked-end", text: "Below" },
  { value: "overlay", text: "Behind text" },
];
const HERO_ANCHORS = { "middle-left": "inline-left", "middle-right": "inline-right" };

// Which media fields show: the ones for the chosen type. A hero with no type is an image, as before video.
const IMAGE = { property: "props.mediaType", in: ["image"], default: "image" };
const VIDEO = { property: "props.mediaType", in: ["video"], default: "image" };

export const hero = defineComponent({
  name: "Hero",
  component: Hero,
  schema: {
    sections: [
      {
        title: "Media",
        icon: "image",
        controls: [
          {
            // A hero shows one or the other. Each Mobile, Tablet and Desktop tab below has both sets of fields,
            // and only the ones for the chosen type show.
            type: "segmentedbutton",
            label: "Media type",
            property: "props.mediaType",
            defaultValue: "image",
            options: [
              { value: "image", text: "Image", icon: "image" },
              { value: "video", text: "Video", icon: "video" },
            ],
          },
          {
            type: "tabs",
            tabs: [
              {
                label: "Mobile", icon: "mobile",
                controls: [
                  {
                    type: "image-url-field",
                    label: "Image URL",
                    property: "props.config.mobile.image.src",
                    placeholder: "https://example.com/mobile.jpg",
                    showWhen: IMAGE
                  },
                  {
                    type: "image-url-field",
                    label: "Image URL 2x",
                    property: "props.config.mobile.image.src2x",
                    placeholder: "https://example.com/mobile@2x.jpg",
                    showWhen: IMAGE
                  },
                  {
                    type: "textfield",
                    label: "Video URL",
                    property: "props.config.mobile.video.src",
                    placeholder: "https://example.com/mobile.mp4",
                    description: "MP4 or WebM. Empty uses the Tablet video, or the Desktop one.",
                    showWhen: VIDEO
                  },
                  {
                    type: "textfield",
                    label: "Aspect ratio",
                    property: "props.config.mobile.video.aspectRatio",
                    placeholder: "16 / 9",
                    description: "Like 16 / 9. Sets the height before the video loads.",
                    showWhen: VIDEO
                  }
                ]
              },
              {
                label: "Tablet", icon: "tablet",
                controls: [
                  {
                    type: "image-url-field",
                    label: "Image URL",
                    property: "props.config.tablet.image.src",
                    placeholder: "https://example.com/tablet.jpg",
                    description: "Empty uses the Mobile image.",
                    showWhen: IMAGE
                  },
                  {
                    type: "image-url-field",
                    label: "Image URL 2x",
                    property: "props.config.tablet.image.src2x",
                    placeholder: "https://example.com/tablet@2x.jpg",
                    showWhen: IMAGE
                  },
                  {
                    type: "textfield",
                    label: "Video URL",
                    property: "props.config.tablet.video.src",
                    placeholder: "https://example.com/tablet.mp4",
                    description: "Empty uses the Mobile video, or the Desktop one.",
                    showWhen: VIDEO
                  },
                  {
                    type: "textfield",
                    label: "Aspect ratio",
                    property: "props.config.tablet.video.aspectRatio",
                    placeholder: "Same as Mobile",
                    showWhen: VIDEO
                  }
                ]
              },
              {
                label: "Desktop", icon: "desktop",
                controls: [
                  {
                    type: "image-url-field",
                    label: "Image URL",
                    property: "props.config.desktop.image.src",
                    placeholder: "https://example.com/desktop.jpg",
                    description: "Empty uses the Tablet image.",
                    showWhen: IMAGE
                  },
                  {
                    type: "image-url-field",
                    label: "Image URL 2x",
                    property: "props.config.desktop.image.src2x",
                    placeholder: "https://example.com/desktop@2x.jpg",
                    showWhen: IMAGE
                  },
                  {
                    type: "textfield",
                    label: "Video URL",
                    property: "props.config.desktop.video.src",
                    placeholder: "https://example.com/desktop.mp4",
                    description: "Empty uses the Tablet video, or the Mobile one.",
                    showWhen: VIDEO
                  },
                  {
                    type: "textfield",
                    label: "Aspect ratio",
                    property: "props.config.desktop.video.aspectRatio",
                    placeholder: "Same as Tablet",
                    showWhen: VIDEO
                  }
                ]
              },
            ]
          },
          {
            type: "textfield",
            label: "Alt text",
            property: "props.alt",
            badge: "All devices",
            placeholder: "Describe the image for accessibility",
            showWhen: IMAGE
          },
          {
            type: "image-url-field",
            label: "Poster image URL",
            property: "props.poster",
            placeholder: "https://example.com/poster.jpg",
            description: "Shown before the video plays, for reduced motion, and in place of the video until one is added.",
            showWhen: VIDEO
          },
          {
            // Static corner placement, behind a switch like Position on a CTA. The group hides all of it for an image.
            type: "group",
            direction: "vertical",
            gap: "1rem",
            showWhen: VIDEO,
            controls: [
              {
                type: "switch",
                label: "Pause button",
                property: "props.pauseControl.enabled",
                defaultValue: false,
                description: "Lets shoppers stop the video (WCAG 2.2.2)."
              },
              {
                type: "select",
                label: "Pause button position",
                property: "props.pauseControl.placement",
                defaultValue: "bottom-right",
                showWhen: { property: "props.pauseControl.enabled", in: ["true"], default: false },
                options: [
                  { value: "top-left", text: "Top left" },
                  { value: "top-right", text: "Top right" },
                  { value: "bottom-left", text: "Bottom left" },
                  { value: "bottom-right", text: "Bottom right" }
                ]
              }
            ]
          },
          {
            type: "hint",
            description: "Decorative: hidden from screen readers. Put text in the content.",
            showWhen: VIDEO
          },
        ]
      },
      {
        // The whole hero as one link. Not media, so it has its own section right after Media.
        title: "Link",
        icon: "cta",
        collapsed: true,
        controls: [
          {
            type: "link-field",
            label: "Link URL",
            property: "props.href",
            hrefOnly: true,
            placeholder: "https://example.com",
            description: "Makes the whole hero a link."
          },
          {
            // A linked video has no text of its own, so the link needs a name for screen readers
            type: "textfield",
            label: "Link label",
            property: "props.alt",
            placeholder: "e.g. Shop Halloween costumes",
            description: "Read aloud for the link.",
            showWhen: VIDEO
          }
        ]
      },
      {
        // Where the image and text sit relative to each other. Per device: text on the image on a phone,
        // image beside the text on a desktop.
        title: "Layout",
        icon: "layout",
        controls: [
          {
            type: "tabs",
            tabs: [
              {
                label: "Mobile", icon: "mobile",
                controls: [
                  {
                    type: "layout-picker",
                    label: "Image position",
                    property: "props.layout.mobile",
                    // Builds saved before this was per device stored one layout at props.layout
                    inheritFrom: ["props.layout"],
                    inheritLabel: "Use the default",
                    defaultValue: "overlay",
                    // A saved split-start or split-end was already stacked on a phone, so show it as Stacked
                    aliases: { "split-start": "stacked", "split-end": "stacked" },
                    options: [
                      { value: "stacked", text: "Above" },
                      { value: "stacked-end", text: "Below" },
                      { value: "overlay", text: "Behind text" },
                    ],
                    description: "Below 668px"
                  }
                ]
              },
              {
                label: "Tablet", icon: "tablet",
                controls: [
                  {
                    type: "layout-picker",
                    label: "Image position",
                    property: "props.layout.tablet",
                    inheritFrom: ["props.layout.mobile", "props.layout"],
                    inheritLabel: "Inherit from Mobile",
                    defaultValue: "overlay",
                    options: HERO_LAYOUT_OPTIONS,
                    description: "From 668px. Only set it to change from mobile."
                  }
                ]
              },
              {
                label: "Desktop", icon: "desktop",
                controls: [
                  {
                    type: "layout-picker",
                    label: "Image position",
                    property: "props.layout.desktop",
                    inheritFrom: ["props.layout.tablet", "props.layout.mobile", "props.layout"],
                    inheritLabel: "Inherit from Tablet",
                    defaultValue: "overlay",
                    options: HERO_LAYOUT_OPTIONS,
                    description: "From 1025px. Only set it to change from tablet."
                  }
                ]
              }
            ]
          }
        ]
      },
      {
        title: "Content",
        icon: "content-positioning",
        collapsed: true,
        controls: [
          {
            type: "tabs",
            tabs: [
              {
                label: "Mobile", icon: "mobile",
                controls: [
                  {
                    type: "anchor-picker",
                    label: "Content Placement",
                    property: "props.config.mobile.content.placement",
                    defaultValue: "center",
                    // The picker says middle-left and middle-right; Hero stores inline-left and inline-right
                    anchors: HERO_ANCHORS,
                  },
                  {
                    type: "segmentedbutton",
                    label: "Text Alignment",
                    property: "props.config.mobile.content.textAlign",
                    defaultValue: "left",
                    options: ["left", "center", "right"]
                  },
                  {
                    type: "textfield",
                    label: "Content Padding",
                    property: "props.config.mobile.content.padding",
                    defaultValue: "1rem",
                    description: "Space around the content area"
                  },
                  {
                    type: "textfield",
                    label: "Content Spacing",
                    property: "props.config.mobile.content.gap",
                    defaultValue: "0.5rem",
                    description: "Space between child elements"
                  },
                ]
              },
              {
                label: "Tablet", icon: "tablet",
                controls: [
                  {
                    type: "hint",
                    description: "Only set values you want to change from mobile. Everything else inherits automatically."
                  },
                  {
                    type: "anchor-picker",
                    label: "Content Placement",
                    property: "props.config.tablet.content.placement",
                    // Empty means inherit: the picker shows what it inherits, and a button clears the override
                    inheritFrom: ["props.config.mobile.content.placement"],
                    inheritLabel: "Inherit from Mobile",
                    defaultValue: "center",
                    anchors: HERO_ANCHORS,
                  },
                  {
                    type: "segmentedbutton",
                    label: "Text Alignment",
                    property: "props.config.tablet.content.textAlign",
                    options: ["left", "center", "right"]
                  },
                  {
                    type: "textfield",
                    label: "Content Padding",
                    property: "props.config.tablet.content.padding",
                    description: "Space around the content area"
                  },
                  {
                    type: "textfield",
                    label: "Content Spacing",
                    property: "props.config.tablet.content.gap",
                    description: "Space between child elements"
                  },
                ]
              },
              {
                label: "Desktop", icon: "desktop",
                controls: [
                  {
                    type: "hint",
                    description: "Only set values you want to change from tablet. Everything else inherits automatically."
                  },
                  {
                    type: "anchor-picker",
                    label: "Content Placement",
                    property: "props.config.desktop.content.placement",
                    // Empty means inherit: the picker shows what it inherits, and a button clears the override
                    inheritFrom: ["props.config.tablet.content.placement", "props.config.mobile.content.placement"],
                    inheritLabel: "Inherit from Tablet",
                    defaultValue: "center",
                    anchors: HERO_ANCHORS,
                  },
                  {
                    type: "segmentedbutton",
                    label: "Text Alignment",
                    property: "props.config.desktop.content.textAlign",
                    options: ["left", "center", "right"]
                  },
                  {
                    type: "textfield",
                    label: "Content Padding",
                    property: "props.config.desktop.content.padding",
                    description: "Space around the content area"
                  },
                  {
                    type: "textfield",
                    label: "Content Spacing",
                    property: "props.config.desktop.content.gap",
                    description: "Space between child elements"
                  },
                ]
              }
            ]
          }
        ]
      },
      {
        title: "Appearance",
        icon: "styling",
        collapsed: true,
        controls: [
          {
            // The banner's corners, image or video. Squared is how every hero saved before this looks.
            type: "layout-picker",
            label: "Shape",
            property: "props.shape",
            defaultValue: "squared",
            options: [
              { value: "squared", text: "Squared" },
              { value: "rounded", text: "Rounded" },
              { value: "curved", text: "Curved" },
            ]
          },
          {
            // The text's own cell in the split and stacked layouts. Overlay has no cell, so it ignores this.
            type: "colorpicker",
            label: "Background color",
            property: "props.backgroundColor",
            description: "Behind the text when it sits beside or below the image. Not used when the text is over the image."
          }
        ]
      }
    ]
  },
  addChildren: {
    label: "Add to hero",
    options: [
      {
        label: "Heading",
        icon: "headings",
        description: "A page title or section heading.",
        childName: "Heading",
        defaultProps: { text: "", level: "2" },
        defaultMeta: { label: "Heading" },
      },
      {
        label: "Text",
        icon: "text",
        description: "A heading or a line of copy.",
        childName: "Text",
        defaultProps: {
          text: "",
          size: { mobile: "md" },
          weight: { mobile: "normal" },
          color: { mobile: "inherit" },
          lineHeight: { mobile: "1.2" },
          italic: { mobile: false },
          underline: { mobile: false },
          truncate: false,
        },
        defaultMeta: { label: "Text" },
      },
      {
        label: "Paragraph",
        icon: "text",
        description: "Formatted text with bold, links and lists.",
        childName: "Paragraph",
        defaultProps: { text: "" },
        defaultMeta: { label: "Paragraph" },
      },
      {
        label: "Offer Callout",
        icon: "offer-callout",
        description: "A big offer such as 40% off, with fine print.",
        childName: "OfferCallout",
        defaultProps: { heading: "", value: "" },
        defaultMeta: { label: "Offer Callout" },
      },
      {
        label: "CTA Group",
        icon: "cta",
        description: "Two or more calls to action in a row.",
        childName: "CTAGroup",
        defaultProps: { config: {} },
        defaultMeta: { label: "CTA Group" },
        defaultChildren: [
          {
            type: "component",
            name: "Link",
            props: {
              href: "",
              text: "Shop Now",
              shape: "pill",
            },
            data: {},
            meta: { label: "CTA" },
          },
        ],
      },
      {
        label: "CTA",
        icon: "cta",
        description: "A call to action with a link.",
        childName: "Link",
        defaultProps: {
          href: "",
          text: "Shop Now",
          shape: "pill",
        },
        defaultMeta: { label: "CTA" },
      },
    ],
  },
  section: {
    label: "Hero",
    description: "Banner image with headline and button",
    thumbnail: HeroThumb,
    defaultProps: {
      config: {
        mobile: {
          image: { src: "https://placehold.co/390x260" },
          content: { placement: "center", padding: "1rem" },
        },
        tablet: { },
        desktop: {
          image: { src: "https://placehold.co/1400x460" },
        },
      },
    },
    defaultData: {},
    defaultChildren: [],
  },
});
