<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { getCarouselState, isCarouselClone } from "./carousel-state.svelte";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: Snippet;
  };

  let { children, class: className, ...restProps }: Props = $props();

  const carousel = getCarouselState();
  // In loop mode the slides are rendered again at both ends. Those copies are not slides.
  const clone = isCarouselClone();
  const slide = clone ? null : carousel.registerSlide();

  // Reactive: removing or moving a slide renumbers the ones after it.
  const position = $derived(slide ? carousel.indexOf(slide) + 1 : 0);
  const isActive = $derived(position > 0 && carousel.currentSlide === position);

  let ref: HTMLDivElement;

  onMount(() => {
    if (!slide) return;
    carousel.attachSlide(slide, ref);
    return () => carousel.detachSlide(slide);
  });
</script>

<div
  bind:this={ref}
  {...restProps}
  class={["wcag-ui-carousel__item", isActive && "wcag-ui-carousel__item--active", className]}
  role="group"
  aria-roledescription="slide"
  aria-label={position > 0 ? carousel.slideLabel(position, carousel.totalSlides) : undefined}
  data-wcag-ui-carousel-slide
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    /* How far past the slide's edge focus rings and shadows may show before the slide clips them. */
    --wcag-ui-carousel-slide-clip-margin: 0.25rem;
  }

  /* ── Base ── */
  .wcag-ui-carousel__item {
    position: relative;
    box-sizing: border-box;
    /* Set on the track by the carousel's equalHeight option. */
    height: var(--wcag-ui-carousel-slide-height, auto);
    overflow: clip;
    overflow-clip-margin: var(--wcag-ui-carousel-slide-clip-margin);
    scroll-snap-align: start;
    scroll-snap-stop: always;
  }
</style>
