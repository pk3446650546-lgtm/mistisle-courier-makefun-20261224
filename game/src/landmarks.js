// Signature landmarks the eye navigates by: three lighthouses, the maple
// windmill, harbor clock tower, snow observatory, ember volcano, cable car,
// drifting hot-air balloons and circling gulls.
import { FaceList, shadeColor } from './geometry.js';
import { groundHeightAt, islandById } from './world.js';

export const LIGHTHOUSES = [
  { id: 'harbor-light', name: 'Harbor Pier Light', x: -104, z: 58, height: 17, stripe: '#e2483d' },
  { id: 'volcano-light', name: 'Ember Broken Light', x: 88, z: -48, height: 19, stripe: '#3e7cb1' },
  { id: 'reef-light', name: 'Great Reef Lighthouse', x: 98, z: 34, height: 27, stripe: '#e2483d' },
];

function buildLighthouse(faces, light, lit, time) {
  const y = groundHeightAt(light.x, light.z);
  faces.disc(light.x, y + 0.25, light.z, 5.4, '#f0d29a', 18);
  faces.stripedTower(light.x, y, light.z, 2.9, light.height, '#fff7ea', light.stripe, 6);
  const topY = y + light.height;
  faces.cylinder(light.x, topY, light.z, 2.15, 0.7, '#33415e', 12);
  faces.cylinder(light.x, topY + 0.7, light.z, 1.55, 2.5, lit ? '#ffe9a3' : '#5a6a86', 10);
  faces.cone(light.x, topY + 3.2, light.z, 2.25, 2.6, '#33415e', 10);
  if (lit) {
    // Two opposed rotating beams, drawn as glowing translucent wedges.
    const angle = time * 0.55 + light.x;
    for (const dir of [angle, angle + Math.PI]) {
      const reach = 58;
      const spread = 0.14;
      const tipX = light.x + Math.cos(dir) * reach;
      const tipZ = light.z + Math.sin(dir) * reach;
      faces.tri([light.x, topY + 1.9, light.z],
        [tipX + Math.cos(dir + Math.PI / 2) * reach * spread, 0.6, tipZ + Math.sin(dir + Math.PI / 2) * reach * spread],
        [tipX - Math.cos(dir + Math.PI / 2) * reach * spread, 0.6, tipZ - Math.sin(dir + Math.PI / 2) * reach * spread],
        'rgba(255,236,170,0.30)', 2);
    }
    faces.disc(light.x, topY + 1.9, light.z, 3.4, 'rgba(255,240,190,0.55)', 14, 2);
  }
  return { x: light.x, y: topY + 1.9, z: light.z, lit };
}

function buildWindmill(faces, time) {
  const isle = islandById('maple');
  const x = isle.x - 4, z = isle.z - 13;
  const y = groundHeightAt(x, z);
  faces.cylinder(x, y, z, 3.4, 15, '#fff3d6', 10, 2.3);
  faces.cone(x, y + 15, z, 3.2, 4, '#a63d40', 10);
  faces.box(x, y, z + 3.1, 1.8, 3.2, 0.5, '#7a5230');
  // Four sails turning slowly; kept in the camera-facing plane of the tower.
  const hub = [x, y + 13.6, z + 3.4];
  for (let i = 0; i < 4; i++) {
    const a = time * 0.5 + (i * Math.PI) / 2;
    const tipX = hub[0] + Math.cos(a) * 8.6;
    const tipY = hub[1] + Math.sin(a) * 8.6;
    const sideX = hub[0] + Math.cos(a + 0.32) * 6.4;
    const sideY = hub[1] + Math.sin(a + 0.32) * 6.4;
    faces.tri(hub, [tipX, tipY, hub[2]], [sideX, sideY, hub[2]], '#fff7ea');
    faces.tri(hub, [sideX, sideY, hub[2]], [hub[0] + Math.cos(a) * 2.2, hub[1] + Math.sin(a) * 2.2, hub[2]], '#f2c14e');
  }
  faces.disc(hub[0], hub[1], hub[2] + 0.2, 0.8, '#a63d40', 10);
}

