// Third-person follow camera with a hand-written perspective projection.
// It frames the courier low in the shot so the route, bridges and landmarks
// ahead stay visible — the horizon is the game's compass.

export class FollowCamera {
  constructor() {
    this.yaw = 2.25;       // radians, direction the camera looks toward
    this.pitch = 0.34;     // downward tilt
    this.distance = 30;
    this.x = 0; this.y = 26; this.z = 0;
    this.lookX = 0; this.lookY = 8; this.lookZ = 0;
  }

  snapBehind(target, yaw, pitch = 0.34, distance = 30) {
    this.yaw = yaw;
    this.pitch = pitch;
    this.distance = distance;
    this.placeAt(target);
  }

  placeAt(target) {
    const back = Math.cos(this.pitch) * this.distance;
    this.x = target.x - Math.sin(this.yaw) * back;
    this.z = target.z - Math.cos(this.yaw) * back;
    this.y = target.y + Math.sin(this.pitch) * this.distance + 3;
    this.lookX = target.x + Math.sin(this.yaw) * 14;
    this.lookZ = target.z + Math.cos(this.yaw) * 14;
    this.lookY = target.y + 2.2;
  }

  easeToward(target, dt, autoYaw = null) {
    if (autoYaw !== null) {
      let diff = autoYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 1.6);
    }
    const before = { x: this.x, y: this.y, z: this.z };
    this.placeAt(target);
    const blend = Math.min(1, dt * 5.5);
    this.x = before.x + (this.x - before.x) * blend;
    this.y = before.y + (this.y - before.y) * blend;
    this.z = before.z + (this.z - before.z) * blend;
  }

  dragLook(dxPixels, dyPixels) {
    this.yaw -= dxPixels * 0.0052;
    this.pitch = Math.max(0.08, Math.min(0.95, this.pitch + dyPixels * 0.0038));
  }

  zoomBy(wheelDelta) {
    this.distance = Math.max(16, Math.min(52, this.distance + wheelDelta * 0.03));
  }

  // Returns a projector: world point -> {x, y, depth} in canvas pixels, or
  // null when the point sits behind the camera.
  projector(width, height) {
    const fx = this.lookX - this.x, fy = this.lookY - this.y, fz = this.lookZ - this.z;
    const flen = Math.hypot(fx, fy, fz) || 1;
    const f = [fx / flen, fy / flen, fz / flen];
    // Right = forward x world-up, normalised; true up completes the basis.
    let r = [f[2] * 0 - f[1] * 0 + f[2], 0, -f[0]];
    r = [ -f[2], 0, f[0] ];
    const rlen = Math.hypot(r[0], r[1], r[2]) || 1;
    r = [r[0] / rlen, 0, r[2] / rlen];
    const u = [
      r[1] * f[2] - r[2] * f[1],
      r[2] * f[0] - r[0] * f[2],
      r[0] * f[1] - r[1] * f[0],
    ];
    const focal = height * 1.05;
    const cam = this;
    return function projectPoint(px, py, pz) {
      const dx = px - cam.x, dy = py - cam.y, dz = pz - cam.z;
      const depth = dx * f[0] + dy * f[1] + dz * f[2];
      if (depth < 1.2) return null;
      const side = dx * r[0] + dy * r[1] + dz * r[2];
      const up = dx * u[0] + dy * u[1] + dz * u[2];
      return {
        x: width / 2 + (side / depth) * focal,
        y: height * 0.54 - (up / depth) * focal,
        depth,
        scale: focal / depth,
      };
    };
  }
}

export function paintFaces(ctx, faces, project, fogColor, fogStart = 150, fogEnd = 330) {
  const projected = [];
  for (const face of faces) {
    let depthSum = 0;
    const pts = [];
    let behind = false;
    for (const [px, py, pz] of face.pts) {
      const p = project(px, py, pz);
      if (!p) { behind = true; break; }
      pts.push(p);
      depthSum += p.depth;
    }
    if (behind) continue;
    projected.push({ face, pts, depth: depthSum / face.pts.length });
  }
  projected.sort((a, b) => b.depth - a.depth);
  for (const { face, pts, depth } of projected) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (face.glow === 2) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = face.color;
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      continue;
    }
    ctx.fillStyle = face.color;
    ctx.fill();
    if (face.glow === 1) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    // Dusk fog melts distant islands into the sky gradient.
    if (depth > fogStart) {
      const fogAlpha = Math.min(0.62, (depth - fogStart) / (fogEnd - fogStart) * 0.62);
      ctx.fillStyle = fogColor.replace('ALPHA', fogAlpha.toFixed(3));
      ctx.fill();
    }
  }
  return projected.length;
}
