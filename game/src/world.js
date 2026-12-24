// The archipelago itself: five colour-coded islands, forked bridge routes,
// roads, forests and villages. The minimap reuses these exact colours and
// positions, so the map always matches the world the player sees.
import { FaceList, makeSeededRandom, shadeColor } from './geometry.js';

export const ISLANDS = [
  { id: 'harbor', name: 'Harbor Town', x: -82, z: 42, radius: 37, height: 5.5, top: '#58b368', slope: '#3e8e5a', sand: '#f2d492', map: '#58b368' },
  { id: 'maple', name: 'Maple Bridge Isle', x: -16, z: -4, radius: 35, height: 6.5, top: '#e2703a', slope: '#b84a2e', sand: '#f4cf8e', map: '#e2703a' },
  { id: 'snow', name: 'Snowpeak Isle', x: -48, z: -88, radius: 36, height: 9, top: '#eef4fb', slope: '#9db8d2', sand: '#d9e6f2', map: '#dfeaf6' },
  { id: 'volcano', name: 'Ember Volcano Isle', x: 72, z: -66, radius: 35, height: 8, top: '#5a4a52', slope: '#3d3238', sand: '#8a7468', map: '#6b5560' },
  { id: 'reef', name: 'Lighthouse Reef', x: 98, z: 34, radius: 24, height: 4.5, top: '#4fae8f', slope: '#357a68', sand: '#f6dd9f', map: '#4fae8f' },
];

export const BRIDGES = [
  { from: 'harbor', to: 'maple', label: 'Sunset Bridge' },
  { from: 'maple', to: 'snow', label: 'North Causeway' },
  { from: 'maple', to: 'volcano', label: 'Ember Span (steep shortcut)' },
  { from: 'volcano', to: 'reef', label: 'East Lantern Bridge' },
  { from: 'harbor', to: 'reef', label: 'South Fork (long flat road)' },
  { from: 'maple', to: 'reef', label: 'Middle Crossing' },
];

export function islandById(id) { return ISLANDS.find((i) => i.id === id); }

function islandHeightAt(island, x, z) {
  const dx = x - island.x, dz = z - island.z;
  const dist = Math.hypot(dx, dz) / island.radius;
  if (dist >= 1) return -3;
  const dome = Math.cos(Math.min(1, dist) * Math.PI * 0.5);
  return -1.2 + (island.height + 1.2) * Math.pow(dome, 1.35);
}

function bridgeDeckHeight(a, b, x, z) {
  const abx = b.x - a.x, abz = b.z - a.z;
  const len2 = abx * abx + abz * abz;
  const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / len2));
  const px = a.x + abx * t, pz = a.z + abz * t;
  const off = Math.hypot(x - px, z - pz);
  if (off > 4.2) return -3;
  const arch = Math.sin(t * Math.PI) * 2.6;
  return 3.4 + arch - off * 0.12;
}

export function groundHeightAt(x, z) {
  let h = -3;
  for (const island of ISLANDS) h = Math.max(h, islandHeightAt(island, x, z));
  for (const bridge of BRIDGES) {
    h = Math.max(h, bridgeDeckHeight(islandById(bridge.from), islandById(bridge.to), x, z));
  }
  return h;
}

export function isOnLandOrBridge(x, z) { return groundHeightAt(x, z) > 0.4; }

