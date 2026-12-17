// The five interiors, one per service. Each room is drawn around its own origin:
// x is centred, y = 0 is the floor, z runs from 0 (open front) to -DEPTH.
import * as THREE from "three";
import type { ServiceId } from "@/lib/options";
import {
  C, Timeline, bake, ball, box, canvasTexture, checkerFloor, clamp01, cyl, glow, group, mat, plankFloor, plant, ring, soft,
} from "./kit";

export const DEPTH = 3.6;
export const HEIGHT = 3.4;

export type Room = { group: THREE.Group; width: number; update: (r: number) => void };

type Built = { g: THREE.Group; t: Timeline; wall: THREE.MeshLambertMaterial };

function shell(width: number, wallColor: number, floor: THREE.Material): Built {
  const wall = new THREE.MeshLambertMaterial({ color: wallColor });
  const g = new THREE.Group();
  g.add(
    box([width, HEIGHT, 0.12], [0, HEIGHT / 2, -DEPTH - 0.06], wall),
    box([0.08, HEIGHT, DEPTH], [-width / 2 + 0.04, HEIGHT / 2, -DEPTH / 2], wall),
    box([0.08, HEIGHT, DEPTH], [width / 2 - 0.04, HEIGHT / 2, -DEPTH / 2], wall),
    box([width, 0.04, DEPTH], [0, -0.02, -DEPTH / 2], floor),
    box([width - 0.16, 0.12, 0.03], [0, 0.06, -DEPTH + 0.02], mat(C.ivory)),
  );
  return { g, t: new Timeline(), wall };
}

/** A warm lamp for the room; brightens as the room is finished. */
function lamp({ g, t }: Built, at: [number, number, number], full = 7) {
  const light = new THREE.PointLight(0xffd9a8, full * 0.45, 7, 1.6);
  light.position.set(...at);
  g.add(light);
  t.onUpdate((r) => (light.intensity = full * (0.45 + 0.55 * clamp01(r))));
}

function sky(width: number, height: number, top = "#9fc3cf", bottom = "#f6d9b0") {
  const texture = canvasTexture(64, 256, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 256);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture }));
}

function windowFrame(width: number, height: number, color = C.ivory) {
  const m = mat(color, 0.6);
  return group([0, 0, 0],
    box([width + 0.16, 0.08, 0.1], [0, height / 2, 0], m),
    box([width + 0.16, 0.12, 0.2], [0, -height / 2, 0.04], m),
    box([0.08, height, 0.1], [-width / 2, 0, 0], m),
    box([0.08, height, 0.1], [width / 2, 0, 0], m),
    box([0.05, height, 0.06], [0, 0, 0], m),
    box([width, 0.05, 0.06], [0, height * 0.12, 0], m),
  );
}

function picture(w: number, h: number, bg: string, shape: string) {
  const texture = canvasTexture(128, 160, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 128, 160);
    ctx.fillStyle = shape;
    ctx.beginPath();
    ctx.arc(64, 74, 34, Math.PI, 0);
    ctx.rect(30, 74, 68, 56);
    ctx.fill();
  });
  return group([0, 0, 0],
    box([w + 0.08, h + 0.08, 0.05], [0, 0, 0], mat(C.walnut, 0.5)),
    new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: texture })).translateZ(0.031),
  );
}

// --- Home interiors: a living room that furnishes itself -------------------

