"use client";
// Interior videos that slide past behind the hero. Free clips from Pexels (Pexels License),
// streamed from Pexels' servers: by Max Vakhtbovych, Rene Strgar and Kindel Media.
// They set the mood only: none of them is a Red Soil or partner project.
import { useEffect, useRef, useState } from "react";

// Each clip comes in a smaller file for phones. `still` is its poster picture.
const SLIDES = [
  { id: "7239172", room: "Living room and stairs", alt: "A grey living room with a sofa, a television wall and an open staircase", still: "apartment-chair-comfort-contemporary", large: "hd_1920_1080_25fps", small: "sd_960_540_25fps" },
  { id: "7533207", room: "Living room", alt: "A bright white living room with a corner sofa and a stone fireplace", still: "apartment-architecture-chair-comfort", large: "hd_1920_1080_30fps", small: "sd_960_540_30fps" },
  { id: "34874524", room: "Villa lounge", alt: "A white villa lounge with wide glass doors and a woven pendant light", still: "luxurious-villa", large: "1920_1080_25fps", small: "960_540_25fps" },
  { id: "7578540", room: "Open-plan kitchen", alt: "An open-plan kitchen with a long island, leading to a living area", still: "apartment-at-home-business-buy", large: "hd_1280_720_30fps", small: "sd_960_540_30fps" },
] as const;

const COUNT = SLIDES.length;
const EVERY_MS = 5000;
// The villa clip's files are numbered by size rather than named after the clip.
const VILLA_FILES: Record<string, string> = { "1920_1080_25fps": "14777096", "960_540_25fps": "14777092" };
const video = (id: string, size: string) => `https://videos.pexels.com/video-files/${id}/${VILLA_FILES[size] ?? id}${VILLA_FILES[size] ? "_" : "-"}${size}.mp4`;
const poster = (id: string, name: string) => `https://images.pexels.com/videos/${id}/${name}-${id}.jpeg?auto=compress&cs=tinysrgb&w=1280`;
const arrow = "absolute top-1/2 z-20 hidden size-12 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-4xl leading-none text-white/80 hover:bg-ink/50 hover:text-white md:grid";

export function HeroSlider() {
  // The clip on show, the one it is replacing, and which way they travel.
  const [{ index, last, forward }, setSlide] = useState({ index: 0, last: -1, forward: true });
  const [held, setHeld] = useState(false); // keyboard focus inside
  const [still, setStill] = useState(false);
  const [phone, setPhone] = useState<boolean | null>(null); // unknown until the page is running
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPhone(window.matchMedia("(max-width: 767px)").matches);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    setStill(reduced.matches);
    const change = () => setStill(reduced.matches);
    reduced.addEventListener("change", change);
    return () => reduced.removeEventListener("change", change);
  }, []);

  const show = (to: number, ahead: boolean) =>
    setSlide((now) => {
      const next = (to + COUNT) % COUNT;
      return next === now.index ? now : { index: next, last: now.index, forward: ahead };
    });

  // Keyed on the slide, so a line or arrow gives the new clip its full time.
  useEffect(() => {
    if (held || still) return;
    const timer = setTimeout(() => show(index + 1, true), EVERY_MS);
    return () => clearTimeout(timer);
  }, [index, held, still]);

  return (
    <div
      ref={box}
      role="region"
      aria-roledescription="carousel"
      aria-label="Interior videos"
      className="absolute inset-0"
      // A mouse click also focuses a button; only keyboard focus should hold the slides.
      onFocus={(e) => { if (e.target.matches(":focus-visible")) setHeld(true); }}
      onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) setHeld(false); }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") show(index + 1, true);
        if (e.key === "ArrowLeft") show(index - 1, false);
      }}
    >
      <ul className="absolute inset-0 overflow-hidden">
        {SLIDES.map((s, i) => {
          const motion =
            i === index ? (last < 0 ? "" : forward ? "slide-in-right" : "slide-in-left")
            : i === last ? (forward ? "slide-out-left" : "slide-out-right")
            : "invisible";
          // Only the clips on screen are loaded and played; the rest wait as pictures.
          const playing = phone !== null && !still && (i === index || i === last);
          return (
            <li key={s.id} className={`absolute inset-0 ${motion}`} aria-hidden={i !== index} aria-roledescription="slide" aria-label={`${i + 1} of ${COUNT}: ${s.room}`}>
              {playing ? (
                <video
                  src={video(s.id, phone ? s.small : s.large)}
                  poster={poster(s.id, s.still)}
                  autoPlay
                  muted
                  loop
                  playsInline
                  disableRemotePlayback
                  aria-label={s.alt}
                  className="h-full w-full object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={poster(s.id, s.still)} alt={s.alt} decoding="async" className="h-full w-full object-cover" />
              )}
            </li>
          );
        })}
      </ul>
      <p className="sr-only" aria-live={held || still ? "polite" : "off"}>{SLIDES[index].room}</p>
      {/* Darkens the videos so the white text stays readable. */}
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-black/55 via-black/60 to-black/45" />
      <button type="button" onClick={() => show(index - 1, false)} aria-label="Previous video" className={`${arrow} left-3`}>‹</button>
      <button type="button" onClick={() => show(index + 1, true)} aria-label="Next video" className={`${arrow} right-3`}>›</button>
      <div className="absolute inset-x-0 bottom-24 z-20 flex xl:bottom-3 justify-center gap-2">
        {SLIDES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => show(i, i > index)}
            aria-label={`Show ${s.room.toLowerCase()} video`}
            aria-current={i === index ? "true" : undefined}
            className="group grid h-6 w-10 cursor-pointer place-items-center sm:w-12"
          >
            <span className="block h-0.5 w-full overflow-hidden bg-white/40 group-hover:bg-white/70">
              {i === index && (
                // Restarts with the timer, so the line is full just as the clip changes.
                <span key={`${index}-${held}`} className={`block h-full bg-white ${held || still ? "" : "slide-progress"}`} style={{ animationDuration: `${EVERY_MS}ms` }} />
              )}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
