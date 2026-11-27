import { terrainHeightAt, waterCoverageAt, waterWaveHeightAt } from '../data/terrain.js';

export class PhysicsWorld {
  constructor() {
    this.staticColliders = []; // { x, z, radius, tag, onBump }
    this.ramps = [];           // { x, z, halfW, halfL, height, dirZ }
    this.knockables = [];      // { mesh, vx, vy, vz, rx, rz, radius, knocked, baseOffset }
    this.waterBodies = [];
    this.worldBounds = { minX: -92, maxX: 92, minZ: -380, maxZ: 34 };
  }

  addStaticCircle(x, z, radius, tag = 'obstacle', onBump = null) {
    this.staticColliders.push({ x, z, radius, tag, onBump, lastBumpTime: -10 });
  }

  addJumpRamp(x, z, halfW, halfL, height) {
    this.ramps.push({ x, z, halfW, halfL, height, baseY: terrainHeightAt(x, z) });
  }

  addWaterBody(body) {
    this.waterBodies.push(body);
  }

  addKnockable(mesh, radius = 0.75) {
    this.knockables.push({
      mesh,
      radius,
      homeX: mesh.position.x,
      homeY: mesh.position.y,
      homeZ: mesh.position.z,
      homeRotation: { x: mesh.rotation.x, y: mesh.rotation.y, z: mesh.rotation.z },
      vx: 0, vy: 0, vz: 0,
      rx: 0, rz: 0,
      knocked: false,
      restTimer: 0,
      baseOffset: mesh.position.y - terrainHeightAt(mesh.position.x, mesh.position.z)
    });
  }

  /**
   * Resolves chariot position against all static boundaries (trees, boulders, lion crag, portals)
   * with smooth tangent sliding so nothing ever phases or clips through objects.
   */
  resolveChariot(state, chariotRadius = 2.15, elapsed = 0) {
    // Clamp to outer woodland perimeter
    state.x = Math.max(this.worldBounds.minX, Math.min(this.worldBounds.maxX, state.x));
    state.z = Math.max(this.worldBounds.minZ, Math.min(this.worldBounds.maxZ, state.z));

    for (const c of this.staticColliders) {
      const dx = state.x - c.x;
      const dz = state.z - c.z;
      const minDist = chariotRadius + c.radius;
      const distSq = dx * dx + dz * dz;

      if (distSq < minDist * minDist && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = minDist - dist;

        // Push cleanly outside boundary
        state.x += nx * overlap;
        state.z += nz * overlap;

        // Dampen inward velocity for natural tactile bounce/slide
        const vDotN = state.vx * nx + state.vz * nz;
        if (vDotN < 0) {
          state.vx -= nx * vDotN * 1.15;
          state.vz -= nz * vDotN * 1.15;
        }

        // Fire bump callback (e.g. Great Golden Lion Crag roar!)
        if (c.onBump && elapsed - c.lastBumpTime > 2.4) {
          c.lastBumpTime = elapsed;
          c.onBump();
        }
      }
    }
  }

  /**
   * Computes ground elevation (including jump ramps) and vertical launch impulse.
   */
  sampleWaterSurface(x, z, elapsed = 0) {
    for (const body of this.waterBodies) {
      const coverage = waterCoverageAt(x, z, body);
      if (coverage <= 0) continue;

      const surfaceY = body.level + waterWaveHeightAt(x, z, elapsed, body);
      return {
        surfaceY,
        coverage,
        depth: Math.max(0, surfaceY - terrainHeightAt(x, z))
      };
    }

    return null;
  }

  sampleGroundHeight(x, z, elapsed = 0) {
    let groundY = terrainHeightAt(x, z);
    for (const r of this.ramps) {
      const dx = Math.abs(x - r.x);
      const dz = z - r.z; // Approaches from +Z toward -Z
      if (dx < r.halfW && Math.abs(dz) < r.halfL) {
        const t = 1 - (dz + r.halfL) / (2 * r.halfL); // 0 at south entry, 1 at north crest
        const rampY = r.baseY + Math.max(0, Math.min(1, t)) * r.height;
        if (rampY > groundY) groundY = rampY;
      }
    }

    const water = this.sampleWaterSurface(x, z, elapsed);
    if (water && water.depth > 0) groundY = Math.max(groundY, water.surfaceY);
    return groundY;
  }

  /**
   * Updates knockable wooden barrels, crates & archery targets with 3D impulse physics.
   */
  updateKnockables(chariotState, dt, onHit, elapsed = 0) {
    const speed = Math.hypot(chariotState.vx, chariotState.vz);
    for (const k of this.knockables) {
      if (!k.knocked) {
        const dx = k.mesh.position.x - chariotState.x;
        const dz = k.mesh.position.z - chariotState.z;
        if (dx * dx + dz * dz < (k.radius + 2.1) ** 2 && speed > 1.2) {
          k.knocked = true;
          const dist = Math.max(0.1, Math.hypot(dx, dz));
          k.vx = (dx / dist) * (7 + speed * 0.45) + chariotState.vx * 0.4;
          k.vz = (dz / dist) * (7 + speed * 0.45) + chariotState.vz * 0.4;
          k.vy = 5.5 + Math.random() * 4;
          k.rx = (Math.random() - 0.5) * 10;
          k.rz = (Math.random() - 0.5) * 10;
          k.restTimer = 0;
          if (onHit) onHit();
        }
      } else {
        k.vy -= 22 * dt;
        k.mesh.position.x += k.vx * dt;
        k.mesh.position.y += k.vy * dt;
        k.mesh.position.z += k.vz * dt;
        k.mesh.rotation.x += k.rx * dt;
        k.mesh.rotation.z += k.rz * dt;

        const floorY = this.sampleGroundHeight(k.mesh.position.x, k.mesh.position.z, elapsed) + k.baseOffset;
        if (k.mesh.position.y < floorY) {
          k.mesh.position.y = floorY;
          k.vy = -k.vy * 0.32;
          k.vx *= 0.72;
          k.vz *= 0.72;
          k.rx *= 0.75;
          k.rz *= 0.75;
          if (Math.abs(k.vy) < 0.55) k.vy = 0;
        }

        if (
          k.mesh.position.y <= floorY + 0.001 &&
          k.vy === 0 &&
          Math.hypot(k.vx, k.vz) < 0.45
        ) {
          k.restTimer += dt;
          if (k.restTimer >= 1.5) {
            k.mesh.position.set(k.homeX, k.homeY, k.homeZ);
            k.mesh.rotation.set(k.homeRotation.x, k.homeRotation.y, k.homeRotation.z);
            k.vx = 0;
            k.vy = 0;
            k.vz = 0;
            k.rx = 0;
            k.rz = 0;
            k.restTimer = 0;
            k.knocked = false;
          }
        } else {
          k.restTimer = 0;
        }
      }
    }
  }
}
