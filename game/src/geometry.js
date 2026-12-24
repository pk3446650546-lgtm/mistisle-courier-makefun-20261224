// Low-poly face builder: every solid in Mistisle is assembled from flat-shaded
// polygon faces that the camera later projects and paints far-to-near.

export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shadeColor(color, factor) {
  // Accepts both '#rrggbb' and an 'rgb(r,g,b)' produced by an earlier shade,
  // so layered shading (a lighter cone on a shaded tree) never breaks.
  let r, g, b;
  if (color.startsWith('rgb')) {
    [r, g, b] = color.match(/\d+/g).map(Number);
  } else {
    const n = parseInt(color.slice(1), 16);
    r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255;
  }
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r * factor)},${clamp(g * factor)},${clamp(b * factor)})`;
}

export function mixColors(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ch = (shift) => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

export class FaceList {
  constructor() { this.faces = []; }
  quad(a, b, c, d, color, glow = 0) { this.faces.push({ pts: [a, b, c, d], color, glow }); }
  tri(a, b, c, color, glow = 0) { this.faces.push({ pts: [a, b, c], color, glow }); }
  disc(cx, cy, cz, radius, color, segments = 18, glow = 0) {
    const center = [cx, cy, cz];
    for (let i = 0; i < segments; i++) {
      const a1 = (i / segments) * Math.PI * 2;
      const a2 = ((i + 1) / segments) * Math.PI * 2;
      this.tri(center,
        [cx + Math.cos(a1) * radius, cy, cz + Math.sin(a1) * radius],
        [cx + Math.cos(a2) * radius, cy, cz + Math.sin(a2) * radius], color, glow);
    }
  }
  box(cx, cy, cz, w, h, d, color, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const corner = (x, y, z) => [cx + x * c - z * s, cy + y, cz + x * s + z * c];
    const x = w / 2, z = d / 2;
    const p = [
      corner(-x, 0, -z), corner(x, 0, -z), corner(x, 0, z), corner(-x, 0, z),
      corner(-x, h, -z), corner(x, h, -z), corner(x, h, z), corner(-x, h, z),
    ];
    this.quad(p[4], p[5], p[6], p[7], shadeColor(color, 1.12));
    this.quad(p[0], p[1], p[5], p[4], shadeColor(color, 0.82));
    this.quad(p[1], p[2], p[6], p[5], shadeColor(color, 0.95));
    this.quad(p[2], p[3], p[7], p[6], shadeColor(color, 0.72));
    this.quad(p[3], p[0], p[4], p[7], shadeColor(color, 0.88));
  }
  prismRoof(cx, cy, cz, w, h, d, color, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const corner = (x, y, z) => [cx + x * c - z * s, cy + y, cz + x * s + z * c];
    const x = w / 2, z = d / 2;
    const a = corner(-x, 0, -z), b = corner(x, 0, -z), cc = corner(x, 0, z), dd = corner(-x, 0, z);
    const r1 = corner(-x, h, 0), r2 = corner(x, h, 0);
    this.quad(a, b, r2, r1, shadeColor(color, 0.9));
    this.quad(cc, dd, r1, r2, shadeColor(color, 0.68));
    this.tri(b, cc, r2, shadeColor(color, 1.02));
    this.tri(dd, a, r1, shadeColor(color, 0.78));
  }
  cone(cx, cy, cz, radius, height, color, segments = 8, glow = 0) {
    const apex = [cx, cy + height, cz];
    for (let i = 0; i < segments; i++) {
      const a1 = (i / segments) * Math.PI * 2;
      const a2 = ((i + 1) / segments) * Math.PI * 2;
      const facing = 0.78 + 0.34 * Math.max(0, Math.cos(a1 + 0.7));
      this.tri([cx + Math.cos(a1) * radius, cy, cz + Math.sin(a1) * radius],
        [cx + Math.cos(a2) * radius, cy, cz + Math.sin(a2) * radius],
        apex, glow ? color : shadeColor(color, facing), glow);
    }
  }
  cylinder(cx, cy, cz, radius, height, color, segments = 10, topRadius = null) {
    const rt = topRadius === null ? radius : topRadius;
    for (let i = 0; i < segments; i++) {
      const a1 = (i / segments) * Math.PI * 2;
      const a2 = ((i + 1) / segments) * Math.PI * 2;
      const facing = 0.76 + 0.36 * Math.max(0, Math.cos(a1 + 0.7));
      // Translucent colours (the quest beacon) must keep their alpha.
      const faceColor = color.startsWith('rgba') ? color : shadeColor(color, facing);
      this.quad(
        [cx + Math.cos(a1) * radius, cy, cz + Math.sin(a1) * radius],
        [cx + Math.cos(a2) * radius, cy, cz + Math.sin(a2) * radius],
        [cx + Math.cos(a2) * rt, cy + height, cz + Math.sin(a2) * rt],
        [cx + Math.cos(a1) * rt, cy + height, cz + Math.sin(a1) * rt],
        faceColor);
    }
    this.disc(cx, cy + height, cz, rt,
      color.startsWith('rgba') ? color : shadeColor(color, 1.1), segments);
  }
  stripedTower(cx, cy, cz, radius, height, colorA, colorB, bands = 5) {
    const bandH = height / bands;
    for (let i = 0; i < bands; i++) {
      const r0 = radius * (1 - (i / bands) * 0.32);
      const r1 = radius * (1 - ((i + 1) / bands) * 0.32);
      this.cylinder(cx, cy + i * bandH, cz, r0, bandH, i % 2 ? colorB : colorA, 12, r1);
    }
  }
}
