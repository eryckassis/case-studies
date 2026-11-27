"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { animate, useReducedMotion } from "framer-motion";

type MenuPage = "cases" | "about" | "galerie";

type MenuContextValue = {
  openMenu: () => void;
};

type MenuProviderProps = Readonly<{
  children: ReactNode;
  casesPreview: ReactNode;
  aboutPreview: ReactNode;
  galeriePreview: ReactNode;
}>;

const PAGES: readonly MenuPage[] = ["cases", "about", "galerie"];
const HREFS: Record<MenuPage, string> = {
  cases: "/",
  about: "/about",
  galerie: "/galerie",
};
const MenuContext = createContext<MenuContextValue | null>(null);
const EASE = [0.46, 0, 0.09, 1] as const;
const DURATION = 1.3;
const FULL_CLIP = "inset(0% 0% 0% 0%)";
const PREVIEW_CLIP = "inset(0% 62.6% 0% 0%)";
const PREVIEW_SCALE = 0.75;
const PREVIEW_WIDTH = PREVIEW_SCALE * 0.374;
const PREVIEW_GAP = 0.042;
const PREVIEW_START = (1 - PAGES.length * PREVIEW_WIDTH - (PAGES.length - 1) * PREVIEW_GAP) / 2;

function pageFor(pathname: string): MenuPage {
  if (pathname === "/galerie") return "galerie";
  return pathname === "/about" ? "about" : "cases";
}

function previewX(index: number) {
  return window.innerWidth * (
    PREVIEW_START + index * (PREVIEW_WIDTH + PREVIEW_GAP) - (1 - PREVIEW_SCALE) / 2
  );
}

function cloneSurface() {
  const source = Array.from(document.querySelectorAll<HTMLElement>("[data-page-transition-surface]"))
    .find((element) => element.getClientRects().length > 0);
  if (!source) return null;

  const clone = source.cloneNode(true) as HTMLElement;
  clone.removeAttribute("data-page-transition-surface");
  clone.setAttribute("aria-hidden", "true");
  clone.inert = true;
  clone.querySelectorAll<HTMLElement>("[id]").forEach((element) => {
    element.removeAttribute("id");
  });

  Object.assign(clone.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100dvh",
    overflow: "hidden",
    pointerEvents: "none",
    transformOrigin: "center center",
    zIndex: "1",
  });
  return clone;
}

