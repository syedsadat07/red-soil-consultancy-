// Builds the web logo files and icons from assets/logo-original.jpg, a two-colour line logo on white.
// The white background becomes transparent and each pixel takes one of the two inks, so there is
// no pale fringe when the logo sits on a dark photo.
import sharp from "sharp";
import { writeFile } from "node:fs/promises";

const SRC = "assets/logo-original.jpg";
const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;

const isOrange = (i) => data[i] - data[i + 2] > 14;

// Sample each ink from its solid pixels.
function sample(test) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (test(i)) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
  }
  return [r, g, b].map((v) => Math.round(v / n));
}
const ORANGE = sample((i) => data[i] - data[i + 2] > 110);
const DARK = sample((i) => data[i] < 60 && data[i + 1] < 65 && data[i + 2] < 75);
const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");

// Opacity is how far a pixel has moved from white towards its ink.
const alpha = new Uint8Array(W * H);
let left = W, top = H, right = 0, bottom = 0;
for (let p = 0; p < W * H; p++) {
  const i = p * 4;
  const orange = isOrange(i);
  const ink = orange ? ORANGE : DARK;
  // Both inks are low in blue, so blue gives the opacity, including where the two lines cross.
  const a = Math.min(1, Math.max(0, (255 - data[i + 2]) / (255 - ink[2])));
  if (a < 0.08) continue; // background noise from the JPEG
  alpha[p] = Math.round(a * 255);
  if (a > 0.5) {
    const x = p % W, y = (p / W) | 0;
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
}
const PAD = 4;
const box = { left: left - PAD, top: top - PAD, width: right - left + 1 + PAD * 2, height: bottom - top + 1 + PAD * 2 };

async function write(file, darkAs) {
  const out = Buffer.alloc(W * H * 4);
  for (let p = 0; p < W * H; p++) {
    const ink = isOrange(p * 4) ? ORANGE : darkAs;
    out.set([ink[0], ink[1], ink[2], alpha[p]], p * 4);
  }
  await sharp(out, { raw: info }).extract(box).png().toFile(file);
}
await write("public/brand/redsoil-logo.png", DARK);
// Over photos and video the dark lines and lettering turn white.
await write("public/brand/redsoil-logo-light.png", [255, 255, 255]);

// The house alone for favicons (the wordmark is unreadable at icon sizes), redrawn with
// heavier lines so it survives at 32px.
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="553 180 240 240">
<rect x="553" y="180" width="240" height="240" rx="48" fill="#fff"/>
<g fill="none" stroke-width="14" stroke-linecap="square">
<path d="M775 290 672 217 570 290V378H618V318H664" stroke="${hex(ORANGE)}"/>
<path d="M738 224V318H672V378H774V322" stroke="${hex(DARK)}"/>
</g>
</svg>`;
await writeFile("src/app/icon.svg", mark);
const png = (size) => sharp(Buffer.from(mark), { density: 288 }).resize(size, size).png();
await png(180).toFile("src/app/apple-icon.png");
for (const size of [32, 192, 512]) await png(size).toFile(`public/brand/icon-${size}.png`);

console.log("Inks:", hex(ORANGE), hex(DARK), "| logo:", `${box.width}x${box.height}`);
