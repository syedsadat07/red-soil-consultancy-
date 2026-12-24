"use client";
// Real photographs, loaded from Unsplash (free to use, no attribution required).
// Each one fades open like a curtain as it scrolls into view, eases closer under the pointer,
// and, where asked, drifts slowly. All of that is skipped for people who prefer reduced motion.
import { useEffect, useRef } from "react";

const BASE = "https://images.unsplash.com/photo-";

export const PHOTOS = {
  livingCream: ["1705321963943-de94bb3f0dd3", "A bright living room with a cream sofa and tall windows"],
  livingWarm: ["1631679706909-1844bbd07221", "A warm, styled living room with soft lighting"],
  livingLounge: ["1616137148650-4aa14651e02b", "A modern lounge with a grey sofa and framed art"],
  kitchen: ["1602028915047-37269d1a73f7", "A modern white kitchen with a long island"],
  kitchenDark: ["1771371854543-bb274762389e", "A modular kitchen with wood and white cabinets"],
  bedroom: ["1765862835319-18fb6f8caff6", "A calm bedroom with a tailored headboard"],
  wardrobe: ["1672137233327-37b0c1049e77", "A fitted wardrobe with sliding doors, a round mirror and lit shelves"],
  demolition: ["1634586648651-f1fb9ec10d90", "A room stripped back to bare walls for renovation"],
  plastering: ["1731168273756-e02cae42265b", "A worker plastering a wall"],
  workers: ["1505798577917-a65157d3320a", "A tradesperson working on a home renovation"],
  finishedKitchen: ["1502005097973-6a7082348e28", "A renovated kitchen flooded with daylight"],
  bathroom: ["1781344334901-cfd593c38145", "A renovated bathroom with a glass shower"],
  bathroomMarble: ["1576698483491-8c43f0862543", "A marble bathroom with a round mirror"],
  painting: ["1789841417999-67a24a247c90", "Someone painting an interior wall"],
  civil: ["1718816281270-ed6ef8357859", "An interior under construction with scaffolding"],
  electrical: ["1635335874521-7987db781153", "A tidy electrical distribution board"],
  villa: ["1580587771525-78b9dba3b914", "A modern villa with a swimming pool"],
  villaWhite: ["1613977257592-4871e5fcd7c4", "A contemporary white villa at dusk"],
  apartments: ["1515263487990-61b07816b324", "A modern apartment building against the sky"],
  apartmentsRed: ["1643906652169-a750f3f70848", "A brick-red apartment block"],
  keys: ["1722487631997-cf1e0f92c2c4", "A hand holding up the keys to a new home"],
  viewing: ["1758691736979-ff263c04b3d1", "A couple being shown a bright, empty home"],
  couple: ["1616587896595-51352538155b", "A couple relaxing in their living room"],
  modernHome: ["1766603636700-e9d80473f40f", "A modern family home with a garden"],
  skyline: ["1627306036351-036986f292a9", "Apartment blocks and houses across an Indian city at sunset"],
  plots: ["1774697443203-0f54409d1613", "Marked-out plots of land beside a small town, seen from above"],
  farmland: ["1707814918972-ca6d93492fd4", "A country road running between green fields"],
  renovating: ["1741105820072-93a40ee4904c", "A home in the middle of renovation, walls opened up"],
  swatches: ["1667400104764-a5fd01a919b0", "A hand fanning out paint and material swatches"],
} as const;

export type PhotoName = keyof typeof PHOTOS;

export const photoUrl = (name: PhotoName, width: number) => `${BASE}${PHOTOS[name][0]}?auto=format&fit=crop&w=${width}&q=75`;

type Props = {
  name: PhotoName;
  className?: string;
  /** what the image takes up, so the browser fetches a sensible size */
  sizes?: string;
  /** a title laid over the foot of the picture */
  caption?: React.ReactNode;
  /** the order within a row, for a staggered reveal */
  index?: number;
  /** a slow, endless drift for large pictures */
  drift?: boolean;
  /** load at once, for pictures at the top of a page */
  eager?: boolean;
  /** where in the picture to keep in frame, as a CSS object-position */
  focus?: string;
  /** an alt text of your own */
  alt?: string;
};

export function Photo({ name, className = "", sizes = "(min-width: 1024px) 40vw, 90vw", caption, index = 0, drift, eager, focus, alt }: Props) {
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Pictures already on screen simply appear; only those further down open as they arrive.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    el.dataset.reveal = "wait";
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      el.style.setProperty("--d", `${Math.min(index, 5) * 110}ms`);
      el.dataset.reveal = "in";
    }, { threshold: 0.12 });
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [index]);

  const [, text] = PHOTOS[name];
  return (
    <figure ref={box} className={`photo ${drift ? "photo-drift" : ""} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoUrl(name, 1000)}
        srcSet={`${photoUrl(name, 500)} 500w, ${photoUrl(name, 800)} 800w, ${photoUrl(name, 1200)} 1200w, ${photoUrl(name, 1800)} 1800w`}
        sizes={sizes}
        alt={alt ?? text}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        style={focus ? { objectPosition: focus } : undefined}
      />
      {caption && <figcaption className="photo-cap">{caption}</figcaption>}
    </figure>
  );
}
