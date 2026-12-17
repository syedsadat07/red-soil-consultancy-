// A furnished 3BHK seen from above, walls cut low like a dollhouse. Original
// geometry, made in code. x runs left to right, z from back (-5) to front (5).
import * as THREE from "three";
import { C, Timeline, bake, ball, box, checkerFloor, cyl, glow, group, mat, plankFloor, plant, ring, soft } from "./kit";

export const PLAN_WIDTH = 14;
export const PLAN_DEPTH = 10;
const H = 1.15; // cut height of the walls
const T = 0.14;

const cream = 0xf1e7d8;
const linen = 0xf7f1e6;
const taupe = 0xcdb89c;

/** An axis-aligned wall with openings, given as distances along it. */
function wall(g: THREE.Group, x1: number, z1: number, x2: number, z2: number, doors: [number, number][] = [], height = H) {
  const along = x1 === x2 ? z2 - z1 : x2 - x1;
  let from = 0;
  for (const [a, b] of [...doors, [along, along] as [number, number]]) {
    if (a - from > 0.02) {
      const mid = (from + a) / 2;
      const length = a - from + T;
      const flat = x1 !== x2;
      const size: [number, number, number] = flat ? [length, height, T] : [T, height, length];
      const x = flat ? x1 + mid : x1;
      const z = flat ? z1 : z1 + mid;
      g.add(box(size, [x, height / 2, z], mat(cream)));
      g.add(box([size[0], 0.05, size[2]], [x, height + 0.025, z], mat(0xffffff, 0.6)));
    }
    from = b;
  }
}

function window_(g: THREE.Group, x: number, z: number, length: number, flat = true) {
  const size: [number, number, number] = flat ? [length, 0.55, T + 0.04] : [T + 0.04, 0.55, length];
  g.add(box(size, [x, 0.72, z], mat(0xbcd6dd, 0.1, { emissive: 0xf8e3bd, emissiveIntensity: 0.25 })));
}

// --- furniture, each drawn facing +z ---------------------------------------

function bed(width: number, cover: number) {
  return group([0, 0, 0],
    box([width + 0.12, 0.22, 2.12], [0, 0.11, 0], mat(C.walnut, 0.5)),
    soft([width, 0.2, 2.02], [0, 0.32, 0], mat(linen), 0.07),
    soft([width + 0.04, 0.09, 1.3], [0, 0.45, 0.36], mat(cover), 0.04),
    soft([width + 0.05, 0.1, 0.34], [0, 0.46, 0.62], mat(C.clay), 0.04),
    ...(width > 1.3 ? [-width / 4, width / 4] : [0]).map((x) => soft([Math.min(0.6, width - 0.2), 0.14, 0.38], [x, 0.49, -0.7], mat(0xffffff), 0.06)),
    box([width + 0.2, 0.8, 0.12], [0, 0.4, -1.1], mat(taupe)),
  );
}

const sideTable = (x: number, z: number) =>
  group([x, 0, z],
    box([0.42, 0.4, 0.4], [0, 0.2, 0], mat(C.walnut, 0.4)),
    cyl(0.03, 0.05, 0.18, [0, 0.49, 0], mat(C.sand, 0.3)),
    cyl(0.09, 0.14, 0.16, [0, 0.66, 0], glow(0xffe0ac, 0.8)),
  );

function wardrobe(width: number) {
  const g = group([0, 0, 0], box([width, 1.05, 0.55], [0, 0.525, 0], mat(C.walnut, 0.6)));
  const doors = Math.round(width / 0.55);
  for (let i = 0; i < doors; i++) {
    const w = width / doors;
    const x = -width / 2 + w * (i + 0.5);
    g.add(box([w - 0.03, 0.98, 0.03], [x, 0.52, 0.29], mat(0xa9855f, 0.6)), box([0.025, 0.24, 0.03], [x + (i % 2 ? -1 : 1) * (w / 2 - 0.08), 0.6, 0.32], mat(C.sand, 0.3)));
  }
  return g;
}

function chair(x: number, z: number, turn: number, color = linen) {
  const g = group([x, 0, z],
    soft([0.44, 0.09, 0.42], [0, 0.42, 0], mat(color), 0.03),
    soft([0.44, 0.42, 0.08], [0, 0.66, -0.2], mat(color), 0.03),
    ...[[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]].map(([a, b]) => cyl(0.022, 0.018, 0.4, [a, 0.2, b], mat(C.walnut), 8)),
  );
  g.rotation.y = turn;
  return g;
}