function livingRoom(width: number): Built {
  const room = shell(width, 0xeedfc8, plankFloor(width, DEPTH, ["#b98d5f", "#ad8055", "#c29a6c"]));
  const { g, t } = room;
  const back = -DEPTH + 0.02;

  g.add(sky(1.9, 1.7).translateX(1.35).translateY(1.95).translateZ(back + 0.01));
  const frame = windowFrame(1.9, 1.7);
  frame.position.set(1.35, 1.95, back + 0.03);
  g.add(frame);

  for (const side of [-1, 1]) {
    const curtain = group([1.35 + side * 1.15, 3.05, back + 0.14]);
    for (let i = 0; i < 4; i++) curtain.add(cyl(0.07, 0.085, 2.75, [(i - 1.5) * 0.11, -1.38, (i % 2) * 0.04], mat(C.clay, 1), 10));
    g.add(t.add(curtain, 0.05, 0.45, { grow: [0.5, 0.02, 1] }));
  }

  // sofa
  const orange = mat(C.soil, 0.95);
  const deep = mat(0xc9581a, 0.95);
  const sofa = group([1.2, 0, -2.75],
    soft([2.7, 0.34, 0.95], [0, 0.3, 0], deep),
    soft([2.7, 0.62, 0.24], [0, 0.72, -0.38], orange, 0.1),
    soft([0.24, 0.42, 0.95], [-1.35, 0.55, 0], orange, 0.1),
    soft([0.24, 0.42, 0.95], [1.35, 0.55, 0], orange, 0.1),
    ...[-1.15, 1.15].map((x) => cyl(0.04, 0.025, 0.14, [x, 0.07, 0.32], mat(C.walnut))),
  );
  g.add(sofa);
  [-0.82, 0, 0.82].forEach((x, i) => sofa.add(t.add(soft([0.8, 0.2, 0.68], [x, 0.56, 0.1], orange, 0.09), 0.05 + i * 0.07, 0.4 + i * 0.07)));
  [[-0.95, C.ivory], [-0.5, C.clay], [0.92, C.sand]].forEach(([x, color], i) => {
    const pillow = soft([0.46, 0.4, 0.16], [x, 0.86, -0.18], mat(color, 1), 0.08);
    pillow.rotation.z = (i - 1) * 0.12;
    sofa.add(t.add(pillow, 0.3 + i * 0.08, 0.66 + i * 0.08, { from: [0, 1.4, 0], turn: [0, 0, 1.4], bounce: true }));
  });

  const rug = group([0.9, 0.015, -1.65],
    box([3.6, 0.025, 1.9], [0, 0, 0], mat(C.ivory, 1)),
    box([3.2, 0.03, 1.5], [0, 0, 0], mat(C.sand, 1)),
    box([3.05, 0.035, 1.35], [0, 0, 0], mat(C.ivory, 1)),
  );
  g.add(t.add(rug, 0.1, 0.5, { grow: [0.02, 1, 1] }));

  const table = group([0.75, 0, -1.6],
    cyl(0.55, 0.55, 0.08, [0, 0.42, 0], mat(C.walnut, 0.4)),
    cyl(0.08, 0.22, 0.38, [0, 0.19, 0], mat(C.walnut, 0.4)),
    box([0.34, 0.05, 0.25], [-0.16, 0.49, 0.05], mat(C.clay)),
    box([0.3, 0.04, 0.22], [-0.15, 0.535, 0.05], mat(C.ivory)),
    cyl(0.07, 0.11, 0.24, [0.22, 0.58, -0.08], mat(C.sage, 0.3)),
    ball(0.09, [0.22, 0.79, -0.08], mat(C.soil)),
  );
  g.add(t.add(table, 0.25, 0.65, { from: [0, 2.2, 0], bounce: true }));

  // fluted sideboard and TV on the left
  const unit = group([-2.35, 0, -DEPTH + 0.35], box([2, 0.55, 0.5], [0, 0.42, 0], mat(C.walnut, 0.5)));
  for (let i = 0; i < 18; i++) unit.add(cyl(0.028, 0.028, 0.5, [-0.94 + i * 0.11, 0.42, 0.26], mat(C.oak, 0.5), 8));
  unit.add(cyl(0.11, 0.08, 0.34, [-0.72, 0.87, 0], mat(C.ivory, 0.3)), box([0.5, 0.05, 0.3], [0.62, 0.72, 0], mat(C.sand)));
  g.add(t.add(unit, 0.15, 0.55, { from: [-2.5, 0, 0] }));
  g.add(t.add(group([-2.35, 1.6, back + 0.05],
    box([1.6, 0.92, 0.06], [0, 0, 0], mat(C.ink, 0.25)),
    box([1.5, 0.82, 0.01], [0, 0, 0.035], mat(0x39423d, 0.15)),
  ), 0.35, 0.7, { grow: [0, 0, 1] }));

  [[-0.62, 2.55, "#f3eee5", "#8b4938", 0.5, 0.62], [-0.55, 1.75, "#c4a77d", "#f3eee5", 0.38, 0.48], [-3.3, 2.6, "#e56c1f", "#f3eee5", 0.36, 0.46]]
    .forEach(([x, y, bg, fg, w, h], i) => {
      const art = picture(w as number, h as number, bg as string, fg as string);
      art.position.set(x as number, y as number, back + 0.04);
      g.add(t.add(art, 0.45 + i * 0.09, 0.75 + i * 0.09, { grow: [0, 0, 1], turn: [0, 0, 0.5], bounce: true }));
    });

  const floorLamp = group([3.15, 0, -2.3],
    cyl(0.2, 0.22, 0.05, [0, 0.025, 0], mat(C.ink, 0.4)),
    cyl(0.018, 0.018, 1.7, [0, 0.88, 0], mat(C.ink, 0.4)),
    cyl(0.18, 0.3, 0.34, [0, 1.86, 0], glow(0xf7ddb0, 0.55)),
  );
  g.add(t.add(floorLamp, 0.4, 0.75, { from: [1.4, 0, 0] }));

  const pendant = group([-0.1, 3.4, -1.7],
    cyl(0.008, 0.008, 0.7, [0, -0.35, 0], mat(C.ink)),
    ring(0.42, 0.035, [0, -0.72, 0], glow(0xffe2b0, 0.9)),
  );
  pendant.children[1].rotation.x = Math.PI / 2;
  g.add(t.add(pendant, 0.55, 0.9, { from: [0, 1.4, 0] }));

  g.add(t.add(plant([-width / 2 + 0.55, 0, -1.2], 1.25), 0.5, 0.85, { grow: [0, 0, 0], bounce: true }));
  g.add(t.add(plant([width / 2 - 0.45, 0, -3.15], 0.85), 0.6, 0.95, { grow: [0, 0, 0], bounce: true }));

  lamp(room, [0.2, 2.7, -1.5], 8);
  return room;
}

