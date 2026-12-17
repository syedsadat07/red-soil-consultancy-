"use client";
// One finished 3D room for the service pages, drawn once from a fixed angle.
// The flat illustration stands in until it loads, or if 3D isn't possible.
import { useEffect, useRef, useState } from "react";
import type { ServiceId } from "@/lib/options";
import { RoomArt } from "./RoomArt";

export function Room3D({ service, label, className = "" }: { service: ServiceId; label: string; className?: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = holder.current;
    if (!container) return;
    let cancelled = false;
    let cleanup = () => {};
    let started = false;

    const start = async () => {
      const [{ createStage, hasWebGL }, { buildRoom, HEIGHT }] = await Promise.all([import("./three/stage"), import("./three/rooms")]);
      if (cancelled || !hasWebGL()) return;
      const stage = createStage(container, { shadows: window.innerWidth >= 768, onLost: () => setReady(false) });
      const room = buildRoom(service);
      room.update(1);
      stage.scene.add(room.group);
      const draw = () => {
        stage.resize();
        stage.look({ x: 0, y: HEIGHT / 2, z: -1.4, w: room.width + 0.2, h: HEIGHT + 0.2, yaw: -0.16, pitch: 0.14 }, { cx: 0.5, cy: 0.5, w: 0.94, h: 0.92 });
        stage.render(true);
      };
      const sizes = new ResizeObserver(draw);
      sizes.observe(container);
      draw();
      setReady(true);
      cleanup = () => {
        sizes.disconnect();
        stage.dispose();
      };
    };

    // Don't load 3D for a room the visitor never gets near.
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started) return;
      started = true;
      near.disconnect();
      start().catch((err) => console.error("3D room unavailable", err));
    }, { rootMargin: "200px" });
    near.observe(container);

    return () => { cancelled = true; near.disconnect(); cleanup(); };
  }, [service]);

  return (
    <div role="img" aria-label={label} className={`relative overflow-hidden rounded-xl bg-[radial-gradient(120%_100%_at_60%_10%,#3a3a3d,#1d1d1f_75%)] ${className}`}>
      {!ready && <RoomArt service={service} className="absolute inset-0 h-full w-full" />}
      <div ref={holder} className="absolute inset-0" />
    </div>
  );
}
