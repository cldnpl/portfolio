import { Box, BoxProps, Text } from "@chakra-ui/react";
import { useInView, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useRef } from "react";
import { MotionBox } from "@/components/MotionBox";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

export type PhotoData = {
  src: string;
  alt: string;
  ratio: string;
  caption: string;
  /** Shown larger where photos are grouped (the hackathons: the wins). */
  featured?: boolean;
};

type PhotoProps = BoxProps & { photo: PhotoData; sizes: string; compact?: boolean };

/**
 * A photo that wipes up into view (like the next-project cover), drifts a
 * little against the scroll, and carries a small caption.
 */
export const Photo = ({ photo, sizes, compact, ...rest }: PhotoProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.25 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-5%", "5%"]);

  return (
    <Box as="figure" ref={ref} m={0} {...rest}>
      <Box
        position="relative"
        aspectRatio={photo.ratio}
        overflow="hidden"
        bg="blackAlpha.100"
        clipPath={isInView ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)"}
        style={{ transition: `clip-path 1.2s ${EASE} 0.1s` }}
      >
        <MotionBox position="absolute" top="-6%" left={0} right={0} height="112%" style={{ y }}>
          <Image src={photo.src} alt={photo.alt} fill sizes={sizes} style={{ objectFit: "cover" }} />
        </MotionBox>
      </Box>
      <Text
        as="figcaption"
        variant="label"
        fontSize={compact ? { base: "9px", md: "xs", lg: "10px", xl: "11px" } : "xs"}
        // lg: smaller and tighter, so a caption fits on one line under the small photos
        letterSpacing={compact ? { base: "0.08em", md: "0.2em", lg: "0.1em" } : "0.2em"}
        mt={compact ? { base: "space-8", md: "space-12" } : "space-12"}
        opacity={isInView ? 1 : 0}
        transform={`translateY(${isInView ? 0 : 8}px)`}
        transition={`all 0.7s ${EASE} 0.4s`}
      >
        {photo.caption}
      </Text>
    </Box>
  );
};
