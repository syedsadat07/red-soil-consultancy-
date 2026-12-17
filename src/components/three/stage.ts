// Renderer, lights and camera framing shared by the house tour and the rooms.
import * as THREE from "three";
import { clearMaterials } from "./kit";

export type Frame = {
  /** Centre of what should be on screen, and its size. */
  x: number; y: number; z: number; w: number; h: number;
  /** Sideways and upward viewing angle, in radians. */
  yaw: number; pitch: number;
};

/** The part of the canvas not covered by text, as fractions of its size. */
export type Area = { cx: number; cy: number; w: number; h: number };

export function mixFrames(a: Frame, b: Frame, t: number): Frame {
  const out = {} as Frame;
  for (const k of Object.keys(a) as (keyof Frame)[]) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

export function createStage(container: HTMLElement, { shadows = true, onLost }: { shadows?: boolean; onLost?: () => void } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // moving the camera doesn't change shadows
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%" });
  container.appendChild(canvas);
  if (onLost) canvas.addEventListener("webglcontextlost", onLost);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xfff1de, 0x4a3b30, 1.25));
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.5);
  sun.position.set(6, 16, 18);
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 14, bottom: -6, near: 1, far: 50 });
  scene.add(sun);

  let width = 0;
  let height = 0;
  const resize = () => {
    width = container.clientWidth;
    height = container.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
  };
  resize();

  /** Points the camera so the frame fits inside the free area of the canvas. */
  function look(f: Frame, area: Area) {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const distance = Math.max(f.h / (2 * tan * area.h), f.w / (2 * tan * camera.aspect * area.w));
    camera.position.set(
      f.x + Math.sin(f.yaw) * Math.cos(f.pitch) * distance,
      f.y + Math.sin(f.pitch) * distance,
      f.z + Math.cos(f.yaw) * Math.cos(f.pitch) * distance,
    );
    camera.lookAt(f.x, f.y, f.z);
    camera.setViewOffset(width, height, (0.5 - area.cx) * width, (0.5 - area.cy) * height, width, height);
    camera.updateProjectionMatrix();
  }

  function dispose() {
    if (onLost) canvas.removeEventListener("webglcontextlost", onLost);
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      for (const m of [mesh.material].flat()) {
        if (!m) continue;
        (m as THREE.MeshStandardMaterial).map?.dispose();
        m.dispose();
      }
    });
    clearMaterials();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  /** Pass true when something in the scene has moved, not just the camera. */
  function render(moved = true) {
    renderer.shadowMap.needsUpdate = moved;
    renderer.render(scene, camera);
  }

  return { scene, camera, resize, look, render, dispose, info: renderer.info };
}

export function hasWebGL() {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}
