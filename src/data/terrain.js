export const WATER_BODY = Object.freeze({
  x: -32,
  z: -122,
  radius: 18,
  level: 0.58
});

const GROUND_OFFSET = -0.02;

function smoothstep(edge0, edge1, value) {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function terrainHeightAt(x, worldZ) {
  const localZ = worldZ + 170;
  const distFromRoad = Math.abs(x);
  const distFromPlaza = Math.hypot(x, worldZ + 170);
  let height = 0;

  if (distFromRoad > 13 && distFromPlaza > 22) {
    const hill =
      Math.sin(x * 0.045) * Math.cos(localZ * 0.04) * 2.1 +
      Math.sin(x * 0.11 + localZ * 0.08) * 0.65;
    const blend = Math.max(0, Math.min(1, Math.min(distFromRoad - 13, distFromPlaza - 22) / 12));
    height = hill * blend;
  }

  height += GROUND_OFFSET;

  const pondDistance = Math.hypot(x - WATER_BODY.x, worldZ - WATER_BODY.z);
  if (pondDistance <= WATER_BODY.radius) {
    const depth = pondDistance / WATER_BODY.radius;
    const basinFloor = WATER_BODY.level - 0.9 + 1.07 * depth * depth;
    return Math.min(height, basinFloor);
  }

  if (pondDistance < WATER_BODY.radius + 6) {
    const shore = WATER_BODY.level + 0.17;
    const bankBlend = smoothstep(WATER_BODY.radius, WATER_BODY.radius + 6, pondDistance);
    return shore + (height - shore) * bankBlend;
  }

  return height;
}

export function waterCoverageAt(x, z, body = WATER_BODY) {
  const distance = Math.hypot(x - body.x, z - body.z);
  return 1 - smoothstep(body.radius - 3.5, body.radius, distance);
}

export function waterWaveHeightAt(x, z, elapsed, body = WATER_BODY) {
  const coverage = waterCoverageAt(x, z, body);
  const wave =
    Math.sin(x * 0.31 + elapsed * 1.25) * 0.075 +
    Math.cos(z * 0.27 - elapsed * 0.95) * 0.055 +
    Math.sin((x - z) * 0.18 + elapsed * 0.72) * 0.03;

  return wave * coverage;
}