function sofa(width: number) {
  const m = mat(taupe);
  const g = group([0, 0, 0],
    soft([width, 0.26, 0.85], [0, 0.22, 0], m, 0.08),
    soft([width, 0.46, 0.2], [0, 0.52, -0.36], m, 0.08),
    soft([0.2, 0.34, 0.85], [-width / 2, 0.42, 0], m, 0.08),
    soft([0.2, 0.34, 0.85], [width / 2, 0.42, 0], m, 0.08),
  );
  const seats = Math.max(1, Math.round(width / 0.85));
  for (let i = 0; i < seats; i++) {
    const w = (width - 0.2) / seats;
    g.add(soft([w - 0.03, 0.14, 0.62], [-width / 2 + 0.1 + w * (i + 0.5), 0.41, 0.08], mat(linen), 0.06));
  }
  g.add(soft([0.34, 0.28, 0.12], [-width / 2 + 0.34, 0.6, -0.16], mat(C.soil), 0.05), soft([0.34, 0.28, 0.12], [width / 2 - 0.34, 0.6, -0.16], mat(C.clay), 0.05));
  return g;
}

const rug = (w: number, d: number, x: number, z: number, color = 0xd9c7ab) =>
  group([x, 0.012, z], box([w, 0.02, d], [0, 0, 0], mat(color)), box([w - 0.22, 0.025, d - 0.22], [0, 0, 0], mat(linen)));

function toilet(x: number, z: number, turn: number) {
  const white = mat(0xffffff, 0.2);
  const g = group([x, 0, z], soft([0.46, 0.55, 0.2], [0, 0.28, -0.2], white, 0.05), cyl(0.2, 0.14, 0.34, [0, 0.18, 0.1], white), cyl(0.21, 0.21, 0.04, [0, 0.37, 0.1], white));
  g.rotation.y = turn;
  return g;
}

function basin(x: number, z: number, width: number) {
  return group([x, 0, z],
    box([width, 0.62, 0.45], [0, 0.31, 0], mat(C.walnut, 0.5)),
    box([width + 0.04, 0.06, 0.49], [0, 0.65, 0], mat(0xf4efe6, 0.2)),
    cyl(0.17, 0.12, 0.09, [0, 0.72, 0], mat(0xffffff, 0.15)),
  );
}

function shower(x: number, z: number, w: number, d: number) {
  const glass = mat(0xbfdde3, 0.05, { transparent: true, opacity: 0.32 });
  return group([x, 0, z],
    box([w, 0.04, d], [0, 0.02, 0], mat(0x9d9488, 0.4)),
    box([0.04, 0.95, d], [w / 2, 0.5, 0], glass),
    cyl(0.1, 0.1, 0.03, [-w / 2 + 0.25, 0.98, -d / 2 + 0.25], mat(C.stone, 0.3)),
  );
}

// --- the flat --------------------------------------------------------------

