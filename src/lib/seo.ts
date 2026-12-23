// What search engines and link previews are told about each public page.
import type { Metadata } from "next";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export const SITE_TITLE = "Red Soil | Home Interiors, Renovation & Real Estate in Bengaluru";
export const SITE_DESCRIPTION = "Home interiors, renovation or property in Bengaluru (Bangalore)? Tell Red Soil what you need and we connect you with suitable providers. No consultancy fee.";

/** Shared by every page. Next.js replaces openGraph as a whole, so each page needs the full set. */
export const OPEN_GRAPH = { type: "website", siteName: "Red Soil", locale: "en_IN" } as const;

// The sharing picture drawn in app/opengraph-image.tsx. A page that sets its own openGraph has to name it.
const SHARE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "Red Soil: Your Space. Our Expertise. The Right Connection." };

/** Title, description, the page's one true address, and the same address for shared links. */
export function pageMeta({ title, description, path }: { title: Metadata["title"]; description: string; path: string }): Metadata {
  return { title, description, alternates: { canonical: path }, openGraph: { ...OPEN_GRAPH, url: path, images: [SHARE_IMAGE] } };
}