// --- Home renovation: raw plaster becomes a modular kitchen ----------------

function kitchen(width: number): Built {
  const room = shell(width, 0xa9a295, checkerFloor(width, DEPTH, "#d8cfc0", "#bcae99"));
  const { g, t, wall } = room;
  const back = -DEPTH + 0.02;
  const raw = new THREE.Color(0xa9a295);
  const painted = new THREE.Color(0xdfe6dc);
  t.onUpdate((r) => wall.color.lerpColors(raw, painted, clamp01((r - 0.05) / 0.5)));

  // tiled splashback, laid one tile at a time
  const columns = 17;
  const size = 0.27;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < columns; col++) {
      const tile = box([size - 0.02, size - 0.02, 0.03], [-2.7 + col * size, 1.18 + row * size, back + 0.02],
        mat((row + col) % 5 === 0 ? C.clay : (row * col) % 3 ? 0xf4efe6 : 0xe6dccb, 0.25));
      const start = 0.12 + (col / columns) * 0.4 + row * 0.04;
      g.add(t.add(tile, start, start + 0.14, { from: [0, 0, 1.2], turn: [1.6, 0, 0] }));
    }
  }

  const front = mat(C.clay, 0.6);
  const handle = mat(C.sand, 0.3, { metalness: 0.7 });
  for (let i = 0; i < 6; i++) {
    const x = -2.3 + i * 0.77;
    const cabinet = group([x, 0, -DEPTH + 0.38],
      box([0.75, 0.86, 0.62], [0, 0.45, 0], mat(C.walnut, 0.6)),
      soft([0.71, 0.8, 0.05], [0, 0.45, 0.32], front, 0.02),
      box([0.24, 0.03, 0.04], [0, 0.74, 0.37], handle),
    );
    g.add(t.add(cabinet, 0.02 + i * 0.05, 0.3 + i * 0.05, { from: [0, -1.1, 0], bounce: true }));
  }
  g.add(t.add(soft([4.75, 0.09, 0.7], [-0.375, 0.93, -DEPTH + 0.38], mat(0xf1ece2, 0.2), 0.02), 0.34, 0.62, { from: [0, 1.6, 0] }));

  for (const [i, x] of [-2.28, -1.4, 0.95, 1.83].entries()) {
    const upper = group([x, 2.4, -DEPTH + 0.24],
      soft([0.84, 0.72, 0.42], [0, 0, 0], mat(0xf6f1e8, 0.5), 0.02),
      box([0.04, 0.24, 0.04], [i % 2 ? -0.32 : 0.32, -0.18, 0.23], handle),
    );
    g.add(t.add(upper, 0.46 + i * 0.06, 0.72 + i * 0.06, { from: [0, 1.5, 0] }));
  }

  g.add(t.add(group([-0.23, 0, -DEPTH + 0.3],
    box([0.86, 0.14, 0.46], [0, 2.14, 0], mat(C.ink, 0.3, { metalness: 0.6 })),
    box([0.34, 0.86, 0.26], [0, 2.63, -0.08], mat(C.ink, 0.3, { metalness: 0.6 })),
  ), 0.55, 0.85, { from: [0, 1.6, 0] }));
  const hob = group([-0.23, 0.99, -DEPTH + 0.42], box([0.7, 0.02, 0.45], [0, 0, 0], mat(C.ink, 0.1)));
  for (const x of [-0.18, 0.18]) {
    const burner = ring(0.11, 0.015, [x, 0.02, 0], mat(C.stone, 0.4));
    burner.rotation.x = Math.PI / 2;
    hob.add(burner);
  }
  hob.add(cyl(0.15, 0.13, 0.17, [0.18, 0.11, 0], mat(C.soil, 0.3)));
  g.add(t.add(hob, 0.62, 0.84, { from: [0, 1, 0], bounce: true }));

  const tap = group([1.45, 0.98, -DEPTH + 0.2], cyl(0.025, 0.025, 0.34, [0, 0.17, 0], handle), box([0.04, 0.04, 0.24], [0, 0.34, 0.1], handle));
  g.add(t.add(tap, 0.68, 0.86, { grow: [1, 0, 1] }), t.add(box([0.6, 0.02, 0.4], [1.45, 0.985, -DEPTH + 0.44], mat(C.stone, 0.2, { metalness: 0.8 })), 0.64, 0.8, { grow: [0, 1, 0] }));

  // island and stools
  const island = group([-0.6, 0, -1.25],
    box([2.3, 0.86, 0.7], [0, 0.43, 0], mat(C.walnut, 0.5)),
    soft([2.55, 0.09, 0.95], [0, 0.91, 0.04], mat(0xf1ece2, 0.2), 0.03),
    cyl(0.2, 0.13, 0.13, [-0.6, 1.02, 0], mat(C.ivory, 0.4)),
    ...[[-0.66, C.soil], [-0.53, 0x8fa35a], [-0.6, C.soil]].map(([x, color], i) => ball(0.08, [x, 1.1 + (i === 2 ? 0.08 : 0), (i - 1) * 0.05], mat(color))),
  );
  g.add(t.add(island, 0.4, 0.75, { from: [0, -1.2, 1] }));
  for (const [i, x] of [-1.35, -0.6, 0.15].entries()) {
    const stool = group([x, 0, -0.55],
      cyl(0.22, 0.2, 0.09, [0, 0.66, 0], mat(C.soil, 0.9)),
      ...[[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]].map(([lx, lz]) => cyl(0.018, 0.018, 0.62, [lx, 0.31, lz], mat(C.ink, 0.4), 8)),
    );
    g.add(t.add(stool, 0.6 + i * 0.07, 0.86 + i * 0.07, { from: [2.6, 0, 0], bounce: true }));
  }
  for (const [i, x] of [-1.2, 0].entries()) {
    const pendant = group([x, HEIGHT, -1.25],
      cyl(0.008, 0.008, 1, [0, -0.5, 0], mat(C.ink)),
      cyl(0.07, 0.24, 0.24, [0, -1.08, 0], mat(C.soil, 0.4)),
      ball(0.09, [0, -1.2, 0], glow(0xffe6b8, 1)),
    );
    g.add(t.add(pendant, 0.66 + i * 0.08, 0.95, { from: [0, 1.5, 0], bounce: true }));
  }

  // fridge
  g.add(t.add(group([2.95, 0, -DEPTH + 0.45],
    soft([0.95, 2.3, 0.75], [0, 1.15, 0], mat(0xcfd2cd, 0.25, { metalness: 0.6 }), 0.05),
    box([0.035, 0.6, 0.05], [-0.34, 1.55, 0.4], mat(C.ink, 0.3)),
    box([0.93, 0.015, 0.01], [0, 0.95, 0.38], mat(C.ink)),
  ), 0.3, 0.66, { from: [2, 0, 0] }));

  // the builder's ladder and paint leave as the work finishes
  const ladder = group([-3.05, 0, -2.2]);
  for (const x of [-0.26, 0.26]) ladder.add(box([0.06, 2.3, 0.06], [x, 1.15, 0], mat(C.soil, 0.6)));
  for (let i = 1; i < 7; i++) ladder.add(box([0.52, 0.05, 0.1], [0, i * 0.33, 0], mat(C.soil, 0.6)));
  ladder.rotation.x = -0.14;
  g.add(t.add(ladder, 0.55, 0.9, { from: [-2.8, 0, 0], exit: true }));
  g.add(t.add(group([-2.55, 0, -1.3], cyl(0.2, 0.18, 0.34, [0, 0.17, 0], mat(C.stone, 0.4)), cyl(0.18, 0.18, 0.02, [0, 0.35, 0], mat(0xdfe6dc))), 0.55, 0.88, { from: [-2.8, 0, 0], exit: true }));
  g.add(t.add(plant([-width / 2 + 0.55, 0, -2.6], 1), 0.82, 1, { grow: [0, 0, 0], bounce: true }));

  lamp(room, [0, 2.8, -1.4], 8);
  return room;
}