export function buildPlan() {
  const root = new THREE.Group();
  const t = new Timeline();

  const wood = plankFloor(6, 6, ["#c9a47a", "#bd976c", "#d3b188"]);
  const marble = checkerFloor(5, 5, "#efe6d6", "#e9dfcd");
  const wet = checkerFloor(3, 3, "#b9bdb4", "#aeb2a9");
  const deck = plankFloor(3, 3, ["#a08566", "#94795b", "#ac9171"]);
  const floor = (x0: number, z0: number, x1: number, z1: number, material: THREE.Material) =>
    root.add(box([x1 - x0, 0.1, z1 - z0], [(x0 + x1) / 2, -0.05, (z0 + z1) / 2], material));

  floor(-7, -5, -4.8, -2.2, wet); // master bath
  floor(-4.8, -5, -0.6, -1, wood); // master bedroom
  floor(-7, -2.2, -4.8, -1, wood); // dressing
  floor(-0.6, -5, 3.4, -1, wood); // second bedroom
  floor(3.4, -5, 7, -2.6, deck); // balcony
  floor(3.4, -2.6, 7, -1, marble);
  floor(-7, -1, -3, 5, wood); // third bedroom
  floor(-3, -1, -1.2, 1, marble); // passage
  floor(-3, 1, -1.2, 3.3, wet); // common bath
  floor(-3, 3.3, -1.2, 5, wet); // utility
  floor(-1.2, -1, 7, 5, marble); // living, dining, kitchen, entry

  // walls rise first
  const walls = new THREE.Group();
  wall(walls, -7, -5, 3.4, -5);
  wall(walls, -7, -5, -7, 5);
  wall(walls, -7, 5, 7, 5, [[11.7, 12.9]]); // front door
  wall(walls, 7, -2.6, 7, 5);
  wall(walls, -4.8, -5, -4.8, -2.2, [[1.6, 2.4]]);
  wall(walls, -7, -2.2, -4.8, -2.2);
  wall(walls, -0.6, -5, -0.6, -1);
  wall(walls, 3.4, -5, 3.4, -1);
  wall(walls, -7, -1, 3.4, -1, [[4.9, 5.8], [6.6, 7.5]]); // bedroom doors
  wall(walls, 3.4, -2.6, 7, -2.6, [[0.5, 3.1]]); // balcony door
  wall(walls, 3.4, -1, 3.9, -1);
  wall(walls, -3, -1, -3, 5, [[0.6, 1.5], [4.7, 5.4]]);
  wall(walls, -3, 1, -1.2, 1);
  wall(walls, -3, 3.3, -1.2, 3.3);
  wall(walls, -1.2, 1, -1.2, 5, [[0.5, 1.3]]);
  wall(walls, -1.2, 2, 1.6, 2, [[1.6, 2.8]], 0.95); // kitchen counter wall
  window_(walls, -2.7, -5, 1.7);
  window_(walls, 1.4, -5, 1.7);
  window_(walls, -7, 2, 2, false);
  window_(walls, 7, 1, 2.4, false);
  // balcony parapet
  wall(walls, 3.4, -5, 7, -5, [], 0.5);
  wall(walls, 7, -5, 7, -2.6, [], 0.5);
  walls.position.y = 0;
  root.add(t.add(walls, 0, 0.32, { grow: [1, 0.001, 1] }));

  // then the rooms are furnished one after another
  let order = 0;
  const room = (...pieces: THREE.Object3D[]) => {
    const g = group([0, 0, 0], ...pieces);
    // ten rooms: the last one must finish by 1
    const start = 0.22 + order++ * 0.064;
    root.add(t.add(g, start, start + 0.2, { from: [0, 2.4, 0], bounce: true }));
  };
  const at = <O extends THREE.Object3D>(o: O, x: number, z: number, turn = 0) => {
    o.position.set(x, 0, z);
    o.rotation.y = turn;
    return o;
  };

  // living room
  room(
    rug(2.7, 2.2, 4.7, 0.9),
    at(sofa(2.4), 6.35, 0.9, -Math.PI / 2),
    at(sofa(1.5), 4.7, -0.45),
    group([4.7, 0, 0.95], cyl(0.45, 0.45, 0.07, [0, 0.32, 0], mat(C.walnut, 0.4)), cyl(0.07, 0.18, 0.3, [0, 0.15, 0], mat(C.walnut)), ball(0.09, [0.1, 0.45, 0], mat(C.soil))),
    group([2.65, 0, 0.6], box([0.45, 0.4, 2], [0, 0.2, 0], mat(C.walnut, 0.5)), box([0.07, 0.75, 1.5], [-0.02, 0.85, 0], mat(C.ink, 0.2))),
    plant([6.6, 0, -0.55], 0.55),
  );
  // dining
  room(
    rug(2.6, 1.9, 3.9, 3.4, C.sand),
    group([3.9, 0, 3.4],
      box([1.7, 0.07, 0.95], [0, 0.68, 0], mat(C.walnut, 0.35)),
      ...[[-0.72, -0.36], [0.72, -0.36], [-0.72, 0.36], [0.72, 0.36]].map(([x, z]) => box([0.07, 0.66, 0.07], [x, 0.33, z], mat(C.walnut))),
      ...[-0.5, 0, 0.5].flatMap((x) => [cyl(0.13, 0.13, 0.015, [x, 0.73, -0.24], mat(0xffffff, 0.2)), cyl(0.13, 0.13, 0.015, [x, 0.73, 0.24], mat(0xffffff, 0.2))]),
      cyl(0.08, 0.1, 0.2, [0, 0.82, 0], mat(C.sage, 0.3)),
    ),
    ...[-0.52, 0, 0.52].flatMap((x) => [chair(3.9 + x, 2.72, 0), chair(3.9 + x, 4.08, Math.PI)]),
  );
  // entry with shoe rack and pooja niche
  room(
    group([6.6, 0, 3.6], box([0.45, 0.55, 1.2], [0, 0.28, 0], mat(0xa9855f, 0.6)), cyl(0.09, 0.13, 0.26, [0, 0.69, -0.35], mat(C.ivory, 0.3))),
    group([2.3, 0, 4.66],
      box([0.8, 0.5, 0.4], [0, 0.25, 0], mat(C.walnut, 0.4)),
      box([0.8, 0.6, 0.06], [0, 0.8, 0.16], mat(C.walnut, 0.4)),
      ring(0.16, 0.03, [0, 0.86, 0.11], mat(0xd8a84a, 0.3, { metalness: 0.7 })),
      cyl(0.06, 0.03, 0.05, [-0.2, 0.53, -0.05], mat(0xd8a84a, 0.3, { metalness: 0.7 })),
      ball(0.03, [-0.2, 0.58, -0.05], glow(0xffb84d, 1.4)),
    ),
    box([0.9, 0.02, 0.55], [5.3, 0.012, 4.55], mat(C.clay)),
  );
  // L-shaped modular kitchen
  const carcass = mat(C.clay, 0.6);
  const top = mat(0xf4efe6, 0.2);
  room(
    box([2.6, 0.72, 0.6], [0.15, 0.36, 4.62], carcass),
    box([2.64, 0.06, 0.64], [0.15, 0.75, 4.62], top),
    box([0.6, 0.72, 1.7], [-0.82, 0.36, 3.45], carcass),
    box([0.64, 0.06, 1.74], [-0.82, 0.75, 3.45], top),
    ...[-0.75, -0.15, 0.45, 1.05].map((x) => box([0.24, 0.025, 0.03], [x, 0.6, 4.3], mat(C.sand, 0.3))),
    box([0.62, 0.02, 0.42], [0.35, 0.79, 4.62], mat(C.ink, 0.15)),
    ...[0.2, 0.5].map((x) => cyl(0.1, 0.1, 0.02, [x, 0.81, 4.62], mat(C.stone, 0.4))),
    box([0.4, 0.02, 0.55], [-0.82, 0.79, 3.3], mat(C.stone, 0.2, { metalness: 0.8 })),
    soft([0.6, 1.15, 0.6], [1.75, 0.58, 4.6], mat(0xcfd2cd, 0.25, { metalness: 0.5 }), 0.04),
  );
  // master bedroom
  room(
    rug(2.8, 1.9, -2.5, -2.4),
    at(bed(1.7, taupe), -2.6, -3.6),
    sideTable(-3.85, -4.55),
    sideTable(-1.35, -4.55),
    at(wardrobe(2.2), -0.98, -2.45, -Math.PI / 2),
    plant([-4.4, 0, -1.5], 0.5),
  );
  // master bath and dressing
  room(
    shower(-6.45, -4.45, 1, 1),
    toilet(-5.35, -4.55, 0),
    basin(-6.55, -2.9, 0.75),
    at(wardrobe(1.65), -5.9, -1.38),
  );
  // second bedroom with a study desk
  room(
    rug(2.2, 1.7, 1.2, -2.5, 0xc9d2c3),
    at(bed(1.4, 0xc3cdbd), 1.0, -3.65),
    sideTable(2.1, -4.55),
    group([2.95, 0, -2.6], box([0.55, 0.06, 1.1], [0, 0.66, 0], mat(C.oak, 0.4)), box([0.5, 0.63, 0.06], [0, 0.32, 0.5], mat(C.walnut)), box([0.5, 0.63, 0.06], [0, 0.32, -0.5], mat(C.walnut)), box([0.04, 0.26, 0.4], [0.16, 0.83, 0], mat(C.ink, 0.2))),
    chair(2.35, -2.6, Math.PI / 2, C.soil),
    at(wardrobe(1.65), -0.22, -2.2, Math.PI / 2),
  );
  // children's room with two beds
  room(
    rug(2.6, 1.8, -5, 2.2, 0xd7b9a0),
    at(bed(0.95, C.soil), -5.85, 0.25),
    at(bed(0.95, 0x8fa9b0), -5.85, 3.75, Math.PI),
    sideTable(-6.6, 2),
    at(wardrobe(2.2), -3.38, 2.4, -Math.PI / 2),
    plant([-3.6, 0, 4.55], 0.5),
  );
  // common bath and utility
  room(
    shower(-2.45, 1.55, 0.9, 0.9),
    toilet(-1.65, 2.8, -Math.PI / 2),
    basin(-2.55, 2.9, 0.6),
    group([-2.45, 0, 4.45], soft([0.65, 0.75, 0.65], [0, 0.38, 0], mat(0xf2f2f0, 0.3), 0.05), ring(0.18, 0.035, [0, 0.42, -0.34], mat(C.stone, 0.3))),
    box([0.5, 0.45, 0.4], [-1.6, 0.23, 4.6], mat(C.stone)),
  );
  // balcony
  room(
    chair(4.35, -3.9, 0.7, C.leaf),
    chair(5.55, -3.9, -0.7, C.leaf),
    group([4.95, 0, -3.55], cyl(0.3, 0.3, 0.05, [0, 0.5, 0], mat(C.walnut, 0.4)), cyl(0.04, 0.12, 0.48, [0, 0.24, 0], mat(C.ink))),
    plant([3.85, 0, -4.55], 0.75),
    plant([6.55, 0, -4.55], 0.9),
    plant([6.55, 0, -3.1], 0.55),
  );

  for (const [x, z] of [[4.5, 1.5], [-2.6, -3]]) {
    const light = new THREE.PointLight(0xffd29a, 5, 7, 1.6);
    light.position.set(x, 2, z);
    root.add(light);
  }

  bake(root);
  t.update(0);
  return { group: root, update: t.update };
}
