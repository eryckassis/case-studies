"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Lenis from "lenis";
import {
  cancelFrame,
  frame,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";

import type { CaseGalleryProps } from "@/types";

import { CaseCard } from "./CaseCard";
import { GalerieCard } from "./GalerieCard";

const DESKTOP_QUERY = "(min-width: 768px)";

function subscribeToDesktop(callback: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function isDesktop() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

function serverDesktop() {
  return false;
}

export function CaseGallery({ items, variant = "cases" }: CaseGalleryProps) {
  const wrapperRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const sequenceRef = useRef<HTMLDivElement>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const desktop = useSyncExternalStore(subscribeToDesktop, isDesktop, serverDesktop);
  const galerie = variant === "galerie";

  const cardScaleTarget = useMotionValue(1);
  const cardScale = useSpring(cardScaleTarget, {
    stiffness: 180,
    damping: 28,
    mass: 0.4,
    restDelta: 0.001,
  });

  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const content = contentRef.current;
    const sequence = sequenceRef.current;

    if (!wrapper || !content || !sequence || (galerie && !desktop)) {
      return;
    }

    const scrollWrapper: HTMLElement = wrapper;
    const scrollContent: HTMLDivElement = content;
    const loopSequence: HTMLDivElement = sequence;

    function updateLoopSize(scroll?: Lenis) {
      if (galerie) {
        scroll?.resize();

        const selected = loopSequence.querySelector<HTMLElement>(
          '[data-galerie-expanded="true"]',
        );

        if (scroll && selected) {
          const gutter = Number.parseFloat(window.getComputedStyle(scrollContent).paddingLeft);
          const left = selected.offsetLeft - gutter;
          const right = selected.offsetLeft + selected.offsetWidth + gutter;
          const target = left < scroll.scroll
            ? left
            : Math.max(scroll.scroll, right - scrollWrapper.clientWidth);

          scroll.scrollTo(Math.max(0, Math.min(scroll.limit, target)), {
            immediate: !!shouldReduceMotion,
          });
        }
        return;
      }

      const styles = window.getComputedStyle(scrollWrapper);

      const horizontalPadding =
        Number.parseFloat(styles.paddingLeft) +
        Number.parseFloat(styles.paddingRight);

      const viewportWidth = scrollWrapper.clientWidth - horizontalPadding;

      const loopWidth = loopSequence.getBoundingClientRect().width;

      scrollContent.style.width = `${loopWidth + viewportWidth}px`;
      scroll?.resize();
    }

    updateLoopSize();

    const lenis = new Lenis({
      wrapper: scrollWrapper,
      content: scrollContent,
      orientation: "horizontal",
      gestureOrientation: "both",
      infinite: !galerie,
      smoothWheel: true,
      syncTouch: true,

      lerp: 0.06,
      wheelMultiplier: 0.85,

      autoRaf: false,
      autoResize: true,
      overscroll: false,
      respectReducedMotion: true,
    });

    function updateCardScale(scroll: Lenis) {
      if (shouldReduceMotion || galerie) {
        cardScaleTarget.set(1);
        return;
      }

      const velocityStrength = Math.min(Math.abs(scroll.velocity) / 22, 1);

      cardScaleTarget.set(1 - velocityStrength * 0.07);
    }

    lenis.on("scroll", updateCardScale);

    const resizeObserver = new ResizeObserver(() => {
      updateLoopSize(lenis);
    });

    resizeObserver.observe(scrollWrapper);
    resizeObserver.observe(loopSequence);

    function update({ timestamp }: { timestamp: number }) {
      lenis.raf(timestamp);
    }

    frame.update(update, true);

    return () => {
      lenis.off("scroll", updateCardScale);
      resizeObserver.disconnect();
      cancelFrame(update);
      cardScaleTarget.set(1);
      lenis.destroy();
    };
  }, [cardScaleTarget, shouldReduceMotion, galerie, desktop]);

  return (
    <section
      ref={wrapperRef}
      aria-labelledby={galerie ? "galerie-title" : "selected-cases-title"}
      tabIndex={galerie && !desktop ? undefined : 0}
      onKeyDown={galerie ? (event) => {
        if (event.key === "Escape") setExpandedId(null);
      } : undefined}
      className={galerie
        ? "min-h-0 px-(--page-gutter) pb-(--page-gutter) md:flex-1 md:overflow-x-auto md:overflow-y-hidden md:overscroll-x-contain md:px-0 [&::-webkit-scrollbar]:hidden"
        : `
        h-(--case-gallery-height)
        overflow-x-auto overflow-y-hidden
        overscroll-x-contain
        px-(--page-gutter) pb-(--page-gutter)
        select-none scrollbar-none
        [&::-webkit-scrollbar]:hidden
      `}
    >
      {!galerie && <h1 id="selected-cases-title" className="sr-only">
        Selected case studies
      </h1>}

      <div
        ref={contentRef}
        className={galerie ? "relative md:h-full md:w-max md:min-w-full md:px-(--page-gutter)" : "relative h-full min-w-full overflow-hidden"}
      >
        <div className={galerie ? "md:flex md:h-full md:items-end" : "absolute bottom-0 left-0 flex"}>
          <div
            ref={sequenceRef}
            className={galerie ? "flex flex-col gap-(--case-gallery-gap) md:h-full md:shrink-0 md:flex-row md:items-end" : `
              flex shrink-0 gap-(--case-gallery-gap)
              pr-(--case-gallery-gap)
            `}
          >
            {items.map((caseStudy, index) => galerie ? (
              <GalerieCard
                key={caseStudy.id}
                caseStudy={caseStudy}
                expanded={expandedId === caseStudy.id}
                interactive={desktop}
                preload={index === 0}
                onToggle={() => setExpandedId((current) => current === caseStudy.id ? null : caseStudy.id)}
              />
            ) : (
              <CaseCard
                key={caseStudy.id}
                caseStudy={caseStudy}
                scrollScale={cardScale}
                preload={index === 0}
              />
            ))}
          </div>

          {!galerie && <div
            aria-hidden="true"
            className="
              flex shrink-0 gap-(--case-gallery-gap)
              pr-(--case-gallery-gap)
            "
          >
            {items.map((caseStudy) => (
              <CaseCard
                key={`loop-${caseStudy.id}`}
                caseStudy={caseStudy}
                scrollScale={cardScale}
                duplicate
              />
            ))}
          </div>}
        </div>
      </div>
    </section>
  );
}
