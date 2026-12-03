// Every component the builder knows about. Order matters in one place: the
// "Add section" menu lists sections in the order their definitions appear here.

import { hero } from "./Hero.definition";
import { featuredCategories } from "./FeaturedCategories.definition";
import { featuredCategory } from "./FeaturedCategory.definition";
import { editorialBlock } from "./EditorialBlock.definition";
import { editorialCard } from "./EditorialCard.definition";
import { collectionBlock } from "./CollectionBlock.definition";
import { collectionBlockItem } from "./CollectionBlockItem.definition";
import { collectionBlockCard } from "./CollectionBlockCard.definition";
import { collectionBlockProductCard } from "./CollectionBlockProductCard.definition";
import { recommendationBlock } from "./RecommendationBlock.definition";
import { heading } from "./Heading.definition";
import { text } from "./Text.definition";
import { offerCallout } from "./OfferCallout.definition";
import { link } from "./Link.definition";
import { cTAButton } from "./CTAButton.definition";
import { cTAGroup } from "./CTAGroup.definition";
import { badge } from "./Badge.definition";
import { headingAndText } from "./HeadingAndText.definition";
import { paragraph } from "./Paragraph.definition";
import { categoryNav } from "./CategoryNav.definition";
import { categoryNavItem } from "./CategoryNavItem.definition";

export const componentDefinitions = [
  hero,
  featuredCategories,
  featuredCategory,
  editorialBlock,
  editorialCard,
  collectionBlock,
  collectionBlockItem,
  collectionBlockCard,
  collectionBlockProductCard,
  recommendationBlock,
  heading,
  text,
  offerCallout,
  link,
  cTAButton,
  cTAGroup,
  badge,
  headingAndText,
  paragraph,
  categoryNav,
  categoryNavItem,
] as const;

export type ComponentName = (typeof componentDefinitions)[number]["name"];
