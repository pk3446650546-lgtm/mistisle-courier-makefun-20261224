// Heads-up display: quest tracker with direction arrow and distance, a
// minimap painted in the islands' own colours, and the full archipelago map.
import { ISLANDS, BRIDGES, islandById } from './world.js';
import { LIGHTHOUSES } from './landmarks.js';
import { DRIFT_BOTTLES } from './quests.js';

const WORLD_BOUNDS = { minX: -135, maxX: 140, minZ: -140, maxZ: 95 };

function mapScale(box) {
  // One uniform scale for both axes, centred, so island circles stay round
  // and never swallow their neighbours on the wide map panel.
  return Math.min(
    box.w / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX),
    box.h / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ));
}

function worldToMap(x, z, box) {
  const scale = mapScale(box);
  const offsetX = box.x + (box.w - (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX) * scale) / 2;
  const offsetY = box.y + (box.h - (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ) * scale) / 2;
  return [offsetX + (x - WORLD_BOUNDS.minX) * scale,
    offsetY + (z - WORLD_BOUNDS.minZ) * scale];
}

function roundedPanel(ctx, x, y, w, h, radius, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,225,170,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawArchipelagoMap(ctx, box, state, detailed) {
  const sea = ctx.createLinearGradient(box.x, box.y, box.x, box.y + box.h);
  sea.addColorStop(0, '#2a4a8c');
  sea.addColorStop(1, '#174a73');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, detailed ? 18 : 12);
  ctx.clip();
  ctx.fillStyle = sea;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  // Bridges first, so island blobs cap their ends like the real crossings.
  ctx.lineCap = 'round';
  for (const bridge of BRIDGES) {
    const a = islandById(bridge.from), b = islandById(bridge.to);
    const [ax, ay] = worldToMap(a.x, a.z, box);
    const [bx, by] = worldToMap(b.x, b.z, box);
    ctx.strokeStyle = '#e8b07d';
    ctx.lineWidth = detailed ? 7 : 3.5;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,233,163,0.9)';
    ctx.lineWidth = detailed ? 2 : 1.2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.setLineDash([]);
  }
  const scale = mapScale(box);
  for (const island of ISLANDS) {
    const [cx, cy] = worldToMap(island.x, island.z, box);
    ctx.beginPath();
    ctx.arc(cx, cy, island.radius * scale * 1.12, 0, Math.PI * 2);
    ctx.fillStyle = '#f2d492';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, island.radius * scale, 0, Math.PI * 2);
    ctx.fillStyle = island.map;
    ctx.fill();
    if (island.id === 'snow') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - island.radius * scale * 0.62);
      ctx.lineTo(cx - island.radius * scale * 0.45, cy + island.radius * scale * 0.3);
      ctx.lineTo(cx + island.radius * scale * 0.45, cy + island.radius * scale * 0.3);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    if (island.id === 'volcano') {
      ctx.beginPath();
      ctx.arc(cx, cy, island.radius * scale * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ff7a2e';
      ctx.fill();
    }
    if (detailed) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 5;
      ctx.fillText(island.name, cx, cy + island.radius * scale + 20);
      ctx.shadowBlur = 0;
    }
  }
  // Lighthouse pins: hollow until lit, then a golden star.
  for (const light of LIGHTHOUSES) {
    const [lx, ly] = worldToMap(light.x, light.z, box);
    const lit = state.quest.lit.has(light.id);
    ctx.beginPath();
    ctx.arc(lx, ly, detailed ? 8 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ffd166' : '#5a6a86';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (lit) {
      ctx.fillStyle = '#7a4a00';
      ctx.font = `bold ${detailed ? 13 : 8}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('★', lx, ly + (detailed ? 4.5 : 3));
    }
  }
  if (detailed) {
    for (const bottle of DRIFT_BOTTLES) {
      if (bottle.taken) continue;
      const [bx, by] = worldToMap(bottle.x, bottle.z, box);
      ctx.beginPath();
      ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#2fd4c4';
      ctx.fill();
    }
  }
  // Objective marker pulses over the next letter or lighthouse.
  const target = state.quest.targetPosition();
  if (target) {
    const [tx, ty] = worldToMap(target.x, target.z, box);
    const pulse = (detailed ? 13 : 8) + Math.sin(state.time * 4) * 3;
    ctx.beginPath();
    ctx.arc(tx, ty, pulse, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = `bold ${detailed ? 20 : 13}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('✉', tx, ty - pulse - 4);
  }
  // The courier arrow, rotated to his heading.
  const [px, py] = worldToMap(state.player.x, state.player.z, box);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(Math.atan2(Math.sin(state.player.heading), -Math.cos(state.player.heading)) + Math.PI);
  ctx.beginPath();
  const s = detailed ? 13 : 8;
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.62, s * 0.8);
  ctx.lineTo(0, s * 0.35);
  ctx.lineTo(-s * 0.62, s * 0.8);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e2483d';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, detailed ? 18 : 12);
  ctx.strokeStyle = 'rgba(255,225,170,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function drawHud(ctx, width, height, state) {
  const { quest, player, time } = state;
  // Title ribbon, top-left.
  roundedPanel(ctx, 16, 14, 318, 62, 14, 'rgba(24,20,54,0.72)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText('✉ Mistisle Courier', 32, 45);
  ctx.fillStyle = '#ffe9c9';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Five letters · three lighthouses · one dusk', 33, 66);

  // Quest tracker under the title.
  const step = quest.currentStep();
  roundedPanel(ctx, 16, 86, 386, 104, 14, 'rgba(24,20,54,0.72)');
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(step ? `ROUTE ${quest.stepIndex + 1}/8` : 'ROUTE COMPLETE', 32, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  const hint = step ? step.hint : 'Sail home under the lit beams, courier.';
  wrapText(ctx, hint, 32, 136, 356, 21, 2);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText(`✉ Letters ${quest.delivered.size}/5   ★ Lighthouses ${quest.lit.size}/3   Bottles ${quest.bottlesFound}/12`, 32, 180);

  // Direction arrow + distance to the objective, top-centre.
  const target = quest.targetPosition();
  if (target) {
    const dx = target.x - player.x, dz = target.z - player.z;
    const dist = Math.round(Math.hypot(dx, dz));
    const bearing = Math.atan2(dx, dz);
    let rel = bearing - state.camera.yaw;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    roundedPanel(ctx, width / 2 - 152, 14, 304, 56, 28, 'rgba(24,20,54,0.72)');
    ctx.save();
    ctx.translate(width / 2 - 112, 42);
    ctx.rotate(rel);
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(10, 12); ctx.lineTo(0, 5); ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${target.name}`, width / 2 - 86, 40);
    ctx.fillStyle = '#ffe9c9';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`${dist} m · follow the golden beacon`, width / 2 - 86, 60);
  }

  // Dusk clock, top-right: the sky itself is the timer.
  roundedPanel(ctx, width - 196, 14, 180, 56, 14, 'rgba(24,20,54,0.72)');
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const phaseLabel = state.dayPhase < 0.35 ? 'Golden dusk' : state.dayPhase < 0.75 ? 'Night falling' : 'Starlit night';
  ctx.fillText(phaseLabel, width - 106, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`Route time ${formatClock(quest.elapsedSeconds(time))}`, width - 106, 59);

  // Minimap, bottom-right.
  drawArchipelagoMap(ctx, { x: width - 238, y: height - 238, w: 222, h: 222 }, state, false);
  ctx.fillStyle = 'rgba(255,233,201,0.95)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MISTISLE · press M for map', width - 127, height - 246);

  // Controls footer, bottom-left.
  roundedPanel(ctx, 16, height - 64, 560, 48, 12, 'rgba(24,20,54,0.66)');
  ctx.fillStyle = '#ffe9c9';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(player.riding
    ? 'WASD ride · Shift boost · Space hop · E get off · drag mouse look · M map'
    : 'WASD walk · Shift run · Space jump · E ride scooter · drag mouse look · M map', 32, height - 34);

  // Toast message from the last delivery or discovery.
  if (time < quest.messageUntil) {
    ctx.font = 'bold 18px system-ui, sans-serif';
    const w = Math.min(width - 80, ctx.measureText(quest.message).width + 48);
    roundedPanel(ctx, (width - w) / 2, height - 128, w, 46, 23, 'rgba(60,36,8,0.82)');
    ctx.fillStyle = '#ffe9a3';
    ctx.textAlign = 'center';
    ctx.fillText(quest.message, width / 2, height - 99);
  }

  if (state.showMap) drawBigMapOverlay(ctx, width, height, state);
  if (quest.finishedAt !== null) drawFinishPanel(ctx, width, height, state);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = trial;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

function drawBigMapOverlay(ctx, width, height, state) {
  ctx.fillStyle = 'rgba(10,10,34,0.72)';
  ctx.fillRect(0, 0, width, height);
  const boxW = Math.min(width - 160, 920);
  const boxH = Math.min(height - 150, 560);
  const box = { x: (width - boxW) / 2, y: (height - boxH) / 2 + 26, w: boxW, h: boxH };
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('The Mistisle Archipelago', width / 2, box.y - 44);
  ctx.fillStyle = '#ffe9c9';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Forked bridges: Ember Span is steep and short · South Fork is long and flat · teal dots are drift bottles', width / 2, box.y - 18);
  drawArchipelagoMap(ctx, box, state, true);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Press M to return to the road', width / 2, box.y + box.h + 34);
}

function drawFinishPanel(ctx, width, height, state) {
  const { quest, time } = state;
  const w = 460, h = 232;
  const x = 16, y = height - h - 84;
  roundedPanel(ctx, x, y, w, h, 22, 'rgba(24,20,54,0.88)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 36px system-ui, sans-serif';
  const centreX = x + w / 2;
  ctx.fillText('★ Route Complete ★', centreX, y + 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Every letter delivered, every lighthouse lit.', centreX, y + 94);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText(`Time ${formatClock(quest.elapsedSeconds(time))}   ·   Bottles ${quest.bottlesFound}/12   ·   Letters 5/5   ·   Lights 3/3`, centreX, y + 134);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(quest.finalGrade(time), centreX, y + 184);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press R to ride the dusk route again', centreX, y + 220);
}
