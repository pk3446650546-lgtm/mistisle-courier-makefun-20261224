// The courier: walk, run, jump, and ride the little red scooter between
// islands. Movement has weight — acceleration, lean into turns, dust puffs.
import { FaceList } from './geometry.js';
import { groundHeightAt, isOnLandOrBridge } from './world.js';

export class Courier {
  constructor() {
    this.x = -96; this.z = 52; this.y = groundHeightAt(this.x, this.z);
    this.heading = 0.9;
    this.speed = 0;
    this.verticalVelocity = 0;
    this.riding = false;
    this.scooterX = -93.5; this.scooterZ = 49.5; this.scooterHeading = 0.9;
    this.walkCycle = 0;
    this.dustPuffs = [];
    this.lean = 0;
  }

  distanceToScooter() { return Math.hypot(this.x - this.scooterX, this.z - this.scooterZ); }

  toggleScooter() {
    if (this.riding) {
      this.riding = false;
      this.x += Math.cos(this.heading) * 1.8;
      this.z -= Math.sin(this.heading) * 1.8;
      this.speed = 0;
      return 'You hop off the scooter.';
    }
    if (this.distanceToScooter() < 4.5) {
      this.riding = true;
      this.x = this.scooterX; this.z = this.scooterZ;
      this.heading = this.scooterHeading;
      return 'You swing onto the scooter. Full throttle!';
    }
    return 'The scooter is too far away — walk closer, then press E.';
  }

  update(dt, input, cameraYaw) {
    const forwardInput = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
    const sideInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const maxSpeed = this.riding ? (input.run ? 30 : 22) : (input.run ? 11.5 : 7);
    const accel = this.riding ? 17 : 26;
    if (forwardInput !== 0 || sideInput !== 0) {
      // Desired direction is camera-relative, so W always runs into the scene.
      const moveYaw = cameraYaw + Math.atan2(sideInput, forwardInput);
      let turn = moveYaw - this.heading;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      const turnRate = this.riding ? 2.5 : 9;
      this.heading += Math.max(-turnRate * dt, Math.min(turnRate * dt, turn));
      this.lean += ((this.riding ? -turn * 0.35 : 0) - this.lean) * Math.min(1, dt * 6);
      this.speed = Math.min(maxSpeed, this.speed + accel * dt);
    } else {
      this.speed = Math.max(0, this.speed - (this.riding ? 13 : 30) * dt);
      this.lean *= Math.max(0, 1 - dt * 6);
    }
    const nextX = this.x + Math.sin(this.heading) * this.speed * dt;
    const nextZ = this.z + Math.cos(this.heading) * this.speed * dt;
    if (isOnLandOrBridge(nextX, nextZ)) {
      this.x = nextX; this.z = nextZ;
    } else if (isOnLandOrBridge(nextX, this.z)) {
      this.x = nextX; this.speed *= 0.7;
    } else if (isOnLandOrBridge(this.x, nextZ)) {
      this.z = nextZ; this.speed *= 0.7;
    } else {
      this.speed *= 0.45; // splashing at the shoreline slows you down
    }
    const groundY = groundHeightAt(this.x, this.z);
    if (input.jump && this.y <= groundY + 0.05) this.verticalVelocity = this.riding ? 6.5 : 8.5;
    this.verticalVelocity -= 24 * dt;
    this.y += this.verticalVelocity * dt;
    if (this.y < groundY) { this.y = groundY; this.verticalVelocity = 0; }
    if (this.riding) {
      this.scooterX = this.x; this.scooterZ = this.z; this.scooterHeading = this.heading;
      if (this.speed > 9 && Math.random() < dt * 14) {
        this.dustPuffs.push({
          x: this.x - Math.sin(this.heading) * 1.6,
          y: this.y + 0.5,
          z: this.z - Math.cos(this.heading) * 1.6,
          age: 0,
        });
      }
    }
    this.walkCycle += dt * (2 + this.speed * 0.85);
    for (const puff of this.dustPuffs) { puff.age += dt; puff.y += dt * 1.6; }
    this.dustPuffs = this.dustPuffs.filter((p) => p.age < 0.9);
  }

