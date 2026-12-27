import type { TransitionBeforeSwapEvent } from "astro:transitions/client";

let navigated = false;
export const hasClientNavigation = () => navigated;

// Prepare collapsed CV panels before Astro restores the destination's scroll/anchor.
// This also covers a first visit to the CV from an article, before cv.ts has executed.
document.addEventListener("astro:before-swap", (event) => {
  const { newDocument, to } = event as TransitionBeforeSwapEvent;
  const pages = [
    ...newDocument.querySelectorAll<HTMLElement>("[data-file-page]"),
  ];
  if (!pages.length) return;
  let hash = to.hash.slice(1);
  try {
    hash = decodeURIComponent(hash);
  } catch {
    /* Keep malformed fragments inert. */
  }
  const selected = pages.find((page) => page.id === hash) ?? pages[0];
  pages.forEach((page) => {
    page.hidden = page !== selected;
  });
  const target = newDocument.getElementById(hash);
  if (target?.tagName === "DETAILS") target.setAttribute("open", "");
});
document.addEventListener("astro:after-swap", () => {
  navigated = true;
});

// Reveal complete reading units together. Without JS the page remains visible.
let observer: IntersectionObserver | undefined;
let coverObserver: IntersectionObserver | undefined;
function revealSections() {
  observer?.disconnect();
  coverObserver?.disconnect();
  const hero = document.querySelector(".cv-hero");
  if (hero && "IntersectionObserver" in window) {
    coverObserver = new IntersectionObserver(([entry]) => {
      document.body.toggleAttribute("data-reading", !entry.isIntersecting);
    }, { rootMargin: "-90px 0px 0px 0px" });
    coverObserver.observe(hero);
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  observer = new IntersectionObserver((items, instance) => {
    for (const item of items) {
      if (!item.isIntersecting) continue;
      item.target.classList.replace("waiting", "arrive");
      instance.unobserve(item.target);
    }
  }, { rootMargin: "0px 0px 6% 0px" });
  for (const node of document.querySelectorAll("[data-reveal]")) {
    if (node.getBoundingClientRect().bottom < 0 || node.classList.contains("arrive")) continue;
    node.classList.add("waiting");
    observer.observe(node);
  }
}
document.addEventListener("astro:page-load", revealSections);
document.addEventListener("astro:before-swap", () => observer?.disconnect());
revealSections();