function buildIslandTerrain(faces, island) {
  const rings = [
    { r: 1.0, lift: -1.4, color: island.sand },
    { r: 0.86, lift: 0.35, color: island.slope },
    { r: 0.62, lift: 0.72, color: island.top },
    { r: 0.34, lift: 0.94, color: shadeColor(island.top, 1.08) },
  ];
  const segments = 30;
  const ringPoint = (ring, i) => {
    const a = (i / segments) * Math.PI * 2;
    const wobble = 1 + 0.05 * Math.sin(a * 3 + island.x);
    const x = island.x + Math.cos(a) * island.radius * ring.r * wobble;
    const z = island.z + Math.sin(a) * island.radius * ring.r * wobble;
    return [x, Math.max(-1.6, groundHeightAt(x, z) + (ring.r === 1 ? -0.6 : 0.05)), z];
  };
  for (let k = 0; k < rings.length; k++) {
    const outer = rings[k];
    const inner = rings[k + 1];
    for (let i = 0; i < segments; i++) {
      const shade = 0.94 + 0.1 * ((i * 7 + k * 3) % 5) / 4;
      if (inner) {
        faces.quad(ringPoint(outer, i), ringPoint(outer, i + 1),
          ringPoint(inner, i + 1), ringPoint(inner, i),
          shadeColor(outer.color.startsWith('#') ? outer.color : island.top, shade));
      } else {
        faces.tri(ringPoint(outer, i), ringPoint(outer, i + 1),
          [island.x, island.height + 0.1, island.z], shadeColor(island.top, shade));
      }
    }
  }
}

function buildRoadRibbon(faces, points, width, color, glow = 0) {
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[i + 1];
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz) || 1;
    const nx = (-dz / len) * width, nz = (dx / len) * width;
    const lift = 0.16;
    faces.quad(
      [ax - nx, groundHeightAt(ax - nx, az - nz) + lift, az - nz],
      [ax + nx, groundHeightAt(ax + nx, az + nz) + lift, az + nz],
      [bx + nx, groundHeightAt(bx + nx, bz + nz) + lift, bz + nz],
      [bx - nx, groundHeightAt(bx - nx, bz - nz) + lift, bz - nz],
      color, glow);
  }
}

function bridgePoints(a, b, steps = 14) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]);
  }
  return pts;
}

function buildBridge(faces, bridge) {
  const a = islandById(bridge.from);
  const b = islandById(bridge.to);
  const pts = bridgePoints(a, b);
  buildRoadRibbon(faces, pts, 3.4, '#c98d5f');
  buildRoadRibbon(faces, pts, 2.5, '#e8b07d');
  // Posts and rails so the crossing reads as a bridge, not a land strip.
  for (let i = 1; i < pts.length - 1; i += 2) {
    const [x, z] = pts[i];
    const y = groundHeightAt(x, z);
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const nx = -dz / len, nz = dx / len;
    for (const side of [-3.2, 3.2]) {
      faces.cylinder(x + nx * side, -1.5, z + nz * side, 0.32, y + 2.6, '#7a5230', 6);
      faces.box(x + nx * side, y + 1.05, z + nz * side, 0.34, 0.34, 0.34, '#ffd166');
    }
  }
  // Glowing centre dashes: the courier route the eye follows across the sea.
  for (let i = 0; i < pts.length - 1; i++) {
    const [x, z] = pts[i];
    faces.disc(x, groundHeightAt(x, z) + 0.34, z, 0.55, '#ffe9a3', 8, 1);
  }
}

function buildIslandRoads(faces) {
  for (const island of ISLANDS) {
    const spokes = BRIDGES
      .filter((b) => b.from === island.id || b.to === island.id)
      .map((b) => islandById(b.from === island.id ? b.to : b.from));
    for (const other of spokes) {
      const dx = other.x - island.x, dz = other.z - island.z;
      const len = Math.hypot(dx, dz);
      const edge = [island.x + (dx / len) * island.radius * 0.92, island.z + (dz / len) * island.radius * 0.92];
      const mid = [island.x + (dx / len) * island.radius * 0.45, island.z + (dz / len) * island.radius * 0.45];
      buildRoadRibbon(faces, [[island.x, island.z], mid, edge], 2.2, '#e8c188');
    }
    faces.disc(island.x, groundHeightAt(island.x, island.z) + 0.2, island.z, 5.2, '#f0d29a', 20);
  }
}

