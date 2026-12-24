// Mistisle Courier — a dusk archipelago you cross on foot and by scooter,
// delivering five letters and relighting three lighthouses before full dark.
// Everything is procedural: no libraries, no network, no asset files.
import { buildStaticWorldFaces, buildSeaAndSkyBackdrop, groundHeightAt } from './world.js';
import { buildLandmarkFaces } from './landmarks.js';
import { FollowCamera, paintFaces } from './camera.js';
import { Courier } from './player.js';
import { buildNpcFaces } from './npc.js';
import { RouteQuest, buildQuestMarkerFaces, DRIFT_BOTTLES } from './quests.js';
import { drawHud } from './hud.js';
import { CourierAudio } from './audio.js';
import { FaceList } from './geometry.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const state = {
  time: 0,
  dayPhase: 0.08,
  showMap: false,
  frozenShot: false,
  player: new Courier(),
  camera: new FollowCamera(),
  quest: new RouteQuest(),
  audio: new CourierAudio(),
};
const staticFaces = buildStaticWorldFaces();
const input = { forward: false, back: false, left: false, right: false, run: false, jump: false };

function buildSeaSurfaceFaces(time, dayPhase) {
  const faces = new FaceList();
  const size = 640, cells = 30, step = size / cells;
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) {
      const x = -size / 2 + i * step;
      const z = -size / 2 - 20 + j * step;
      const sparkle = Math.sin(time * 1.4 + i * 2.3 + j * 1.1) > 0.78;
      const night = dayPhase > 0.6;
      const base = night
        ? ((i + j) % 2 ? '#12294f' : '#152f59')
        : ((i + j) % 2 ? '#1e6391' : '#216b9a');
      faces.quad([x, -0.45, z], [x + step, -0.45, z], [x + step, -0.45, z + step], [x, -0.45, z + step],
        sparkle ? (night ? '#1e4066' : '#2f7fae') : base);
    }
  }
  return faces.faces;
}

function placeCourier(x, z, heading, riding) {
  const p = state.player;
  p.x = x; p.z = z; p.heading = heading; p.riding = riding;
  p.y = groundHeightAt(x, z);
  p.scooterX = x; p.scooterZ = z; p.scooterHeading = heading;
  p.speed = riding ? 16 : 0;
}

function applyShotPreset(name) {
  const q = state.quest;
  state.frozenShot = true;
  if (name === 'cover') {
    // Riding Sunset Bridge toward Maple Isle: windmill, snowpeak, volcano
    // and the reef light all share the frame with the glowing route.
    state.time = 42; state.dayPhase = 0.14;
    q.delivered = new Set(['baker']);
    q.lit = new Set(['harbor-light']);
    q.stepIndex = 2; q.bottlesFound = 3; q.startedAt = 0;
    placeCourier(-40, 13.5, 2.18, true);
    state.camera.snapBehind(state.player, 2.18, 0.31, 25);
    q.say('✉ Next: Theo the Maple Painter, across Sunset Bridge', state.time, 999);
  } else if (name === 'route') {
    // The fork on Maple Isle: signpost, red forest, Ember volcano ahead.
    state.time = 96; state.dayPhase = 0.34;
    q.delivered = new Set(['baker', 'painter', 'astronomer']);
    q.lit = new Set(['harbor-light']);
    q.stepIndex = 4; q.bottlesFound = 6; q.startedAt = 0;
    placeCourier(-8, 0, 2.05, true);
    state.camera.snapBehind(state.player, 2.02, 0.29, 24);
    q.say('Fork ahead: steep Ember Span, or the long flat South Fork?', state.time, 999);
  } else if (name === 'map') {
    state.time = 70; state.dayPhase = 0.26;
    q.delivered = new Set(['baker', 'painter']);
    q.lit = new Set(['harbor-light']);
    q.stepIndex = 3; q.bottlesFound = 5; q.startedAt = 0;
    placeCourier(-16, -4, 2.4, true);
    state.camera.snapBehind(state.player, 2.4, 0.42, 34);
    state.showMap = true;
  } else if (name === 'night') {
    // The Great Reef Lighthouse lit, beams sweeping a starlit sea.
    state.time = 318; state.dayPhase = 0.96;
    q.delivered = new Set(['baker', 'painter', 'astronomer', 'smith', 'keeper']);
    q.lit = new Set(['harbor-light', 'volcano-light', 'reef-light']);
    q.stepIndex = 8; q.bottlesFound = 9; q.startedAt = 0; q.finishedAt = 318;
    for (let i = 0; i < 9; i++) DRIFT_BOTTLES[i].taken = true;
    placeCourier(84, 52, 2.5, true);
    state.camera.snapBehind(state.player, 2.22, 0.02, 46);
  }
}