export function MenuProvider({
  children,
  casesPreview,
  aboutPreview,
  galeriePreview,
}: MenuProviderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [sourcePage, setSourcePage] = useState<MenuPage>("cases");
  const [mobile, setMobile] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sourceHostRef = useRef<HTMLDivElement>(null);
  const previewRefs = useRef<Partial<Record<MenuPage, HTMLDivElement>>>({});
  const cardRefs = useRef<Partial<Record<MenuPage, HTMLDivElement>>>({});
  const sourceCloneRef = useRef<HTMLElement | null>(null);
  const pendingPageRef = useRef<MenuPage | null>(null);
  const busyRef = useRef(false);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const previousOverflowRef = useRef("");
  const animationsRef = useRef<{ stop: () => void }[]>([]);
  const previews = { cases: casesPreview, about: aboutPreview, galerie: galeriePreview };
  const pages = [sourcePage, ...PAGES.filter((page) => page !== sourcePage)];

  const cleanup = useCallback(() => {
    animationsRef.current.forEach((animation) => animation.stop());
    animationsRef.current = [];
    sourceCloneRef.current?.remove();
    sourceCloneRef.current = null;
    pendingPageRef.current = null;
    document.documentElement.style.overflow = previousOverflowRef.current;
    dialogRef.current?.close();
    setOpen(false);
    busyRef.current = false;

    const focusTarget = previousFocusRef.current?.getClientRects().length
      ? previousFocusRef.current
      : Array.from(document.querySelectorAll<HTMLElement>('[data-page-transition-surface] button[aria-haspopup="dialog"]'))
        .find((element) => element.getClientRects().length > 0);
    focusTarget?.focus({ preventScroll: true });
  }, []);

  const openMenu = useCallback(() => {
    if (busyRef.current || open) return;
    const clone = cloneSurface();
    if (!clone) return;

    busyRef.current = true;
    sourceCloneRef.current = clone;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    previousOverflowRef.current = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    setSourcePage(pageFor(pathname));
    setMobile(window.matchMedia("(max-width: 767px)").matches);
    setOpen(true);
  }, [open, pathname]);

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    const sourceHost = sourceHostRef.current;
    const source = sourceCloneRef.current;
    if (!dialog || !sourceHost || !source) {
      cleanup();
      return;
    }

    dialog.showModal();
    sourceHost.append(source);

    // cloneNode does not preserve the carousel's current scroll position.
    const original = Array.from(document.querySelectorAll<HTMLElement>("[data-page-transition-surface]"))
      .find((element) => element.getClientRects().length > 0);
    const originals = original?.querySelectorAll<HTMLElement>("*");
    source.querySelectorAll<HTMLElement>("*").forEach((element, index) => {
      const current = originals?.[index];
      if (!current) return;
      element.scrollLeft = current.scrollLeft;
      element.scrollTop = current.scrollTop;
    });

    const orderedPages = [sourcePage, ...PAGES.filter((page) => page !== sourcePage)];
    const duration = reducedMotion ? 0 : DURATION;
    const animations = orderedPages.flatMap((page, index) => {
      if (mobile) {
        const card = cardRefs.current[page];
        if (!card) return [];
        return [animate(card, index === 0
          ? { scale: [1 / 0.6, 1] }
          : { x: [window.innerWidth, 0] },
        { duration, ease: EASE })];
      }

      const surface = index === 0 ? source : previewRefs.current[page];
      if (!surface) return [];
      return [animate(surface, {
        x: [index === 0 ? 0 : window.innerWidth, previewX(index)],
        scale: [1, PREVIEW_SCALE],
        clipPath: [FULL_CLIP, PREVIEW_CLIP],
      }, { duration, ease: EASE })];
    });

    animationsRef.current = animations;
    let cancelled = false;
    window.addEventListener("resize", cleanup);
    void Promise.all(animations).then(() => {
      if (!cancelled) busyRef.current = false;
    });

    return () => {
      cancelled = true;
      window.removeEventListener("resize", cleanup);
      animationsRef.current.forEach((animation) => animation.stop());
      source.remove();
      document.documentElement.style.overflow = previousOverflowRef.current;
    };
  }, [cleanup, mobile, open, reducedMotion, sourcePage]);

  useEffect(() => {
    const pendingPage = pendingPageRef.current;
    if (!open || !pendingPage || pathname !== HREFS[pendingPage]) return;

    let frameTwo = 0;
    const frameOne = window.requestAnimationFrame(() => {
      frameTwo = window.requestAnimationFrame(cleanup);
    });
    return () => {
      window.cancelAnimationFrame(frameOne);
      window.cancelAnimationFrame(frameTwo);
    };
  }, [cleanup, open, pathname]);

  async function closeMenu() {
    if (busyRef.current) return;
    if (mobile) {
      cleanup();
      return;
    }

    const source = sourceCloneRef.current;
    if (!source) return;
    busyRef.current = true;
    const duration = reducedMotion ? 0 : DURATION;
    const animations = pages.flatMap((page, index) => {
      const surface = index === 0 ? source : previewRefs.current[page];
      if (!surface) return [];
      return [animate(surface, {
        x: index === 0 ? 0 : window.innerWidth,
        scale: 1,
        clipPath: FULL_CLIP,
      }, { duration, ease: EASE })];
    });
    animationsRef.current = animations;
    await Promise.all(animations);
    cleanup();
  }

  async function selectPage(page: MenuPage) {
    if (busyRef.current) return;
    if (page === sourcePage && !mobile) {
      await closeMenu();
      return;
    }

    busyRef.current = true;
    const duration = reducedMotion ? 0 : DURATION;
    if (mobile) {
      const card = cardRefs.current[page];
      if (!card) {
        cleanup();
        return;
      }
      const rect = card.getBoundingClientRect();
      card.style.zIndex = "10";
      const animation = animate(card, {
        x: window.innerWidth / 2 - (rect.left + rect.width / 2),
        y: window.innerHeight / 2 - (rect.top + rect.height / 2),
        scale: 1 / 0.6,
      }, { duration, ease: EASE });
      animationsRef.current = [animation];
      await animation;
    } else {
      const animations = pages.flatMap((candidate, index) => {
        const surface = index === 0 ? sourceCloneRef.current : previewRefs.current[candidate];
        if (!surface) return [];
        return [animate(surface, {
          x: candidate === page ? 0 : -window.innerWidth,
          scale: candidate === page ? 1 : 0.86,
          clipPath: candidate === page ? FULL_CLIP : PREVIEW_CLIP,
        }, { duration, ease: EASE })];
      });
      animationsRef.current = animations;
      await Promise.all(animations);
    }

    if (page === sourcePage) {
      cleanup();
      return;
    }
    pendingPageRef.current = page;
    router.push(HREFS[page]);
  }

  return (
    <MenuContext.Provider value={{ openMenu }}>
      {children}
      <dialog
        ref={dialogRef}
        aria-label="Selecionar página"
        onCancel={(event) => {
          event.preventDefault();
          void closeMenu();
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-[url(/images/background-faus.jpg)] p-0 text-foreground"
      >
        {open && (mobile ? (
          <div className="flex h-full snap-x snap-mandatory items-center gap-[7.5vw] overflow-x-auto px-[20vw] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {pages.map((page, index) => (
              <div
                key={page}
                ref={(node) => { cardRefs.current[page] = node ?? undefined; }}
                className="relative h-[60dvh] w-[60vw] shrink-0 snap-center overflow-hidden"
              >
                <div
                  ref={index === 0 ? sourceHostRef : (node) => { previewRefs.current[page] = node ?? undefined; }}
                  inert
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 h-dvh w-screen origin-top-left scale-[0.6] overflow-hidden"
                >
                  {index === 0 ? null : previews[page]}
                </div>
                <button
                  type="button"
                  aria-label={"Abrir " + page}
                  onClick={() => void selectPage(page)}
                  className="absolute inset-0 h-full w-full focus-visible:outline-2 focus-visible:outline-offset-[-4px]"
                />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div ref={sourceHostRef} />
            {pages.slice(1).map((page) => (
              <div
                key={page}
                ref={(node) => { previewRefs.current[page] = node ?? undefined; }}
                inert
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-2 h-dvh w-screen origin-center overflow-hidden"
                style={{ clipPath: PREVIEW_CLIP }}
              >
                {previews[page]}
              </div>
            ))}
            {pages.map((page, index) => (
              <button
                key={page}
                type="button"
                aria-label={"Abrir " + page}
                onClick={() => void selectPage(page)}
                className="absolute top-[12.5dvh] z-5 h-[75dvh] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
                style={{
                  left: ((PREVIEW_START + index * (PREVIEW_WIDTH + PREVIEW_GAP)) * 100) + "vw",
                  width: (PREVIEW_WIDTH * 100) + "vw",
                }}
              />
            ))}
          </>
        ))}
      </dialog>
    </MenuContext.Provider>
  );
}

export function useMenu() {
  const context = useContext(MenuContext);
  if (!context) throw new Error("useMenu must be used inside MenuProvider");
  return context;
}