function buildClockTowerAndMarket(faces, time) {
  const isle = islandById('harbor');
  const x = isle.x + 7, z = isle.z - 6;
  const y = groundHeightAt(x, z);
  faces.box(x, y, z, 5, 16, 5, '#ffe8c9');
  faces.cone(x, y + 16, z, 4.4, 5.5, '#3e7cb1', 4);
  faces.disc(x, y + 12.6, z + 2.62, 1.9, '#fff7ea', 18);
  faces.box(x, y + 12.5, z + 2.7, 0.28, 1.5, 0.12, '#33415e');
  faces.box(x + 0.55, y + 11.9, z + 2.7, 1.15, 0.28, 0.12, '#33415e');
  // Market stalls with striped awnings around the plaza.
  const awnings = ['#e2483d', '#2fae7d', '#f2c14e', '#8a5aa8', '#3e7cb1'];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.6;
    const sx = isle.x + Math.cos(a) * 11;
    const sz = isle.z + Math.sin(a) * 11;
    const sy = groundHeightAt(sx, sz);
    faces.box(sx, sy, sz, 4.6, 2.1, 3.2, '#c98d5f', a);
    faces.prismRoof(sx, sy + 2.5, sz, 5.4, 1.5, 4.0, awnings[i], a);
    faces.box(sx, sy + 2.1, sz, 3.6, 0.5, 2.4, '#ffd98a', a);
  }
  // Harbor pier and moored sailboats bobbing on the water.
  faces.box(isle.x - 24, 0.8, isle.z + 18, 22, 0.7, 5, '#a8763e', 0.5);
  for (let i = 0; i < 3; i++) {
    const bx = isle.x - 30 + i * 9;
    const bz = isle.z + 27 + (i % 2) * 5;
    const bob = Math.sin(time * 1.3 + i * 2.1) * 0.35;
    faces.box(bx, bob, bz, 6.5, 1.5, 2.4, ['#e2483d', '#3e7cb1', '#2fae7d'][i], 0.4 + i * 0.3);
    faces.cylinder(bx, bob + 1.2, bz, 0.16, 7, '#7a5230', 5);
    faces.tri([bx, bob + 8, bz], [bx, bob + 2, bz], [bx + 3.4, bob + 2.2, bz], '#fff7ea');
  }
}

function buildSnowPeakAndObservatory(faces, time) {
  const isle = islandById('snow');
  const y = groundHeightAt(isle.x, isle.z);
  faces.cone(isle.x, y - 1, isle.z, 21, 30, '#cfe2f2', 9);
  faces.cone(isle.x, y + 15, isle.z, 11.5, 15, '#ffffff', 9);
  faces.cone(isle.x - 15, y - 1, isle.z + 9, 11, 15, '#b9d2e8', 8);
  faces.cone(isle.x + 15, y - 1, isle.z + 7, 9, 12, '#d6e8f6', 8);
  // Observatory dome on the shoulder, telescope aimed at the dusk sky.
  const ox = isle.x + 14, oz = isle.z + 14;
  const oy = groundHeightAt(ox, oz);
  faces.cylinder(ox, oy, oz, 4.2, 5, '#eaf4ff', 12);
  faces.cone(ox, oy + 5, oz, 4.5, 3.4, '#4a6fa5', 12);
  faces.box(ox + 2.5, oy + 7.2, oz, 5.5, 0.9, 0.9, '#33415e', 0.5);
  // Cable car sliding between the peak and the village.
  const t = 0.5 + 0.42 * Math.sin(time * 0.16);
  const ax = isle.x + 4, az = isle.z + 6, ay = y + 22;
  const bx = isle.x + 24, bz = isle.z + 24, by = groundHeightAt(bx, bz) + 7;
  const cx = ax + (bx - ax) * t, cy = ay + (by - ay) * t, cz = az + (bz - az) * t;
  faces.box(cx, cy - 3.4, cz, 3.2, 2.8, 3.2, '#e2483d');
  faces.box(cx, cy - 1.8, cz, 3.4, 0.9, 3.4, '#ffe9a3');
  faces.cylinder(cx, cy - 0.6, cz, 0.14, 1.4, '#33415e', 5);
}

