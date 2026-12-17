// Builds web logo files from assets/logo-original.jpg.
// Removes only the white that is outside the orange house mark, so the white
// Devanagari letters inside the mark stay white.
import sharp from "sharp";

const SRC = "assets/logo-original.jpg";
const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;

const isWhite = (i) => data[i] > 225 && data[i + 1] > 225 && data[i + 2] > 225;
const isOrange = (i) => data[i] > 180 && data[i + 1] > 60 && data[i + 1] < 160 && data[i + 2] < 90;

// Sample the logo orange from solid orange pixels.
let r = 0, g = 0, b = 0, n = 0;
for (let i = 0; i < data.length; i += 4) {
  if (data[i] > 200 && data[i + 1] > 80 && data[i + 1] < 135 && data[i + 2] < 60) {
    r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
  }
}
const hex = "#" + [r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join("");

const seen = new Uint8Array(W * H);
for (let start = 0; start < W * H; start++) {
  if (seen[start] || !isWhite(start * 4)) continue;
  const stack = [start];
  const region = [];
  let edge = false, orange = 0, dark = 0;
  seen[start] = 1;
  while (stack.length) {
    const p = stack.pop();
    region.push(p);
    const x = p % W, y = (p / W) | 0;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = true;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const q = ny * W + nx;
      if (isWhite(q * 4)) {
        if (!seen[q]) { seen[q] = 1; stack.push(q); }
      } else {
        // look a few pixels further past the anti-aliased rim
        const fx = Math.min(W - 1, Math.max(0, x + (nx - x) * 3));
        const fy = Math.min(H - 1, Math.max(0, y + (ny - y) * 3));
        const f = (fy * W + fx) * 4;
        if (isOrange(f)) orange++; else dark++;
      }
    }
  }
  const insideMark = !edge && orange > dark * 0.35;
  if (!insideMark) for (const p of region) data[p * 4 + 3] = 0;
}

// Soften the light fringe next to removed pixels.
const alpha = (p) => data[p * 4 + 3];
const fringe = [];
for (let y = 1; y < H - 1; y++) {
  for (let x = 1; x < W - 1; x++) {
    const p = y * W + x, i = p * 4;
    if (alpha(p) === 0) continue;
    const touches = !alpha(p - 1) || !alpha(p + 1) || !alpha(p - W) || !alpha(p + W);
    if (touches && data[i] > 170 && data[i + 1] > 170 && data[i + 2] > 170) {
      fringe.push([i, Math.max(0, Math.round((255 - Math.min(data[i], data[i + 1], data[i + 2])) * 3))]);
    }
  }
}
for (const [i, a] of fringe) data[i + 3] = Math.min(255, a);

const cut = sharp(data, { raw: { width: W, height: H, channels: 4 } });
const trimmed = await cut.png().toBuffer();
await sharp(trimmed).trim().png().toFile("public/brand/redsoil-logo.png");

// Square house mark for favicons (the wordmark is unreadable at icon sizes).
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="16" fill="${hex}"/>
<path d="M9 33 32 14l23 19" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M44 17v8" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
<g fill="#fff"><rect x="23" y="34" width="8" height="8"/><rect x="33" y="34" width="8" height="8"/><rect x="23" y="44" width="8" height="8"/><rect x="33" y="44" width="8" height="8"/></g>
</svg>`;
const { writeFile, mkdir } = await import("node:fs/promises");
await mkdir("src/app", { recursive: true });
await writeFile("src/app/icon.svg", mark);
await sharp(Buffer.from(mark), { density: 512 }).resize(180, 180).png().toFile("src/app/apple-icon.png");
for (const size of [32, 192, 512]) {
  await sharp(Buffer.from(mark), { density: 1024 }).resize(size, size).png().toFile(`public/brand/icon-${size}.png`);
}
console.log("Logo orange:", hex, "| source size:", `${W}x${H}`);

// The white-lettered version, for use over photos and video.
await import("./brand-logo-light.mjs");
