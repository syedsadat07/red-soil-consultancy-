"use client";
// A furnished 3BHK drawn in 3D from one fixed angle. Nothing moves; the scene is
// drawn once, and again only if its box changes size.
import { useEffect, useRef, useState } from "react";
import { RoomArt } from "./RoomArt";

export function PlanOrbit({ caption }: { caption: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = holder.current;
    if (!container) return;
    let cancelled = false;
    let cleanup = () => {};

    const start = async () => {
      const [{ createStage, hasWebGL }, { buildPlan }, THREE] = await Promise.all([
        import("./three/stage"), import("./three/plan"), import("three"),
      ]);
      if (cancelled || !hasWebGL()) return;
      const stage = createStage(container, { shadows: window.innerWidth >= 768, onLost: () => setReady(false) });
      const plan = buildPlan();
      plan.update(1);
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.11;
      ground.receiveShadow = true;
      stage.scene.add(ground, plan.group);

      const draw = () => {
        stage.resize();
        stage.look({ x: 0, y: 0.2, z: 0.3, w: 15.4, h: 10.6, yaw: -0.3, pitch: 0.95 }, { cx: 0.5, cy: 0.5, w: 0.98, h: 0.98 });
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

    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      start().catch((err) => console.error("3D plan unavailable", err));
    }, { rootMargin: "300px" });
    near.observe(container);

    return () => { cancelled = true; near.disconnect(); cleanup(); };
  }, []);

  return (
    <figure>
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[radial-gradient(90%_90%_at_50%_35%,#ab9d8e,#8d7f70)] lg:aspect-[16/9]">
        {!ready && <RoomArt service="home-interiors" className="absolute inset-0 h-full w-full" />}
        <div ref={holder} role="img" aria-label="A furnished 3BHK floor plan shown as a cutaway from above" className="absolute inset-0" />
      </div>
      <figcaption className="mt-3 text-sm text-muted">{caption}</figcaption>
    </figure>
  );
}
