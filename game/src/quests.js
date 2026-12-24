// The evening's route: five letters and three dark lighthouses, interleaved
// so the courier keeps choosing between the forked bridges. Drift bottles
// reward detours; the clock grades the finished route.
import { FaceList } from './geometry.js';
import { groundHeightAt } from './world.js';
import { LETTER_RECIPIENTS } from './npc.js';
import { LIGHTHOUSES } from './landmarks.js';

export const ROUTE_STEPS = [
  { kind: 'letter', id: 'baker', hint: 'Deliver Mina\'s letter in Harbor Town' },
  { kind: 'lighthouse', id: 'harbor-light', hint: 'Light the Harbor Pier Light before dark' },
  { kind: 'letter', id: 'painter', hint: 'Cross Sunset Bridge: Theo waits among the maples' },
  { kind: 'letter', id: 'astronomer', hint: 'North Causeway to Dr. Wren on Snowpeak' },
  { kind: 'letter', id: 'smith', hint: 'Fork east: Old Bram at the Ember forge' },
  { kind: 'lighthouse', id: 'volcano-light', hint: 'Relight the broken Ember lighthouse' },
  { kind: 'letter', id: 'keeper', hint: 'East Lantern Bridge to Keeper Sella' },
  { kind: 'lighthouse', id: 'reef-light', hint: 'Light the Great Reef Lighthouse to finish' },
];

export const DRIFT_BOTTLES = [
  [-98, 30], [-58, 34], [-30, 18], [-24, -26], [-58, -58], [-30, -66],
  [8, -42], [44, -38], [58, -82], [86, -34], [64, 8], [88, 52],
].map(([x, z], i) => ({ id: i, x, z, taken: false }));

export class RouteQuest {
  constructor() {
    this.stepIndex = 0;
    this.delivered = new Set();
    this.lit = new Set();
    this.bottlesFound = 0;
    this.startedAt = null;
    this.finishedAt = null;
    this.message = 'Five letters, three dark lighthouses, one dusk. Press E by the scooter.';
    this.messageUntil = 0;
  }

  currentStep() { return ROUTE_STEPS[this.stepIndex] || null; }

  targetPosition() {
    const step = this.currentStep();
    if (!step) return null;
    if (step.kind === 'letter') {
      const person = LETTER_RECIPIENTS.find((p) => p.id === step.id);
      return { x: person.x, z: person.z, name: person.name };
    }
    const light = LIGHTHOUSES.find((l) => l.id === step.id);
    return { x: light.x, z: light.z, name: light.name };
  }

  say(text, now, seconds = 5) {
    this.message = text;
    this.messageUntil = now + seconds;
  }

  update(player, now) {
    if (this.startedAt === null && player.speed > 1) this.startedAt = now;
    for (const bottle of DRIFT_BOTTLES) {
      if (!bottle.taken && Math.hypot(player.x - bottle.x, player.z - bottle.z) < 3.4) {
        bottle.taken = true;
        this.bottlesFound++;
        this.say(`Drift bottle ${this.bottlesFound}/12 — a sailor's wish, still dry inside.`, now, 4);
        return 'bottle';
      }
    }
    const step = this.currentStep();
    if (!step) return null;
    const target = this.targetPosition();
    const reach = step.kind === 'lighthouse' ? 7.5 : 4.2;
    if (Math.hypot(player.x - target.x, player.z - target.z) > reach) return null;
    if (step.kind === 'letter') {
      const person = LETTER_RECIPIENTS.find((p) => p.id === step.id);
      this.delivered.add(step.id);
      this.say(`✉ ${person.name}: “${person.thanks}”`, now, 6);
    } else {
      const light = LIGHTHOUSES.find((l) => l.id === step.id);
      this.lit.add(step.id);
      this.say(`★ ${light.name} flares to life — its beam sweeps the sea.`, now, 6);
    }
    this.stepIndex++;
    if (this.stepIndex >= ROUTE_STEPS.length) {
      this.finishedAt = now;
      this.say('Route complete! Every letter home, every lighthouse lit.', now, 12);
      return 'finished';
    }
    return step.kind;
  }

  elapsedSeconds(now) {
    if (this.startedAt === null) return 0;
    return Math.max(0, (this.finishedAt ?? now) - this.startedAt);
  }

  finalGrade(now) {
    const minutes = this.elapsedSeconds(now) / 60;
    const score = 100 - Math.max(0, minutes - 4) * 6 + this.bottlesFound * 2.5;
    if (score >= 92) return 'S — Dusk Legend';
    if (score >= 78) return 'A — Swift Courier';
    if (score >= 60) return 'B — Steady Rider';
    return 'C — Night Owl';
  }
}

export function buildQuestMarkerFaces(time, quest) {
  const faces = new FaceList();
  // Golden beacon pillar over the current objective, visible across the sea.
  const target = quest.targetPosition();
  if (target) {
    const y = groundHeightAt(target.x, target.z);
    const pulse = 2.0 + Math.sin(time * 3) * 0.4;
    faces.cylinder(target.x, y, target.z, pulse, 24, 'rgba(255,209,102,0.07)', 14, pulse * 0.55);
    faces.disc(target.x, y + 0.45, target.z, 3.6 + Math.sin(time * 3) * 0.5, 'rgba(255,209,102,0.5)', 18, 2);
    const bobY = y + 9.5 + Math.sin(time * 2.4) * 0.8;
    faces.cone(target.x, bobY, target.z, 1.5, -2.6, '#ffd166', 4, 1);
  }
  // Drift bottles glint teal along the shores and bridge ends.
  for (const bottle of DRIFT_BOTTLES) {
    if (bottle.taken) continue;
    const y = groundHeightAt(bottle.x, bottle.z);
    const bob = Math.sin(time * 2.6 + bottle.id * 1.4) * 0.3;
    faces.cylinder(bottle.x, y + 0.2 + bob, bottle.z, 0.42, 1.5, '#2fd4c4', 8);
    faces.disc(bottle.x, y + 2 + bob, bottle.z, 0.9, 'rgba(120,255,235,0.5)', 10, 2);
  }
  return faces.faces;
}
