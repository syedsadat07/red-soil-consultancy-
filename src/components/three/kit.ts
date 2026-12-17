// Small building blocks for the 3D rooms. Everything is made from code: no
// downloaded models or textures.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const C = {
  ink: 0x171c19, section: 0x2a302c, clay: 0x8b4938, soil: 0xe56c1f, sand: 0xc4a77d, ivory: 0xf3eee5,
  trim: 0x6f4a12, oak: 0xb98d5f, walnut: 0x6b4a32, leaf: 0x55724d, sage: 0xc3cdbd, stone: 0x8f877b, white: 0xfbf9f5,
};

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
export const smooth = (t: number) => t * t * (3 - 2 * t);

// Matte surfaces use the cheap Lambert shader so phones and laptops with
// built-in graphics stay smooth; only metals pay for the full one.
const materials = new Map<string, THREE.Material>();
export function mat(color: number, roughness = 0.85, extra: THREE.MeshStandardMaterialParameters = {}) {
  const key = `${color}:${roughness}:${JSON.stringify(extra)}`;
  let m = materials.get(key);
  if (!m) {
    const { metalness, ...rest } = extra;
    m = metalness ? new THREE.MeshStandardMaterial({ color, roughness, metalness, ...rest }) : new THREE.MeshLambertMaterial({ color, ...rest });
    materials.set(key, m);
  }
  return m;
}
export const glow = (color: number, strength = 1) => mat(color, 0.6, { emissive: color, emissiveIntensity: strength });
/** Call after disposing a scene so the next one gets fresh materials. */
export const clearMaterials = () => materials.clear();

type V3 = [number, number, number];
const place = <T extends THREE.Object3D>(o: T, [x, y, z]: V3, shadows = true) => {
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = shadows;
  return o;
};

export const box = (size: V3, at: V3, material: THREE.Material) =>
  place(new THREE.Mesh(new THREE.BoxGeometry(...size), material), at);

export const soft = (size: V3, at: V3, material: THREE.Material, radius = 0.08) =>
  place(new THREE.Mesh(new RoundedBoxGeometry(...size, 3, Math.min(radius, Math.min(...size) / 2.05)), material), at);

export const cyl = (top: number, bottom: number, height: number, at: V3, material: THREE.Material, sides = 24) =>
  place(new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, sides), material), at);

export const ball = (r: number, at: V3, material: THREE.Material) =>
  place(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), material), at);

export const ring = (r: number, tube: number, at: V3, material: THREE.Material) =>
  place(new THREE.Mesh(new THREE.TorusGeometry(r, tube, 12, 36), material), at);

export function group(at: V3, ...children: THREE.Object3D[]) {
  const g = new THREE.Group();
  g.position.set(...at);
  if (children.length) g.add(...children);
  return g;
}

export function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function plankFloor(width: number, depth: number, tones: string[]) {
  const texture = canvasTexture(512, 512, (ctx) => {
    for (let row = 0; row < 10; row++) {
      for (let x = -((row * 97) % 180); x < 512; x += 180) {
        ctx.fillStyle = tones[(row * 3 + Math.round(x / 90) + 9) % tones.length];
        ctx.fillRect(x, row * 51.2, 178, 50);
      }
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(width / 3.5, depth / 3.5);
  return new THREE.MeshLambertMaterial({ map: texture });
}

export function checkerFloor(width: number, depth: number, a: string, b: string) {
  const texture = canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = b;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillRect(64, 64, 64, 64);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(width / 1.1, depth / 1.1);
  return new THREE.MeshLambertMaterial({ map: texture });
}

export function plant(at: V3, scale = 1) {
  const g = group(at, cyl(0.2, 0.15, 0.36, [0, 0.18, 0], mat(C.clay, 0.7)));
  for (let i = 0; i < 11; i++) {
    const angle = i * 2.4;
    const lean = 0.25 + (i % 4) * 0.14;
    const leaf = ball(0.2, [Math.cos(angle) * lean * 0.8, 0.6 + (i % 5) * 0.16, Math.sin(angle) * lean * 0.8], mat(i % 2 ? C.leaf : 0x6b8a5e));
    leaf.scale.set(0.45, 1.15, 0.75);
    leaf.rotation.set(Math.sin(angle) * 0.6, angle, -Math.cos(angle) * 0.6);
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}

// ---------------------------------------------------------------------------
// Parts that animate as the visitor scrolls.

type Move = {
  /** Offset the part starts from. */
  from?: V3;
  /** Starts at this scale (per axis) and grows to full size. */
  grow?: V3;
  turn?: V3;
  /** Leaves the room instead of arriving. */
  exit?: boolean;
  bounce?: boolean;
};

export class Timeline {
  private items: { o: THREE.Object3D; start: number; end: number; move: Move; position: THREE.Vector3; rotation: THREE.Euler; scale: THREE.Vector3 }[] = [];
  private hooks: ((r: number) => void)[] = [];

  add<T extends THREE.Object3D>(o: T, start: number, end: number, move: Move = { from: [0, 1.2, 0] }) {
    o.userData.keep = true;
    this.items.push({ o, start, end, move, position: o.position.clone(), rotation: o.rotation.clone(), scale: o.scale.clone() });
    return o;
  }

  onUpdate(fn: (r: number) => void) {
    this.hooks.push(fn);
  }

  /** r goes from 0 (bare) to 1 (finished). */
  update = (r: number) => {
    for (const { o, start, end, move, position, rotation, scale } of this.items) {
      const t = clamp01((r - start) / (end - start));
      const e = move.bounce ? easeOutBack(t) : easeOut(t);
      const away = move.exit ? e : 1 - e;
      const [fx, fy, fz] = move.from ?? [0, 0, 0];
      o.position.set(position.x + fx * away, position.y + fy * away, position.z + fz * away);
      if (move.turn) o.rotation.set(rotation.x + move.turn[0] * away, rotation.y + move.turn[1] * away, rotation.z + move.turn[2] * away);
      if (move.grow) {
        const [gx, gy, gz] = move.grow;
        o.scale.set(scale.x * (1 - (1 - gx) * away), scale.y * (1 - (1 - gy) * away), scale.z * (1 - (1 - gz) * away));
      }
      o.visible = move.exit ? t < 0.999 : t > 0.001;
    }
    for (const hook of this.hooks) hook(r);
  };
}

/**
 * Joins the still pieces of each moving part into one mesh per material, which
 * cuts the number of draw calls several times over. Anything marked
 * userData.keep moves on its own and is left separate.
 */
export function bake(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const groups = new Map<string, THREE.Mesh[]>();

  const walk = (node: THREE.Object3D) => {
    for (const child of [...node.children]) {
      if (child.userData.keep) {
        bake(child);
        continue;
      }
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh && !Array.isArray(mesh.material) && !mesh.children.length) {
        const key = `${mesh.material.uuid}:${mesh.castShadow}`;
        groups.set(key, [...(groups.get(key) ?? []), mesh]);
      } else walk(child);
    }
  };
  walk(root);

  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((mesh) => {
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      return geometry.applyMatrix4(toRoot.clone().multiply(mesh.matrixWorld));
    });
    const merged = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!merged) continue;
    const joined = new THREE.Mesh(merged, meshes[0].material);
    joined.castShadow = meshes[0].castShadow;
    joined.receiveShadow = meshes[0].receiveShadow;
    for (const mesh of meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    root.add(joined);
  }
}