  buildFaces(time) {
    const faces = new FaceList();
    this.buildScooter(faces, this.scooterX, this.scooterZ, this.scooterHeading);
    const baseY = this.riding ? this.y + 1.55 : this.y;
    const swing = this.riding ? 0 : Math.sin(this.walkCycle) * Math.min(1, this.speed / 6) * 0.55;
    const bob = this.riding ? Math.sin(time * 22) * 0.05 * Math.min(1, this.speed / 12)
      : Math.abs(Math.sin(this.walkCycle)) * 0.16 * Math.min(1, this.speed / 6);
    const yaw = this.heading;
    const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
    const sideX = Math.cos(yaw), sideZ = -Math.sin(yaw);
    const at = (side, up, fwd) => [
      this.x + sideX * side + fwdX * fwd,
      baseY + up + bob,
      this.z + sideZ * side + fwdZ * fwd,
    ];
    // Legs (bent over the scooter when riding), teal courier jacket, scarf.
    const legColor = '#33415e';
    if (this.riding) {
      faces.box(...at(-0.42, 0.15, 0.35), 0.42, 1.05, 0.5, legColor, yaw);
      faces.box(...at(0.42, 0.15, 0.35), 0.42, 1.05, 0.5, legColor, yaw);
    } else {
      faces.box(...at(-0.34, 0, swing), 0.42, 1.25, 0.46, legColor, yaw);
      faces.box(...at(0.34, 0, -swing), 0.42, 1.25, 0.46, legColor, yaw);
      faces.box(...at(-0.34, 0, swing + 0.22), 0.5, 0.28, 0.85, '#e2483d', yaw);
      faces.box(...at(0.34, 0, -swing + 0.22), 0.5, 0.28, 0.85, '#e2483d', yaw);
    }
    const torsoY = this.riding ? 1.05 : 1.25;
    faces.box(...at(0, torsoY, 0), 1.15, 1.35, 0.72, '#15917b', yaw);
    faces.box(...at(0, torsoY + 0.85, -0.1), 1.25, 0.34, 0.8, '#ffd166', yaw);
    // Mail satchel with white envelopes poking out — the job, on his back.
    faces.box(...at(0, torsoY + 0.25, -0.62), 1.0, 1.05, 0.42, '#b5651d', yaw);
    faces.box(...at(-0.22, torsoY + 1.05, -0.66), 0.55, 0.5, 0.1, '#ffffff', yaw + 0.2);
    faces.box(...at(0.25, torsoY + 1.1, -0.66), 0.55, 0.55, 0.1, '#fff3d6', yaw - 0.15);
    // Arms reaching for the handlebar, or swinging while running.
    const armSwing = this.riding ? 0 : -swing;
    faces.box(...at(-0.78, torsoY + 0.35, this.riding ? 0.75 : armSwing), 0.36, 1.05, 0.4, '#0f7561', yaw);
    faces.box(...at(0.78, torsoY + 0.35, this.riding ? 0.75 : -armSwing), 0.36, 1.05, 0.4, '#0f7561', yaw);
    // Head, cap and a scarf that streams behind at speed.
    faces.box(...at(0, torsoY + 1.42, 0.05), 0.82, 0.85, 0.8, '#f2c49b', yaw);
    faces.box(...at(0, torsoY + 2.18, 0.02), 0.95, 0.34, 0.95, '#e2483d', yaw);
    faces.box(...at(0, torsoY + 2.05, 0.62), 0.85, 0.14, 0.55, '#c93a30', yaw);
    const scarfLength = 0.9 + Math.min(1.8, this.speed * 0.07);
    faces.box(...at(0, torsoY + 1.28, -0.55 - scarfLength / 2), 0.62, 0.3, scarfLength, '#ffd166', yaw);
    for (const puff of this.dustPuffs) {
      faces.disc(puff.x, puff.y, puff.z, 0.5 + puff.age * 1.5,
        `rgba(240,220,190,${0.4 - puff.age * 0.42})`, 9, 2);
    }
    return faces.faces;
  }

  buildScooter(faces, x, z, heading) {
    const y = groundHeightAt(x, z);
    const fwdX = Math.sin(heading), fwdZ = Math.cos(heading);
    const sideX = Math.cos(heading), sideZ = -Math.sin(heading);
    const at = (side, up, fwd) => [x + sideX * side + fwdX * fwd, y + up, z + sideZ * side + fwdZ * fwd];
    // Wheels as fat discs, red body, cream leg shield, glowing headlamp.
    for (const fwd of [1.45, -1.35]) {
      faces.cylinder(...at(0, 0.18, fwd), 0.62, 0.34, '#26303f', 12);
      faces.disc(...at(0, 0.95, fwd), 0.3, '#ffd166', 10);
    }
    faces.box(...at(0, 0.7, -0.55), 1.3, 0.95, 2.5, '#e2483d', heading);
    faces.box(...at(0, 0.8, 1.0), 1.05, 1.65, 0.6, '#fff3d6', heading);
    faces.box(...at(0, 0.45, 0.1), 1.15, 0.4, 1.7, '#c93a30', heading);
    faces.box(...at(0, 1.62, -0.75), 0.9, 0.34, 1.5, '#5a3a26', heading);
    faces.box(...at(0, 2.15, 1.18), 1.7, 0.22, 0.3, '#33415e', heading);
    faces.box(...at(-0.92, 2.3, 1.05), 0.34, 0.5, 0.14, '#cfe8ff', heading);
    faces.box(...at(0.92, 2.3, 1.05), 0.34, 0.5, 0.14, '#cfe8ff', heading);
    faces.disc(...at(0, 1.95, 1.42), 0.42, '#fff2b0', 12, 1);
    // Delivery crate on the back, stuffed with letters.
    faces.box(...at(0, 1.85, -1.75), 1.25, 1.0, 0.95, '#15917b', heading);
    faces.box(...at(0, 2.85, -1.75), 0.9, 0.45, 0.12, '#ffffff', heading + 0.25);
  }
}
