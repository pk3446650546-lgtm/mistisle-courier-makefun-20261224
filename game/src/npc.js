// Islanders who stroll their plazas, plus the five letter recipients who
// wait with a floating envelope marker until their mail arrives.
import { FaceList } from './geometry.js';
import { groundHeightAt, islandById } from './world.js';

export const LETTER_RECIPIENTS = [
  { id: 'baker', name: 'Mina the Baker', island: 'harbor', x: -72, z: 34, coat: '#e2483d', thanks: 'My sister\'s recipe, at last! Warm bread for the road, courier.' },
  { id: 'painter', name: 'Theo the Maple Painter', island: 'maple', x: -8, z: 4, coat: '#f07f2e', thanks: 'A commission from the capital! The maples will pay for winter.' },
  { id: 'astronomer', name: 'Dr. Wren, Astronomer', island: 'snow', x: -34, z: -74, coat: '#3e7cb1', thanks: 'Star charts from the south. Tonight we name a new constellation.' },
  { id: 'smith', name: 'Old Bram the Smith', island: 'volcano', x: 84, z: -56, coat: '#6e3b2e', thanks: 'My grandson writes he is coming home. The forge will glow tonight.' },
  { id: 'keeper', name: 'Keeper Sella', island: 'reef', x: 92, z: 44, coat: '#15917b', thanks: 'The relief roster! One more lit night, then I sail home.' },
];

const STROLLERS = [
  { island: 'harbor', coat: '#8a5aa8', phase: 0.0 }, { island: 'harbor', coat: '#2fae7d', phase: 2.1 },
  { island: 'harbor', coat: '#f2c14e', phase: 4.0 }, { island: 'maple', coat: '#d92b4f', phase: 1.2 },
  { island: 'maple', coat: '#3e7cb1', phase: 3.4 }, { island: 'snow', coat: '#e8f2fa', phase: 0.7 },
  { island: 'snow', coat: '#4a6fa5', phase: 2.8 }, { island: 'volcano', coat: '#b5651d', phase: 1.9 },
  { island: 'reef', coat: '#ffd166', phase: 5.1 }, { island: 'harbor', coat: '#15917b', phase: 5.8 },
];

function buildPerson(faces, x, z, heading, coat, walkPhase, marker) {
  const y = groundHeightAt(x, z);
  const swing = Math.sin(walkPhase) * 0.4;
  const fwdX = Math.sin(heading), fwdZ = Math.cos(heading);
  const sideX = Math.cos(heading), sideZ = -Math.sin(heading);
  const at = (side, up, fwd) => [x + sideX * side + fwdX * fwd, y + up, z + sideZ * side + fwdZ * fwd];
  faces.box(...at(-0.3, 0, swing), 0.38, 1.15, 0.42, '#33415e', heading);
  faces.box(...at(0.3, 0, -swing), 0.38, 1.15, 0.42, '#33415e', heading);
  faces.box(...at(0, 1.15, 0), 1.05, 1.3, 0.68, coat, heading);
  faces.box(...at(-0.72, 1.5, -swing), 0.32, 0.95, 0.36, coat, heading);
  faces.box(...at(0.72, 1.5, swing), 0.32, 0.95, 0.36, coat, heading);
  faces.box(...at(0, 2.5, 0.03), 0.78, 0.82, 0.76, '#f2c49b', heading);
  faces.box(...at(0, 3.28, 0), 0.9, 0.3, 0.9, '#33415e', heading);
  if (marker) {
    // Bobbing golden envelope: this islander is waiting for a letter.
    const bobY = y + 4.6 + Math.sin(walkPhase * 0.7) * 0.35;
    faces.box(x, bobY, z, 1.5, 1.0, 0.18, '#ffd166', heading + 0.4);
    faces.box(x, bobY + 0.32, z, 1.1, 0.6, 0.22, '#ffffff', heading + 0.4);
    faces.disc(x, y + 0.35, z, 2.1, 'rgba(255,209,102,0.45)', 16, 2);
  }
}

export function buildNpcFaces(time, deliveredIds, activeRecipientId) {
  const faces = new FaceList();
  for (const person of LETTER_RECIPIENTS) {
    const waiting = !deliveredIds.has(person.id);
    const heading = Math.sin(time * 0.4 + person.x) * 0.8 + 2.6;
    buildPerson(faces, person.x, person.z, heading, person.coat,
      time * 2.2 + person.z, waiting && person.id === activeRecipientId);
  }
  for (const stroller of STROLLERS) {
    const isle = islandById(stroller.island);
    const angle = time * 0.11 + stroller.phase;
    const radius = isle.radius * 0.42;
    const x = isle.x + Math.cos(angle) * radius;
    const z = isle.z + Math.sin(angle) * radius;
    buildPerson(faces, x, z, angle + Math.PI / 2, stroller.coat, time * 6 + stroller.phase * 3, false);
  }
  return faces.faces;
}
