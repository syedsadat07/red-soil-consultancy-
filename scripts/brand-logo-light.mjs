// Makes the white-lettered logo used over the hero videos, from the normal logo.
// The black lettering turns white. The orange mark and the brown roof stay, and a thin
// orange gap is cut round the letters so they do not run into the white Devanagari.
import sharp from "sharp";

const { data, info } = await sharp("public/brand/redsoil-logo.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;
const ORANGE = [238, 100, 24];
const GAP = 5;

const at = (x, y) => (y * width + x) * 4;
const max = (i) => Math.max(data[i], data[i + 1], data[i + 2]);
const min = (i) => Math.min(data[i], data[i + 1], data[i + 2]);
const isOrange = (i) => data[i + 3] > 200 && data[i] > 200 && data[i + 1] > 70 && data[i + 1] < 140 && data[i + 2] < 70;

// Solid letter pixels, and how far each other pixel is from the nearest one.
const letter = new Uint8Array(width * height);
for (let p = 0; p < width * height; p++) letter[p] = data[p * 4 + 3] > 120 && max(p * 4) < 90 ? 1 : 0;
const distance = (x, y) => {
  let best = Infinity;
  for (let dy = -GAP; dy <= GAP; dy++) {
    for (let dx = -GAP; dx <= GAP; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < width && ny < height && letter[ny * width + nx]) best = Math.min(best, Math.hypot(dx, dy));
    }
  }
  return best;
};

const out = Buffer.from(data);
for (let y = 0; y < height; y++) {
  // The mark is the stretch of each row between its first and last orange pixel.
  let first = width, last = -1;
  for (let x = 0; x < width; x++) if (isOrange(at(x, y))) { first = Math.min(first, x); last = x; }

  for (let x = 0; x < width; x++) {
    const i = at(x, y);
    if (!data[i + 3]) continue;
    const grey = max(i) - min(i) <= 60;
    if (letter[y * width + x]) out.fill(255, i, i + 3);
    else if (x >= first && x <= last) {
      const d = distance(x, y);
      if (d > GAP) continue;
      // The pixel touching a letter is its soft edge; the rest of the gap is plain orange.
      const white = d < 1.5 ? Math.max(0, Math.min(1, 1 - (grey ? max(i) / 255 : data[i] / ORANGE[0]))) : 0;
      for (let c = 0; c < 3; c++) out[i + c] = Math.round(ORANGE[c] * (1 - white) + 255 * white);
    } else if (grey && max(i) < 200) out.fill(255, i, i + 3);
  }
}

await sharp(out, { raw: info }).png().toFile("public/brand/redsoil-logo-light.png");
console.log("Wrote public/brand/redsoil-logo-light.png");