function buildEmberVolcano(faces, time) {
  const isle = islandById('volcano');
  const y = groundHeightAt(isle.x, isle.z);
  faces.cone(isle.x, y - 1, isle.z, 23, 27, '#4a3a42', 10);
  faces.cone(isle.x, y + 17, isle.z, 9.5, 9.5, '#6e3b2e', 10);
  // Glowing crater and lava rivulets running down the cone.
  const pulse = 0.82 + 0.18 * Math.sin(time * 2.4);
  faces.disc(isle.x, y + 26.2, isle.z, 4.6, `rgba(255,${Math.round(110 * pulse)},40,0.95)`, 14, 1);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.27 + 0.4;
    const topX = isle.x + Math.cos(a) * 4.2, topZ = isle.z + Math.sin(a) * 4.2;
    const botX = isle.x + Math.cos(a) * 19, botZ = isle.z + Math.sin(a) * 19;
    faces.quad([topX - 0.7, y + 25.4, topZ], [topX + 0.7, y + 25.4, topZ],
      [botX + 1.4, y + 3.4, botZ], [botX - 1.4, y + 3.4, botZ],
      `rgba(255,${Math.round(130 * pulse)},45,0.92)`, 1);
  }
  // Ash plume: soft grey discs drifting from the crater.
  for (let i = 0; i < 5; i++) {
    const drift = ((time * 0.25 + i * 0.2) % 1);
    faces.disc(isle.x + drift * 16, y + 28 + drift * 9, isle.z - drift * 5,
      2.6 + drift * 4.5, `rgba(200,190,205,${0.34 - drift * 0.22})`, 12, 2);
  }
}

function buildBalloonsAndGulls(faces, time) {
  const balloons = [
    { cx: -30, cz: -42, h: 52, color: '#e2483d', stripe: '#ffd166' },
    { cx: 42, cz: 6, h: 58, color: '#3e7cb1', stripe: '#fff3d6' },
    { cx: -88, cz: -18, h: 47, color: '#8a5aa8', stripe: '#f2c14e' },
  ];
  for (const [i, b] of balloons.entries()) {
    const x = b.cx + Math.sin(time * 0.07 + i * 2.2) * 13;
    const z = b.cz + Math.cos(time * 0.05 + i) * 9;
    const y = b.h + Math.sin(time * 0.4 + i * 1.7) * 2.2;
    faces.cone(x, y - 6.5, z, 5.6, 9.5, b.color, 10);
    faces.cone(x, y - 6.5, z, 3.4, 9.5, b.stripe, 10);
    faces.box(x, y - 10.6, z, 2.6, 2.2, 2.6, '#8a5a34');
    faces.cylinder(x, y - 8.4, z, 0.14, 2, '#5a4630', 4);
  }
  // Gull flocks circling the harbor and the reef.
  for (const flock of [{ cx: -70, cz: 18, h: 34 }, { cx: 84, cz: 52, h: 38 }]) {
    for (let i = 0; i < 7; i++) {
      const a = time * 0.32 + i * 0.9;
      const x = flock.cx + Math.cos(a) * (13 + i * 1.6);
      const z = flock.cz + Math.sin(a) * (13 + i * 1.6);
      const y = flock.h + Math.sin(time * 2 + i) * 1.4;
      const flap = Math.sin(time * 7 + i * 1.3) * 0.9;
      faces.tri([x, y, z], [x - 2.1, y + flap, z - 0.7], [x - 0.4, y, z + 0.6], '#ffffff');
      faces.tri([x, y, z], [x + 0.4, y, z + 0.6], [x + 2.1, y + flap, z - 0.7], '#eef4fb');
    }
  }
}

function buildForkSignposts(faces) {
  // Signposts where routes fork, so choosing a road is a visible decision.
  const posts = [
    { x: 4, z: -13, signs: ['Snowpeak', 'Ember', 'Reef'] },
    { x: -52, z: 46, signs: ['Maple', 'South Fork'] },
    { x: 66, z: -30, signs: ['Reef', 'Maple'] },
  ];
  const signColors = ['#3e7cb1', '#e2703a', '#2fae7d'];
  for (const post of posts) {
    const y = groundHeightAt(post.x, post.z);
    faces.cylinder(post.x, y, post.z, 0.28, 4.6, '#7a5230', 6);
    post.signs.forEach((label, i) => {
      faces.box(post.x, y + 3.9 - i * 1.05, post.z, 4.6 - i * 0.5, 0.85, 0.28, signColors[i % 3], i * 0.85 - 0.6);
    });
    faces.disc(post.x, y + 0.3, post.z, 2.6, '#f0d29a', 12);
  }
}

export function buildLandmarkFaces(time, litLighthouses) {
  const faces = new FaceList();
  const lampPoints = LIGHTHOUSES.map((light) =>
    buildLighthouse(faces, light, litLighthouses.has(light.id), time));
  buildWindmill(faces, time);
  buildClockTowerAndMarket(faces, time);
  buildSnowPeakAndObservatory(faces, time);
  buildEmberVolcano(faces, time);
  buildBalloonsAndGulls(faces, time);
  buildForkSignposts(faces);
  return { faces: faces.faces, lampPoints };
}

export function shadeLandmarkColor(hex, factor) { return shadeColor(hex, factor); }