// --- Buy a property: the front door opens --------------------------------

function entrance(width: number): Built {
  const room = shell(width, 0xe4d2b8, checkerFloor(width, DEPTH, "#e9e1d2", "#8b4938"));
  const { g, t } = room;
  const back = -DEPTH + 0.02;

  const daylight = sky(1.2, 2.45, "#bfe0e8", "#fff0cf");
  daylight.position.set(-0.5, 1.23, back + 0.01);
  g.add(daylight);
  g.add(
    box([0.12, 2.55, 0.16], [-1.16, 1.27, back + 0.06], mat(C.walnut, 0.5)),
    box([0.12, 2.55, 0.16], [0.16, 1.27, back + 0.06], mat(C.walnut, 0.5)),
    box([1.44, 0.12, 0.16], [-0.5, 2.55, back + 0.06], mat(C.walnut, 0.5)),
  );
  // hinged on the left so it swings into the room
  const door = group([-1.1, 0, back + 0.1],
    box([1.2, 2.46, 0.08], [0.6, 1.23, 0], mat(C.clay, 0.5)),
    box([0.86, 0.9, 0.02], [0.6, 1.76, 0.05], mat(0x7a3f30, 0.5)),
    box([0.86, 0.9, 0.02], [0.6, 0.64, 0.05], mat(0x7a3f30, 0.5)),
    ball(0.055, [1.04, 1.18, 0.09], mat(C.sand, 0.25, { metalness: 0.8 })),
  );
  door.userData.keep = true;
  g.add(door);
  t.onUpdate((r) => (door.rotation.y = -1.35 * clamp01((r - 0.2) / 0.55)));

  g.add(t.add(box([1.1, 0.02, 2.5], [-0.5, 0.012, -2.2], mat(C.sand, 1)), 0.15, 0.55, { grow: [1, 1, 0.02] }));

  const consoleTable = group([1.35, 0, -DEPTH + 0.3],
    box([1.25, 0.08, 0.42], [0, 0.86, 0], mat(C.walnut, 0.4)),
    box([1.25, 0.05, 0.42], [0, 0.32, 0], mat(C.walnut, 0.4)),
    ...[-0.57, 0.57].map((x) => box([0.05, 0.86, 0.36], [x, 0.43, 0], mat(C.walnut, 0.4))),
    cyl(0.1, 0.15, 0.36, [-0.32, 1.08, 0], mat(C.ivory, 0.35)),
    box([0.42, 0.16, 0.3], [0.2, 0.43, 0], mat(C.soil)),
  );
  g.add(t.add(consoleTable, 0.1, 0.45, { from: [1.8, 0, 0] }));
  g.add(t.add(group([1.35, 1.82, back + 0.05],
    ring(0.48, 0.045, [0, 0, 0], mat(C.sand, 0.3, { metalness: 0.8 })),
    new THREE.Mesh(new THREE.CircleGeometry(0.47, 40), mat(0xbfd2d4, 0.05, { metalness: 0.4 })),
  ), 0.3, 0.65, { grow: [0, 0, 1], bounce: true }));

  const bench = group([1.65, 0, -1.55],
    soft([0.5, 0.18, 1.1], [0, 0.48, 0], mat(C.leaf, 1), 0.07),
    ...[-0.45, 0.45].map((z) => box([0.42, 0.4, 0.06], [0, 0.2, z], mat(C.walnut, 0.5))),
  );
  g.add(t.add(bench, 0.45, 0.78, { from: [1.6, 0, 0], bounce: true }));

  const gold = mat(C.soil, 0.25, { metalness: 0.75, emissive: C.soil, emissiveIntensity: 0.25 });
  const key = group([0.55, 1.65, -1.1],
    ring(0.2, 0.055, [0, 0.3, 0], gold),
    box([0.09, 0.62, 0.07], [0, -0.2, 0], gold),
    box([0.2, 0.08, 0.07], [0.12, -0.46, 0], gold),
    box([0.15, 0.08, 0.07], [0.1, -0.3, 0], gold),
  );
  key.rotation.z = 0.5;
  g.add(t.add(key, 0.5, 0.95, { from: [0, 2.2, 0.5], turn: [0, Math.PI * 4, 0] }));
  g.add(t.add(plant([-width / 2 + 0.5, 0, -1.6], 1.15), 0.4, 0.75, { grow: [0, 0, 0], bounce: true }));

  lamp(room, [0.3, 2.8, -1.4], 7);
  return room;
}

