import { CaseGallery } from "@/components/case-gallery";
import { SiteHeader } from "@/components/header";
import { PageTransition } from "@/components/page-transition";
import { caseStudies } from "@/data/case-studies";

const additionalImages = [
  ["faus-01.jpeg", "Mike Faüs 01"],
  ["faus-02.jpeg", "Mike Faüs 02"],
  ["faus-03.jpeg", "Mike Faüs 03"],
  ["faus-04.jpeg", "Mike Faüs 04"],
  ["faus-05.jpeg", "Mike Faüs 05"],
  ["faus-06.jpeg", "Mike Faüs 06"],
  ["faus-07.jpeg", "Mike Faüs 07"],
  ["faus-08.jpeg", "Mike Faüs 08"],
  ["faus-09.jpeg", "Mike Faüs 09"],
  ["faus-10.jpeg", "Mike Faüs 10"],
  ["faus-11.jpeg", "Mike Faüs 11"],
] as const;

const galerieItems = [
  ...caseStudies.map((project) => ({
    id: project.id,
    title: project.title,
    href: project.href,
    image: {
      src: "image" in project ? project.image.src : project.video.poster,
      alt: project.title,
    },
  })),
  ...additionalImages.map(([file, title]) => ({
    id: file,
    title,
    href: "/galerie",
    image: {
      src: `/images/cases/${file}`,
      alt: title,
    },
  })),
];

export function GaleriePage() {
  return (
    <PageTransition>
      <SiteHeader
        brand={["MIKE", "FAÜS"]}
        menuHref="/galerie"
        contactHref="mailto:you@example.com"
      />

      <main className="md:flex md:h-[calc(100dvh-var(--header-height))] md:min-h-0 md:flex-col">
        <div className="grid shrink-0 grid-cols-[repeat(var(--layout-columns),minmax(0,1fr))] items-end gap-(--layout-gap) px-(--page-gutter) pt-8 pb-16 md:pt-10 md:pb-8">
          <h1
            id="galerie-title"
            className="col-span-full text-[clamp(56px,6.26vw,120px)] leading-none font-normal tracking-[-0.04em] md:col-span-3 desktop:col-span-8"
          >
            galerie
          </h1>
          <p className="col-span-full mt-8 max-w-56 text-xs/none uppercase md:col-start-4 md:col-span-3 md:mt-0 desktop:col-start-9 desktop:col-span-3">
            Une sélection de peintures et d’explorations. Cliquez sur l’image
            pour l’agrandir
          </p>
        </div>

        <CaseGallery items={galerieItems} variant="galerie" />
      </main>
    </PageTransition>
  );
}
