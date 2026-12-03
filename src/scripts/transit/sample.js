import { cells, cell } from "../menu/pixels.js";
import { seeded } from "../menu/random.js";
import { COUNT } from "./handoff.js";

// Sample once per endpoint in field coordinates, including CSS letterboxing and viewport clipping.
export function sampleScene(field, path, vw, vh) {
  const box = field.getBoundingClientRect();
  if (box.width < 1 || box.height < 1 || box.bottom <= 0 || box.top >= vh) return null;
  const scale = Math.min(256 / box.width, 192 / box.height);
  const plate = document.createElement("canvas");
  plate.width = Math.max(1, Math.round(box.width * scale));
  plate.height = Math.max(1, Math.round(box.height * scale));
  const ctx = plate.getContext("2d", {willReadFrequently: true});
  if (!ctx) return null;
  const draw = element => {
    if (!element || element.hidden) return;
    const rect = element.getBoundingClientRect();
    let w = rect.width, h = rect.height, x = rect.left - box.left, y = rect.top - box.top;
    if (w <= 0 || h <= 0) return;
    if (element.tagName === "IMG") {
      if (!element.complete || !element.naturalWidth) return;
      if (getComputedStyle(element).objectFit === "contain") {
        const fit = Math.min(w / element.naturalWidth, h / element.naturalHeight);
        const iw = element.naturalWidth * fit, ih = element.naturalHeight * fit;
        x += (w - iw) / 2; y += (h - ih) / 2; w = iw; h = ih;
      }
    }
    ctx.drawImage(element, x, y, w, h);
  };
  ctx.scale(plate.width / box.width, plate.height / box.height);
  if (path === "/home") {
    const bust = field.querySelector("[data-portrait]")?.getBoundingClientRect();
    if (bust && field.dataset.formation !== "assembling") {
      const r = bust.height / .755;
      const x = bust.left - box.left + bust.width / 2, y = bust.top - box.top + bust.height / 2;
      for (const p of cells) {
        ctx.fillStyle = p.color;
        ctx.fillRect(x + (p.x - cell/2) * r, y + (p.y - cell/2) * r, cell*r, cell*r);
      }
    }
    draw(field.querySelector("[data-current]"));
  } else if (path === "/about") {
    draw(field.classList.contains("painted") ? field.querySelector("[data-tiles]") : field.querySelector("img"));
  } else {
    const canvas = field.querySelector("canvas");
    draw(canvas && !canvas.hidden ? canvas : field.querySelector("img"));
  }
  const { data } = ctx.getImageData(0, 0, plate.width, plate.height);
  const weights = new Float32Array(plate.width * plate.height);
  let total = 0;
  const portrait = path === "/about" || path === "/home";
  for (let i = 0; i < weights.length; ++i) {
    const j = i * 4, u = (i % plate.width + .5) / plate.width, v = (Math.floor(i / plate.width) + .5) / plate.height;
    const x = box.left + u * box.width, y = box.top + v * box.height;
    if (x >= 0 && x < vw && y >= 0 && y < vh) {
      const light = Math.max(data[j], data[j+1], data[j+2]) * data[j+3] / 255;
      // Preserve the portrait's dark hair; discard the opaque night sky in the other scenes.
      total += portrait ? (data[j+3] / 255) ** 2 * (.2 + light / 140) : (Math.max(0, light - 53) / 90) ** 2;
    }
    weights[i] = total;
  }
  if (total < 2) return null;
  const random = seeded(17083);
  let k = 0;
  return Array.from({length: COUNT}, (_, i) => {
    const target = total * (i + random()) / COUNT;
    while (k < weights.length - 1 && weights[k] <= target) ++k;
    const x = box.left + (k % plate.width + .5) / plate.width * box.width;
    const y = box.top + (Math.floor(k / plate.width) + .5) / plate.height * box.height;
    const j = k * 4;
    return [x/vw, y/vh, (data[j] << 16) | (data[j+1] << 8) | data[j+2]];
  });
}

// Still decoding? Use the same portrait cells, disk arms, dish rim or circuit pin geometry.
export function coldScene(path, box, vw, vh) {
  const { width: w, height: h } = box, random = seeded(17083);
  return Array.from({length: COUNT}, (_, i) => {
    const u = random(), a = Math.PI * 2 * random(), side = i % 2 ? 1 : -1;
    let x, y, ink = [0x9fd9ff, 0xc3b4ec, 0xc7efff][i % 3];
    if (path === "/home" || path === "/about") {
      const p = cells[Math.floor(random() * cells.length)], menu = path === "/home";
      const r = menu ? Math.min(w * .435, h * .448) : h * .973 * 574 / (694 * .755);
      x = w * (!menu && w > 600 ? .68 : .5) + p.x * r;
      y = h * (menu ? .5 : .598) + p.y * r;
      ink = Number.parseInt(p.color.slice(1), 16);
      if (menu && i % 3 === 0) {
        const s = 2*u - 1;
        x = w/2 + r * s * 1.18;
        y = h/2 + r * (-s*.14 + side*(.075 + .55*Math.exp(-3.3*s*s)));
        ink = side > 0 ? 0xbcb2f3 : 0x9bdbff;
      }
    } else if (path === "/technologies") {
      const side = i % 4, u = random()*2-1;
      const lane = i % 5 ? .52 + .46*random() : .28;
      const dx = (side % 2 ? u : side < 2 ? -1 : 1) * lane;
      const dy = (side % 2 ? side < 2 ? -1 : 1 : u) * lane;
      x = w * (.5 + .21 * (dx - dy)); y = h * (.51 + .19 * (dx + dy));
    } else if (path === "/experience") {
      const radius = Math.min(w * .225, h * .355);
      const rim = i % 3 ? 1 : u;
      x = w*.335 + radius * (rim*.65*Math.cos(a) + rim*.36*Math.sin(a) + rim*rim*.22);
      y = h*.572 + radius * (rim*.68*Math.cos(a) - rim*.36*Math.sin(a) - rim*rim*.22);
      if (i % 6 === 0) { x = w*.335 + radius*u*.38*side; y = h*.572 + radius*u*.87; }
    } else {
      const r = Math.min(w*.48, h*.86) * u, t = i%3 * Math.PI*2/3 + 4.8*u + .22*Math.sin(a);
      x = w*.5 + r*(Math.cos(t)*.95 + .17*Math.sin(t));
      y = h*.49 + r*(Math.sin(t)*.55 - .3*Math.cos(t));
    }
    const clamp = (n, extent) => Math.max(0, Math.min(extent, n));
    return [clamp(box.left + clamp(x, w), vw) / vw, clamp(box.top + clamp(y, h), vh) / vh, ink];
  });
}