function buildForest(faces, island, rand, treeColors, count, pineShape) {
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = island.radius * (0.3 + rand() * 0.58);
    const x = island.x + Math.cos(a) * r;
    const z = island.z + Math.sin(a) * r;
    const y = groundHeightAt(x, z);
    if (y < 0.8) continue;
    const color = treeColors[Math.floor(rand() * treeColors.length)];
    const size = 0.85 + rand() * 0.9;
    faces.cylinder(x, y, z, 0.22 * size, 1.5 * size, '#6b4630', 5);
    if (pineShape) {
      faces.cone(x, y + 1.1 * size, z, 1.5 * size, 3.6 * size, color, 7);
      faces.cone(x, y + 2.8 * size, z, 1.0 * size, 2.6 * size, shadeColor(color, 1.12), 7);
    } else {
      faces.cone(x, y + 1.2 * size, z, 1.7 * size, 2.7 * size, color, 7);
      faces.cone(x + 0.7 * size, y + 1.9 * size, z + 0.3, 1.1 * size, 2.0 * size, shadeColor(color, 1.15), 7);
    }
  }
}

function buildVillage(faces, island, rand, wallColors, roofColors, count) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rand() * 0.5;
    const r = island.radius * (0.34 + rand() * 0.3);
    const x = island.x + Math.cos(a) * r;
    const z = island.z + Math.sin(a) * r;
    const y = groundHeightAt(x, z);
    if (y < 0.8) continue;
    const w = 4.4 + rand() * 2.2, d = 4 + rand() * 1.8, h = 3 + rand() * 1.6;
    const yaw = rand() * Math.PI;
    faces.box(x, y, z, w, h, d, wallColors[Math.floor(rand() * wallColors.length)], yaw);
    faces.prismRoof(x, y + h, z, w + 0.7, 1.9, d + 0.7, roofColors[Math.floor(rand() * roofColors.length)], yaw);
    // Warm window glow: tiny bright faces that read at dusk and at night.
    faces.box(x, y + h * 0.45, z, w * 0.3, 0.9, d * 0.3, '#ffd98a', yaw);
  }
}

function buildRocksAndCrystals(faces, rand) {
  for (const island of ISLANDS) {
    for (let i = 0; i < 9; i++) {
      const a = rand() * Math.PI * 2;
      const r = island.radius * (0.55 + rand() * 0.4);
      const x = island.x + Math.cos(a) * r;
      const z = island.z + Math.sin(a) * r;
      const y = groundHeightAt(x, z);
      if (y < 0.4) continue;
      faces.cone(x, y, z, 0.9 + rand() * 1.3, 1.2 + rand() * 1.8, '#8d93a5', 5);
    }
  }
}

export function buildStaticWorldFaces() {
  const faces = new FaceList();
  const rand = makeSeededRandom(20261224);
  for (const island of ISLANDS) buildIslandTerrain(faces, island);
  for (const bridge of BRIDGES) buildBridge(faces, bridge);
  buildIslandRoads(faces);
  buildForest(faces, islandById('harbor'), rand, ['#2f9e63', '#43b06f', '#1f7a4d'], 34, false);
  buildForest(faces, islandById('maple'), rand, ['#e2483d', '#f07f2e', '#d92b4f', '#f5a623'], 52, false);
  buildForest(faces, islandById('snow'), rand, ['#2e6f8e', '#3d8fa8', '#e8f2fa'], 40, true);
  buildForest(faces, islandById('volcano'), rand, ['#4a3a42', '#6e3b2e'], 12, true);
  buildForest(faces, islandById('reef'), rand, ['#2fae7d', '#57c785'], 16, false);
  buildVillage(faces, islandById('harbor'), rand, ['#fff3d6', '#ffd9b0', '#cfe8ff'], ['#c94f42', '#8a5aa8', '#3e7cb1'], 11);
  buildVillage(faces, islandById('maple'), rand, ['#ffe8c9', '#ffd1dc'], ['#a63d40', '#7a4a8c'], 6);
  buildVillage(faces, islandById('snow'), rand, ['#eaf4ff', '#d6e6f5'], ['#4a6fa5', '#7a4a8c'], 5);
  buildVillage(faces, islandById('reef'), rand, ['#fff3d6'], ['#2e8b8b'], 3);
  buildRocksAndCrystals(faces, rand);
  return faces.faces;
}