// --- Sell a property: a bedroom staged to be shown -------------------------

function bedroom(width: number): Built {
  const room = shell(width, 0xc6d0c0, plankFloor(width, DEPTH, ["#c9a477", "#bd966a", "#d1b086"]));
  const { g, t } = room;
  const back = -DEPTH + 0.02;

  const head = group([-0.45, 0, back + 0.08]);
  for (let i = 0; i < 9; i++) head.add(soft([0.22, 1.5, 0.12], [-0.92 + i * 0.23, 0.95, 0], mat(C.clay, 1), 0.06));
  g.add(t.add(head, 0.05, 0.4, { grow: [1, 0, 1] }));
  g.add(
    box([2.05, 0.28, 2.15], [-0.45, 0.2, -2.45], mat(C.walnut, 0.5)),
    soft([1.95, 0.26, 2.05], [-0.45, 0.47, -2.45], mat(C.white, 1), 0.1),
  );
  g.add(t.add(soft([2.02, 0.12, 1.35], [-0.45, 0.65, -2.08], mat(C.ivory, 1), 0.05), 0.15, 0.55, { from: [0, 0.4, 2], grow: [1, 1, 0.05] }));
  g.add(t.add(soft([2.06, 0.13, 0.45], [-0.45, 0.67, -1.65], mat(C.soil, 1), 0.05), 0.4, 0.7, { from: [-2.6, 0, 0] }));
  for (const [i, x] of [-0.9, 0].entries()) {
    g.add(t.add(soft([0.75, 0.2, 0.45], [x, 0.72, -3.1], mat(i ? C.sand : C.white, 1), 0.1), 0.35 + i * 0.1, 0.65 + i * 0.1, { from: [0, 1.3, 0], bounce: true }));
  }
  for (const [i, x] of [-1.85, 0.95].entries()) {
    const side = group([x, 0, -3.25],
      box([0.48, 0.46, 0.4], [0, 0.23, 0], mat(C.walnut, 0.4)),
      cyl(0.03, 0.07, 0.24, [0, 0.58, 0], mat(C.sand, 0.3)),
      cyl(0.12, 0.2, 0.22, [0, 0.8, 0], glow(0xf7ddb0, 0.6)),
    );
    g.add(t.add(side, 0.45 + i * 0.1, 0.75 + i * 0.1, { from: [0, 1.6, 0], bounce: true }));
  }

  // wardrobe along the right wall with sliding doors
  const robe = group([width / 2 - 0.32, 0, -2.6], box([0.5, 2.5, 1.7], [0, 1.25, 0], mat(C.walnut, 0.6)));
  const doorA = box([0.04, 2.4, 0.83], [-0.28, 1.25, -0.42], mat(C.ivory, 0.5));
  const doorB = box([0.04, 2.4, 0.83], [-0.3, 1.25, 0.42], mat(C.sand, 0.5));
  doorA.userData.keep = doorB.userData.keep = true;
  robe.add(doorA, doorB);
  g.add(t.add(robe, 0.1, 0.45, { from: [1.2, 0, 0] }));
  t.onUpdate((r) => (doorA.position.z = -0.42 + 0.55 * Math.sin(Math.PI * clamp01((r - 0.45) / 0.55))));

  const art = picture(0.5, 0.64, "#f3eee5", "#e56c1f");
  art.position.set(-0.45, 2.45, back + 0.05);
  g.add(t.add(art, 0.55, 0.85, { grow: [0, 0, 1], bounce: true }));

  const signTexture = canvasTexture(256, 160, (ctx) => {
    ctx.fillStyle = "#e56c1f";
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = "#171c19";
    ctx.font = "600 52px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("For sale", 128, 98);
  });
  const sign = group([1.35, 0, -0.95],
    cyl(0.03, 0.03, 0.85, [0, 0.42, 0], mat(C.ink)),
    box([0.8, 0.5, 0.05], [0, 1.05, 0], mat(C.soil)),
    new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.475), new THREE.MeshBasicMaterial({ map: signTexture })).translateY(1.05).translateZ(0.027),
  );
  g.add(t.add(sign, 0.65, 0.98, { from: [0, 2.6, 0], turn: [0, -Math.PI * 2, 0] }));
  g.add(t.add(plant([-width / 2 + 0.45, 0, -1.2], 0.9), 0.5, 0.85, { grow: [0, 0, 0], bounce: true }));

  lamp(room, [-0.3, 2.7, -1.6], 6);
  return room;
}

