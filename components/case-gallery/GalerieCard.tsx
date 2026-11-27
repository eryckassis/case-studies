"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

import type { GalerieCardProps } from "@/types";

export function GalerieCard({
  caseStudy,
  expanded,
  interactive,
  preload = false,
  onToggle,
}: GalerieCardProps) {
  const reducedMotion = useReducedMotion();
  const src = caseStudy.image?.src ?? caseStudy.video?.poster;

  if (!src) return null;

  const image = (
    <Image
      src={src}
      alt={caseStudy.title}
      width={396}
      height={496}
      preload={preload}
      draggable={false}
      sizes="(max-width: 767px) 100vw, 80vw"
      className="pointer-events-none block h-auto w-full select-none object-contain object-bottom md:h-full md:w-auto md:max-w-[calc(100vw-var(--page-gutter)*2)]"
    />
  );

  if (!interactive) return <div className="w-full">{image}</div>;

  return (
    <motion.button
      type="button"
      layout
      initial={false}
      aria-label={`${expanded ? "Réduire" : "Agrandir"} ${caseStudy.title}`}
      aria-expanded={expanded}
      data-galerie-expanded={expanded}
      onClick={onToggle}
      transition={{ duration: reducedMotion ? 0 : 0.6, ease: [0.46, 0, 0.09, 1] }}
      className="block h-[min(34dvh,45%)] shrink-0 cursor-zoom-in border-0 bg-transparent p-0 data-[galerie-expanded=true]:h-full data-[galerie-expanded=true]:cursor-zoom-out focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-foreground"
    >
      {image}
    </motion.button>
  );
}