export function buildSeaAndSkyBackdrop(ctx, width, height, dayPhase, time) {
  // dayPhase 0 = golden dusk, 1 = full night.
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.72);
  if (dayPhase < 0.5) {
    sky.addColorStop(0, '#3b2f6e');
    sky.addColorStop(0.45, '#9b4a8c');
    sky.addColorStop(0.75, '#ff7e5f');
    sky.addColorStop(1, '#feb47b');
  } else {
    sky.addColorStop(0, '#070d2b');
    sky.addColorStop(0.55, '#1b2a5e');
    sky.addColorStop(0.85, '#4a3a7a');
    sky.addColorStop(1, '#8a5a7a');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  // Stars fade in with the night; positions are fixed so they never twinkle-jump.
  const starRand = makeSeededRandom(777);
  ctx.fillStyle = `rgba(255,255,255,${0.25 + dayPhase * 0.75})`;
  for (let i = 0; i < 130; i++) {
    const sx = starRand() * width;
    const sy = starRand() * height * 0.45;
    const s = starRand() * 1.8 + 0.5;
    ctx.fillRect(sx, sy, s, s);
  }
  // Low sun / moon disc on the horizon line the camera faces.
  const sunX = width * 0.68, sunY = height * (0.34 + dayPhase * 0.16);
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, dayPhase < 0.5 ? 'rgba(255,214,140,0.95)' : 'rgba(220,232,255,0.9)');
  glow.addColorStop(1, 'rgba(255,180,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.beginPath();
  ctx.arc(sunX, sunY, dayPhase < 0.5 ? 34 : 24, 0, Math.PI * 2);
  ctx.fillStyle = dayPhase < 0.5 ? '#ffe3a3' : '#eef4ff';
  ctx.fill();
  // Distant mountain silhouettes anchor the horizon behind the islands.
  ctx.fillStyle = dayPhase < 0.5 ? 'rgba(74,52,110,0.75)' : 'rgba(16,24,58,0.9)';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.58);
  const peaks = [0.08, 0.44, 0.2, 0.52, 0.34, 0.4, 0.5, 0.54, 0.66, 0.42, 0.8, 0.52, 0.93, 0.45, 1.0, 0.56];
  for (let i = 0; i < peaks.length; i += 2) ctx.lineTo(width * peaks[i], height * peaks[i + 1]);
  ctx.lineTo(width, height * 0.62);
  ctx.lineTo(0, height * 0.62);
  ctx.closePath();
  ctx.fill();
  // Sea: deep gradient plus moving sparkle bands.
  const sea = ctx.createLinearGradient(0, height * 0.58, 0, height);
  sea.addColorStop(0, dayPhase < 0.5 ? '#7a5a9e' : '#14224e');
  sea.addColorStop(0.35, dayPhase < 0.5 ? '#2e6f9e' : '#0e2a4a');
  sea.addColorStop(1, dayPhase < 0.5 ? '#174a73' : '#081a33');
  ctx.fillStyle = sea;
  ctx.fillRect(0, height * 0.58, width, height * 0.42);
  ctx.strokeStyle = `rgba(255,220,170,${Math.max(0.04, 0.22 - dayPhase * 0.18)})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const yy = height * 0.6 + i * height * 0.016;
    const offset = Math.sin(time * 0.7 + i * 1.7) * 26;
    ctx.beginPath();
    ctx.moveTo(width * 0.56 + offset, yy);
    ctx.lineTo(width * 0.8 + offset, yy);
    ctx.stroke();
  }
}