const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) applyShotPreset(shotName);
else {
  // Start on the harbor plaza facing the market and the road east, scooter
  // parked at his side — the first frame already shows where the route goes.
  placeCourier(-90, 50, 1.15, false);
  state.player.scooterX = -86.8;
  state.player.scooterZ = 47.2;
  state.player.scooterHeading = 1.15;
  state.camera.snapBehind(state.player, 1.15, 0.32, 27);
}

const KEYMAP = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump',
};
addEventListener('keydown', (event) => {
  state.audio.unlockOnFirstGesture();
  if (KEYMAP[event.code]) { input[KEYMAP[event.code]] = true; event.preventDefault(); }
  if (event.code === 'KeyE' && !event.repeat) {
    const note = state.player.toggleScooter();
    state.quest.say(note, state.time, 4);
  }
  if (event.code === 'KeyM' && !event.repeat) state.showMap = !state.showMap;
  if (event.code === 'KeyR' && state.quest.finishedAt !== null) location.reload();
});
addEventListener('keyup', (event) => {
  if (KEYMAP[event.code]) input[KEYMAP[event.code]] = false;
});

let dragging = null;
canvas.addEventListener('pointerdown', (event) => {
  state.audio.unlockOnFirstGesture();
  dragging = { x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  state.camera.dragLook(event.clientX - dragging.x, event.clientY - dragging.y);
  dragging = { x: event.clientX, y: event.clientY };
});
canvas.addEventListener('pointerup', () => { dragging = null; });
canvas.addEventListener('wheel', (event) => state.camera.zoomBy(event.deltaY), { passive: true });

function resizeCanvas() {
  const ratio = Math.min(1.5, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * ratio);
  canvas.height = Math.round(innerHeight * ratio);
}
addEventListener('resize', resizeCanvas);
resizeCanvas();

let lastTimestamp = performance.now();
let statusTimer = 0;
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastTimestamp) / 1000);
  lastTimestamp = nowMs;
  if (!state.frozenShot) {
    state.time += dt;
    state.dayPhase = Math.min(1, 0.08 + state.time / 420);
    state.player.update(dt, input, state.camera.yaw);
    const event = state.quest.update(state.player, state.time);
    if (event === 'letter') state.audio.letterDeliveredChime();
    if (event === 'lighthouse') state.audio.lighthouseLitChord();
    if (event === 'bottle') state.audio.bottlePickupPlink();
    if (event === 'finished') state.audio.routeCompleteFanfare();
    const moving = state.player.speed > 2.5;
    state.camera.easeToward(state.player, dt, moving && !dragging ? state.player.heading : null);
    state.audio.updateEngine(state.player.speed / 30, state.player.riding);
  }

  const width = canvas.width, height = canvas.height;
  buildSeaAndSkyBackdrop(ctx, width, height, state.dayPhase, state.time);
  const landmarks = buildLandmarkFaces(state.time, state.quest.lit);
  const activeStep = state.quest.currentStep();
  const faces = [
    ...buildSeaSurfaceFaces(state.time, state.dayPhase),
    ...staticFaces,
    ...landmarks.faces,
    ...buildNpcFaces(state.time, state.quest.delivered,
      activeStep && activeStep.kind === 'letter' ? activeStep.id : null),
    ...buildQuestMarkerFaces(state.time, state.quest),
    ...state.player.buildFaces(state.time),
  ];
  const project = state.camera.projector(width, height);
  const fog = state.dayPhase < 0.5 ? 'rgba(255,158,110,ALPHA)' : 'rgba(24,32,74,ALPHA)';
  paintFaces(ctx, faces, project, fog);
  drawHud(ctx, width, height, state);

  statusTimer -= dt;
  if (statusTimer <= 0) {
    statusTimer = 2;
    const step = state.quest.currentStep();
    statusLine.textContent = step
      ? `${step.hint}. Letters ${state.quest.delivered.size} of 5, lighthouses ${state.quest.lit.size} of 3.`
      : 'Route complete. Every letter delivered and every lighthouse lit.';
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