// --- Property investment: a study looking out at a growing city ------------

function study(width: number): Built {
  const room = shell(width, 0xb0735c, plankFloor(width, DEPTH, ["#8a6444", "#7c583b", "#966d4a"]));
  const { g, t } = room;
  const back = -DEPTH + 0.02;

  const view = sky(3.5, 2.3, "#6f93a8", "#f7c98f");
  view.position.set(0, 1.85, back + 0.01);
  g.add(view);
  const heights = [0.7, 1.05, 0.85, 1.45, 1.1, 1.8, 1.3, 2.05];
  heights.forEach((h, i) => {
    const tower = group([-1.54 + i * 0.44, 0.7, back + 0.05], box([0.3, h, 0.06], [0, h / 2, 0], mat(i % 3 === 1 ? C.clay : C.section, 0.8)));
    for (let y = 0.14; y < h - 0.08; y += 0.2) for (const x of [-0.07, 0.07]) tower.add(box([0.06, 0.08, 0.01], [x, y, 0.035], glow(0xffdf9e, 0.8)));
    g.add(t.add(tower, 0.05 + i * 0.07, 0.4 + i * 0.07, { grow: [1, 0.02, 1] }));
  });
  const frame = windowFrame(3.5, 2.3, C.ink);
  frame.position.set(0, 1.85, back + 0.12);
  g.add(frame);

  const desk = group([-0.25, 0, -2.1],
    soft([2, 0.09, 0.85], [0, 0.82, 0], mat(C.oak, 0.4), 0.03),
    ...[-0.88, 0.88].map((x) => box([0.06, 0.8, 0.7], [x, 0.4, 0], mat(C.ink, 0.4))),
    box([0.55, 0.03, 0.36], [-0.3, 0.88, 0.1], mat(C.stone, 0.3, { metalness: 0.6 })),
    box([0.55, 0.36, 0.02], [-0.3, 1.06, -0.09], mat(C.ink, 0.2)),
  );
  g.add(t.add(desk, 0.1, 0.45, { from: [0, 2.4, 0], bounce: true }));

  // scale model of a building on the desk
  const model = group([0.38, 0.87, -2.1], box([0.62, 0.04, 0.45], [0, 0, 0], mat(C.ivory)));
  [[-0.17, 0.24, C.sand], [0.02, 0.42, C.ivory], [0.2, 0.32, C.soil]].forEach(([x, h, color], i) => {
    const block = group([x, 0.02, 0], box([0.16, h, 0.2], [0, h / 2, 0], mat(color, 0.5)));
    model.add(t.add(block, 0.5 + i * 0.1, 0.75 + i * 0.1, { grow: [1, 0, 1], bounce: true }));
  });
  g.add(t.add(model, 0.35, 0.6, { from: [0, 1.6, 0] }));

  const chair = group([-0.55, 0, -1.2],
    soft([0.6, 0.12, 0.56], [0, 0.52, 0], mat(C.ivory, 1), 0.05),
    soft([0.6, 0.66, 0.1], [0, 0.95, 0.26], mat(C.ivory, 1), 0.05),
    cyl(0.04, 0.04, 0.42, [0, 0.26, 0], mat(C.ink)),
    cyl(0.3, 0.3, 0.05, [0, 0.04, 0], mat(C.ink)),
  );
  g.add(t.add(chair, 0.3, 0.65, { from: [-2, 0, 0], turn: [0, Math.PI * 2, 0] }));

  const shelf = group([width / 2 - 0.3, 0, -2.4]);
  for (let level = 0; level < 4; level++) {
    shelf.add(box([0.34, 0.05, 1], [0, 0.35 + level * 0.55, 0], mat(C.ink, 0.5)));
    for (let i = 0; i < 6; i++) {
      const h = 0.24 + ((i + level) % 3) * 0.06;
      shelf.add(box([0.22, h, 0.08], [0, 0.375 + level * 0.55 + h / 2, -0.38 + i * 0.12], mat([C.sand, C.ivory, C.soil, C.sage][(i + level) % 4])));
    }
  }
  g.add(t.add(shelf, 0.4, 0.75, { from: [1.2, 0, 0] }));
  g.add(t.add(plant([-width / 2 + 0.5, 0, -2], 1.2), 0.55, 0.9, { grow: [0, 0, 0], bounce: true }));

  lamp(room, [0, 2.7, -1.4], 6);
  return room;
}

const BUILDERS: Record<ServiceId, (width: number) => Built> = {
  "home-interiors": livingRoom,
  "home-renovation": kitchen,
  "buy-property": entrance,
  "sell-property": bedroom,
};

/** Width each room is designed for. */
export const ROOM_WIDTH: Record<ServiceId, number> = {
  "home-interiors": 7.3,
  "home-renovation": 7.3,
  "buy-property": 4.84,
  "sell-property": 4.84,
};

export function buildRoom(id: ServiceId): Room {
  const width = ROOM_WIDTH[id];
  const { g, t } = BUILDERS[id](width);
  bake(g);
  t.update(0);
  return { group: g, width, update: t.update };
}
