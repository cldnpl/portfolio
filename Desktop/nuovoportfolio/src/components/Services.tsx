import { Box, Container, Grid, Text } from "@chakra-ui/react";
import { useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { HoloText } from "@/components/HoloText";
import { Photo, PhotoData } from "@/components/Photo";
import { ScrollQuote } from "@/components/ScrollQuote";
import { Section } from "@/components/Section";
import { ServiceRow } from "@/components/ServiceRow";
import { TimelinePanel } from "@/components/TimelinePanel";
import type { Service, servicesData } from "@/data/site";
import { useUi } from "@/data/ui";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/** Layout position in the page, ignoring transforms (entrance slides, the flight itself). */
const layoutBox = (el: HTMLElement) => {
  let x = 0;
  let y = 0;
  for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
};

/** How many photos, at the start, take half a row below lg: the rest go three to a row. */
const halves = (count: number) => [0, 4, 2][count % 3];

const ServicesList = ({ intro, photos, services }: { intro: string; photos: PhotoData[]; services: Service[] }) => {
  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "0px 0px -20% 0px" });
  const reduceMotion = useReducedMotion() ?? false;
  const [active, setActive] = useState<number | null>(null);
  const ui = useUi();

  // Opening a service's details pushes the panel down: re-measure the flights
  // once the drawer has finished moving.
  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 700);
    return () => clearTimeout(t);
  }, [active]);

  // As the panel scrolls up into view, each tile leaves its title and lands
  // in its slot, growing to fill it, with a little tumble on the way.
  useGSAP(
    () => {
      const root = ref.current;
      const panel = panelRef.current;
      if (!root || !panel || reduceMotion) return;
      const tiles = Array.from(root.querySelectorAll<HTMLElement>("[data-service-tile]"));
      const slots = Array.from(root.querySelectorAll<HTMLElement>("[data-service-slot]"));

      const delta = (i: number) => {
        const from = layoutBox(tiles[i]);
        const to = layoutBox(slots[i]);
        return {
          x: to.x + to.w / 2 - (from.x + from.w / 2),
          y: to.y + to.h / 2 - (from.y + from.h / 2),
          scale: to.w / from.w,
        };
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: panel,
          start: "top bottom",
          end: "top 30%",
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });
      tiles.forEach((tile, i) => {
        const at = i * 0.16;
        tl.to(tile, { x: () => delta(i).x, duration: 1, ease: "power2.inOut" }, at)
          .to(tile, { y: () => delta(i).y, duration: 1, ease: "power3.in" }, at)
          .to(tile, { scale: () => delta(i).scale, duration: 1, ease: "power2.inOut" }, at)
          .to(tile, { rotation: i % 2 ? 10 : -10, duration: 0.5, ease: "sine.out" }, at)
          .to(tile, { rotation: 0, duration: 0.5, ease: "sine.in" }, at + 0.5);
      });
      return () => gsap.set(tiles, { clearProps: "transform" });
    },
    { scope: ref, dependencies: [reduceMotion] },
  );

  return (
    <Container ref={ref} mt={{ base: "space-120", md: "space-200" }}>
      <Text variant="label" letterSpacing="0.2em" mb={{ base: "space-32", md: "space-64" }}>
        {ui.services}
      </Text>
      {/* above the panel, so the tiles fly over it; clipped sideways only, so they can leave vertically */}
      <Box
        position="relative"
        zIndex={2}
        overflowX="clip"
        overflowY="visible"
        display="flex"
        flexDirection="column"
        gap={{ base: "space-8", md: "space-12" }}
      >
        {services.map((service, i) => {
          const align = i % 2 === 0 ? "left" : "right";
          return (
            <ServiceRow
              key={service.title}
              title={service.title}
              items={service.items}
              index={i}
              align={align}
              indent={align === "left" && i > 0}
              isInView={isInView}
              reduceMotion={reduceMotion}
              image={service.image}
              video={service.video}
              isActive={active === i}
              onToggle={() => setActive((current) => (current === i ? null : i))}
            />
          );
        })}
      </Box>
      {/* "About" in the menu lands here: the panel, the hackathons and the paragraph about her */}
      <Box id="about" data-anchor="clear-header" mt={{ base: "space-64", md: "space-120" }}>
        <TimelinePanel ref={panelRef} services={services} showTiles={reduceMotion} />
      </Box>
      {/* the hackathons it mentions, same ratio, on one grid with the text.
          From lg: one row, a column each, edge to edge with the container, and
          the text under the last two columns. Below lg: a 6-column grid, so the
          rows never leave a photo alone, rows of halves first, then thirds
          (5 = 2 + 3, 4 = 2 + 2, 6 = 3 + 3), and the text under the last four
          columns (full width on a phone). */}
      <Grid
        templateColumns={{ base: "repeat(6, minmax(0, 1fr))", lg: `repeat(${photos.length}, minmax(0, 1fr))` }}
        columnGap={{ base: "space-12", md: "space-24" }}
        rowGap={{ base: "space-24", md: "space-32" }}
        alignItems="start"
        mt={{ base: "space-40", md: "space-64" }}
      >
        {photos.map((photo, i) => {
          const half = i < halves(photos.length);
          return (
            <Photo
              key={photo.src}
              photo={photo}
              compact
              sizes={`(max-width: 1023px) ${half ? 50 : 34}vw, ${Math.ceil(100 / photos.length)}vw`}
              gridColumn={{ base: half ? "span 3" : "span 2", lg: "span 1" }}
            />
          );
        })}
        <Box
          position="relative"
          gridColumn={{ base: "1 / -1", md: "3 / -1", lg: `${Math.max(1, photos.length - 1)} / -1` }}
          mt={{ base: "space-16", md: "space-24" }}
        >
          <HoloText
            variant="paragraph"
            text={intro}
            fontFamily="body"
            fontSize={{ base: "md", md: "lg" }}
            lineHeight="short"
            color="blackAlpha.800"
          />
        </Box>
      </Grid>
    </Container>
  );
};

export const Services = ({ data }: { data: typeof servicesData }) => {
  const { content, servicesIntro, photos, services } = data;
  return (
    <Section isFullScreen spacingBottom="extraLarge">
      <Container>
        <ScrollQuote text={content} />
      </Container>
      <ServicesList intro={servicesIntro} photos={photos} services={services} />
    </Section>
  );
};
