"use client";

import { useRef } from "react";

import type { ReactNode } from "react";

/**
 * Carrossel com scroll-snap nativo, sem dependência extra (o original usava Swiper via CDN,
 * incompatível com a CSP). As setas só rolam por um "slide" de largura.
 */
export function ArticleCarousel({ children }: { children: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);

  function scrollBy(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const slide = track.querySelector<HTMLElement>("[data-slide]");
    const amount = (slide?.offsetWidth ?? track.clientWidth) * direction;
    track.scrollBy({ left: amount, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <button
        type="button"
        onClick={() => scrollBy(-1)}
        aria-label="Matérias anteriores"
        className="absolute left-0 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/70 p-2 text-white sm:block"
      >
        ‹
      </button>
      <button
        type="button"
        onClick={() => scrollBy(1)}
        aria-label="Próximas matérias"
        className="absolute right-0 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/70 p-2 text-white sm:block"
      >
        ›
      </button>
    </div>
  );
}
