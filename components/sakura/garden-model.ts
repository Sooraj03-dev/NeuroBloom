import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  IcosahedronGeometry,
  MathUtils,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type GardenCourse = { id: string; title: string; phase: number; progress: number; href: string };
export type GardenAtmosphere = 'morning' | 'sunset' | 'night';
export type GardenBreeze = 'calm' | 'breezy' | 'storm';
export type GardenProps = {
  overallProgress: number;
  learningStreak: number;
  courses: GardenCourse[];
  burstAt: number;
  atmosphere?: GardenAtmosphere;
  breeze?: GardenBreeze;
};

export const GARDEN_RADIUS = 2.42;
export const TREE_BASE = new Vector3(-0.14, 0.0, 0.04);
export const POND_CENTER = new Vector3(-1.14, 0.0, 0.86);
export const LANTERN_POS = new Vector3(1.48, 0.0, 0.58);
export const GLB_TREE_PATH = '/models/japanese_cherry_tree_medium-poly.glb';
export const GLB_BLOSSOM_PATH = '/models/cherry_blossom.glb';
export const GLB_GRASS_PATH = '/models/realistics_grass_06.glb';
export const GLB_TREE_SCALE = 0.205;
export const GLB_BASE_OFFSET: [number, number, number] = [-0.121 * GLB_TREE_SCALE, 0, -0.496 * GLB_TREE_SCALE];

export type AtmosphereTexturePalette = {
  barkTint: string;
  blossomTint: string;
  blossomEmissive: string;
  blossomEmissiveIntensity: number;
  flowerTint: string;
  flowerEmissive: string;
  flowerEmissiveIntensity: number;
  petalTint: string;
  petalEmissive: string;
  petalEmissiveIntensity: number;
  grassTint: string;
  groundTint: string;
  mossTint: string;
  stoneTint: string;
};

export const ATMOSPHERE_PALETTES: Record<GardenAtmosphere, AtmosphereTexturePalette> = {
  morning: {
    barkTint: '#f2e6de',
    blossomTint: '#fff9fb',
    blossomEmissive: '#ffb6cc',
    blossomEmissiveIntensity: 0.14,
    flowerTint: '#ffffff',
    flowerEmissive: '#ff9ebb',
    flowerEmissiveIntensity: 0.22,
    petalTint: '#fff7fa',
    petalEmissive: '#ffb4ca',
    petalEmissiveIntensity: 0.14,
    grassTint: '#b8de96',
    groundTint: '#faf2ea',
    mossTint: '#b8caa0',
    stoneTint: '#ece5df',
  },
  sunset: {
    barkTint: '#ffd9c2',
    blossomTint: '#ffe8e2',
    blossomEmissive: '#ff9ebb',
    blossomEmissiveIntensity: 0.18,
    flowerTint: '#ffeae4',
    flowerEmissive: '#ff94b6',
    flowerEmissiveIntensity: 0.28,
    petalTint: '#ffe8e0',
    petalEmissive: '#ff98b8',
    petalEmissiveIntensity: 0.18,
    grassTint: '#d6d498',
    groundTint: '#f8e1ce',
    mossTint: '#c8bc92',
    stoneTint: '#f0d7cc',
  },
  night: {
    barkTint: '#8c96b8',
    blossomTint: '#d6dcf5',
    blossomEmissive: '#ff9ebb',
    blossomEmissiveIntensity: 0.28,
    flowerTint: '#dfe4ff',
    flowerEmissive: '#ff9ebb',
    flowerEmissiveIntensity: 0.55,
    petalTint: '#cdd4f0',
    petalEmissive: '#f28eb0',
    petalEmissiveIntensity: 0.24,
    grassTint: '#688ea0',
    groundTint: '#9fa9c7',
    mossTint: '#6b7e91',
    stoneTint: '#8d97b2',
  },
};

/**
 * 17 well-spaced canopy anchor positions sampled directly from the GLB blossom meshes
 * (in scaled local space centered around the trunk base).
 */
export const GLB_CANOPY_ANCHORS: [number, number, number][] = [
  [0.058, 1.559, 0.439],
  [0.359, 0.812, -1.406],
  [-0.913, 1.472, -0.873],
  [0.418, 1.965, -0.877],
  [-1.021, 0.880, 0.712],
  [1.071, 1.072, -0.403],
  [0.696, 0.787, 0.852],
  [-0.840, 2.168, 0.449],
  [-0.156, 0.946, -0.381],
  [-0.317, 1.417, 1.361],
  [0.208, 2.319, 0.784],
  [1.044, 1.848, -0.075],
  [0.109, 2.316, -0.119],
  [-0.598, 2.209, -0.775],
  [-0.892, 1.443, 0.099],
  [-0.193, 1.655, -0.411],
  [-0.210, 1.309, -1.277],
];

export function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function hash3(x: number, y: number, z: number, seed: number) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) + Math.imul(seed, 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function noise3(x: number, y: number, z: number, seed = 42) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = x - xi;
  const yf = y - yi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const w = zf * zf * (3 - 2 * zf);

  const c000 = hash3(xi, yi, zi, seed);
  const c100 = hash3(xi + 1, yi, zi, seed);
  const c010 = hash3(xi, yi + 1, zi, seed);
  const c110 = hash3(xi + 1, yi + 1, zi, seed);
  const c001 = hash3(xi, yi, zi + 1, seed);
  const c101 = hash3(xi + 1, yi, zi + 1, seed);
  const c011 = hash3(xi, yi + 1, zi + 1, seed);
  const c111 = hash3(xi + 1, yi + 1, zi + 1, seed);

  const x00 = c000 * (1 - u) + c100 * u;
  const x10 = c010 * (1 - u) + c110 * u;
  const x01 = c001 * (1 - u) + c101 * u;
  const x11 = c011 * (1 - u) + c111 * u;
  const y0 = x00 * (1 - v) + x10 * v;
  const y1 = x01 * (1 - v) + x11 * v;
  return y0 * (1 - w) + y1 * w;
}

export function fbm3(x: number, y: number, z: number, octaves = 4, seed = 42) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x * freq, y * freq, z * freq, seed + i * 131);
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

/**
 * Shared sand courtyard ground heightfield.
 */
export function gardenGroundHeight(x: number, z: number) {
  const dxT = x - TREE_BASE.x;
  const dzT = z - TREE_BASE.z;
  const treeDist2 = dxT * dxT + dzT * dzT;
  const mound = 0.022 * Math.exp(-treeDist2 / 0.58);

  const dxP = x - POND_CENTER.x;
  const dzP = z - POND_CENTER.z;
  const cosA = Math.cos(-0.28);
  const sinA = Math.sin(-0.28);
  const px = (dxP * cosA - dzP * sinA) / 0.60;
  const pz = (dxP * sinA + dzP * cosA) / 0.44;
  const pDist = Math.sqrt(px * px + pz * pz);
  const pondRimWave = 1 + 0.07 * Math.sin(Math.atan2(pz, px) * 3.0 + 0.7);
  const pNorm = pDist / pondRimWave;
  const pondBowl = -0.095 * (1 - MathUtils.smoothstep(pNorm, 0.52, 1.08));

  return mound + pondBowl;
}

/**
 * Analytical height of the smooth velvet moss mound under the tree trunk.
 */
export function mossSurfaceHeight(x: number, z: number) {
  const dx = (x - TREE_BASE.x) / 0.44;
  const dz = (z - TREE_BASE.z) / 0.38;
  const d2 = dx * dx + dz * dz;
  const dome = 0.025 * Math.exp(-d2 * 1.45);
  return gardenGroundHeight(x, z) + dome;
}

export type LimbKind = 'trunk' | 'root' | 'primary' | 'secondary' | 'twig';

export type Limb = {
  curve: CatmullRomCurve3;
  radius: number;
  tip: number;
  kind: LimbKind;
  windBase: number;
  windTip: number;
  segments: number;
  sides: number;
  fluteStrength: number;
};

export type FlowerSite = {
  position: Vector3;
  normal: Vector3;
  tilt: number;
  turn: number;
  roll: number;
  size: number;
  rank: number;
  innerFactor: number;
  windWeight: number;
  phase: number;
  color: Color;
};

export type BudSite = {
  position: Vector3;
  tilt: number;
  turn: number;
  roll: number;
  size: number;
  rank: number;
  windWeight: number;
  phase: number;
};

export type LeafSite = {
  position: Vector3;
  tilt: number;
  turn: number;
  roll: number;
  size: number;
  rank: number;
  windWeight: number;
  phase: number;
  color: Color;
};

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/**
 * Generates an asymmetric mature bonsai sakura tree with continuous smooth CatmullRomCurve3
 * branches, flared nebari roots hugging the top of the moss mound, fine twigs,
 * and luminous blossom clusters.
 */
export function growTree() {
  const random = seededRandom(8417);
  const limbs: Limb[] = [];
  const blossomSites: FlowerSite[] = [];
  const budSites: BudSite[] = [];
  const leafSites: LeafSite[] = [];
  const anchors: Vector3[] = [];
  const canopyCore = v(0.05, 1.88, -0.06);

  // Clean, luminous sakura palette requested: ivory-white (#FFF5F8), soft pink (#FBCFE8), warm blush (#F4A6C1)
  const outerPalette = ['#FFF5F8', '#FFF8FA', '#FBCFE8', '#FCE3F0'];
  const midPalette = ['#FBCFE8', '#FFF5F8', '#F7BCD5', '#F4A6C1'];
  const innerPalette = ['#F4A6C1', '#F7BBD2', '#FBCFE8'];
  const leafPalette = ['#8cb068', '#9ec076', '#7fa15b'];

  function addLimb(
    points: Vector3[],
    radius: number,
    tip: number,
    kind: LimbKind,
    windBase: number,
    windTip: number,
    segments: number,
    sides: number,
    fluteStrength = 0
  ) {
    const curve = new CatmullRomCurve3(points, false, 'centripetal', 0.5);
    limbs.push({ curve, radius, tip, kind, windBase, windTip, segments, sides, fluteStrength });
    return curve;
  }

  function computeInnerFactor(pt: Vector3) {
    const dx = (pt.x - canopyCore.x) / 1.55;
    const dy = (pt.y - canopyCore.y) / 0.95;
    const dz = (pt.z - canopyCore.z) / 1.15;
    const radial = Math.sqrt(dx * dx + dy * dy * 0.72 + dz * dz);
    const heightLift = MathUtils.smoothstep(pt.y, 1.35, 2.55) * 0.25;
    return MathUtils.clamp(radial * 0.85 + heightLift, 0, 1);
  }

  function scatterTwig(
    curve: CatmullRomCurve3,
    windBase: number,
    windTip: number,
    clusterCount: number,
    isTertiary: boolean
  ) {
    const up = new Vector3(0, 1, 0);
    for (let i = 0; i < clusterCount; i++) {
      const u = (isTertiary ? 0.16 : 0.44) + (i / Math.max(1, clusterCount - 1)) * (isTertiary ? 0.82 : 0.52);
      const t = MathUtils.clamp(u + (random() - 0.5) * 0.12, 0.1, 0.99);
      const pt = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const perpA = new Vector3().crossVectors(tangent, up);
      if (perpA.lengthSq() < 0.001) perpA.set(1, 0, 0);
      perpA.normalize();
      const perpB = new Vector3().crossVectors(tangent, perpA).normalize();

      const angle = random() * Math.PI * 2;
      const radialDist = (isTertiary ? 0.015 : 0.025) + random() * (isTertiary ? 0.068 : 0.055);
      const radialDir = perpA
        .clone()
        .multiplyScalar(Math.cos(angle))
        .addScaledVector(perpB, Math.sin(angle))
        .addScaledVector(up, 0.32)
        .normalize();

      const pos = pt.clone().addScaledVector(radialDir, radialDist);
      const innerFactor = computeInnerFactor(pos);
      const windWeight = MathUtils.lerp(windBase, windTip, t);
      const rank = MathUtils.clamp(innerFactor * 0.35 + random() * 0.65, 0.01, 0.995);

      const palette = innerFactor < 0.36 ? innerPalette : innerFactor < 0.65 ? midPalette : outerPalette;
      const baseColor = new Color(palette[Math.floor(random() * palette.length)]);

      blossomSites.push({
        position: pos,
        normal: radialDir,
        tilt: Math.asin(MathUtils.clamp(-radialDir.y, -1, 1)) + (random() - 0.5) * 0.55,
        turn: Math.atan2(radialDir.x, radialDir.z) + (random() - 0.5) * 0.75,
        roll: random() * Math.PI * 2,
        size: (0.85 + random() * 0.42) * (0.9 + innerFactor * 0.2),
        rank,
        innerFactor,
        windWeight,
        phase: random() * Math.PI * 2,
        color: baseColor,
      });

      if (random() < (isTertiary ? 0.42 : 0.22)) {
        const budPos = pt.clone().addScaledVector(radialDir, radialDist * 0.48);
        budSites.push({
          position: budPos,
          tilt: (random() - 0.5) * 1.0,
          turn: random() * Math.PI * 2,
          roll: random() * Math.PI * 2,
          size: 0.72 + random() * 0.4,
          rank: MathUtils.clamp(rank * 0.85, 0, 0.95),
          windWeight,
          phase: random() * Math.PI * 2,
        });
      }

      if (isTertiary && t > 0.62 && innerFactor > 0.36 && random() < 0.24) {
        const leafPos = pt.clone().addScaledVector(radialDir, radialDist * 0.82);
        leafSites.push({
          position: leafPos,
          tilt: -0.35 + (random() - 0.5) * 0.8,
          turn: Math.atan2(radialDir.x, radialDir.z) + (random() - 0.5) * 1.0,
          roll: random() * Math.PI * 2,
          size: 0.74 + random() * 0.4,
          rank: MathUtils.clamp(0.18 + random() * 0.8, 0.15, 0.99),
          windWeight,
          phase: random() * Math.PI * 2,
          color: new Color(leafPalette[Math.floor(random() * leafPalette.length)]),
        });
      }
    }
  }

  // 1. Continuous curved Moyogi bonsai trunk anchored in the moss mound
  const trunkBaseY = mossSurfaceHeight(TREE_BASE.x, TREE_BASE.z) - 0.025;
  const trunk = addLimb(
    [
      v(TREE_BASE.x, trunkBaseY, TREE_BASE.z),
      v(TREE_BASE.x - 0.08, 0.34, TREE_BASE.z + 0.03),
      v(TREE_BASE.x - 0.12, 0.68, TREE_BASE.z + 0.01),
      v(0.02, 1.04, -0.02),
      v(0.20, 1.42, -0.07),
      v(0.29, 1.80, -0.09),
      v(0.19, 2.16, -0.06),
      v(0.29, 2.48, -0.11),
    ],
    0.185,
    0.022,
    'trunk',
    0.0,
    0.20,
    40,
    14,
    0.10
  );

  // 2. Smooth Flared Nebari Surface Roots cleanly ON TOP of the moss mound (no underside sticks!)
  const nebariSpecs = [
    { angle: 0.22, len: 0.46, curve: 0.18, r: 0.076 },
    { angle: 1.24, len: 0.42, curve: -0.16, r: 0.068 },
    { angle: 2.18, len: 0.48, curve: 0.20, r: 0.078 },
    { angle: 3.16, len: 0.44, curve: -0.16, r: 0.070 },
    { angle: 4.18, len: 0.46, curve: 0.17, r: 0.072 },
    { angle: 5.22, len: 0.43, curve: -0.18, r: 0.068 },
  ];

  nebariSpecs.forEach((spec, idx) => {
    const startOrigin = trunk.getPointAt(0.055 + (idx % 2) * 0.012);
    const pts: Vector3[] = [startOrigin.clone()];
    const steps = 4;
    for (let s = 1; s <= steps; s++) {
      const f = s / steps;
      const sweepAngle = spec.angle + Math.sin(f * Math.PI) * spec.curve;
      const dist = 0.09 + f * spec.len;
      const rx = TREE_BASE.x + Math.cos(sweepAngle) * dist;
      const rz = TREE_BASE.z + Math.sin(sweepAngle) * dist;
      const mossY = mossSurfaceHeight(rx, rz);
      // Taper radius at step f so root sits cleanly ON TOP of the moss mound surface
      const rAtF = 0.008 + (spec.r - 0.008) * Math.pow(1 - f, 1.4);
      const lift = f < 0.82 ? rAtF * 0.42 : rAtF * 0.12;
      pts.push(v(rx, mossY + lift, rz));
    }
    addLimb(pts, spec.r, 0.008, 'root', 0, 0, 14, 8, 0.04);
  });

  // 3. Smooth tangential child branch builder (eliminates sharp elbow joints)
  function growContinuousChild(
    parent: CatmullRomCurve3,
    tStart: number,
    targetEnd: Vector3,
    arch: number,
    droop: number,
    twist: number,
    radius: number,
    tip: number,
    kind: LimbKind,
    windBase: number,
    windTip: number,
    segments: number,
    sides: number,
    flute: number
  ) {
    const start = parent.getPointAt(tStart);
    const parentTan = parent.getTangentAt(tStart).normalize();
    const span = targetEnd.clone().sub(start);
    const dist = Math.max(0.05, span.length());
    const dir = span.clone().normalize();
    const lateral = new Vector3(-dir.z, 0, dir.x).normalize();

    // First control point steps smoothly along parent tangent blended with branch direction
    const p1Dir = parentTan.clone().multiplyScalar(0.68).addScaledVector(dir, 0.32).normalize();
    const p1 = start.clone().addScaledVector(p1Dir, dist * 0.24);

    const p2 = start
      .clone()
      .addScaledVector(span, 0.52)
      .addScaledVector(lateral, twist * 0.45);
    p2.y += arch;

    const p3 = start
      .clone()
      .addScaledVector(span, 0.78)
      .addScaledVector(lateral, -twist * 0.3);
    p3.y += arch * 0.25 - droop * 0.35;

    const p4 = targetEnd.clone();
    p4.y -= droop;

    return addLimb([start, p1, p2, p3, p4], radius, tip, kind, windBase, windTip, segments, sides, flute);
  }

  type CrownSpec = {
    trunkT: number;
    end: [number, number, number];
    radius: number;
    arch: number;
    droop: number;
    twist: number;
    anchorTs: number[];
  };

  const crownSpecs: CrownSpec[] = [
    { trunkT: 0.33, end: [-1.48, 1.40, 0.24], radius: 0.088, arch: 0.14, droop: 0.18, twist: 0.14, anchorTs: [0.62, 0.92] },
    { trunkT: 0.40, end: [1.32, 1.50, 0.56], radius: 0.080, arch: 0.15, droop: 0.17, twist: -0.14, anchorTs: [0.58, 0.90] },
    { trunkT: 0.49, end: [-1.00, 1.84, -0.82], radius: 0.072, arch: 0.13, droop: 0.14, twist: -0.12, anchorTs: [0.60, 0.92] },
    { trunkT: 0.57, end: [0.94, 1.92, -0.92], radius: 0.068, arch: 0.14, droop: 0.15, twist: 0.12, anchorTs: [0.56, 0.90] },
    { trunkT: 0.65, end: [-0.90, 2.16, 0.42], radius: 0.060, arch: 0.12, droop: 0.13, twist: 0.10, anchorTs: [0.60, 0.92] },
    { trunkT: 0.73, end: [1.30, 2.02, -0.12], radius: 0.058, arch: 0.12, droop: 0.15, twist: -0.11, anchorTs: [0.55, 0.90] },
    { trunkT: 0.82, end: [-0.18, 2.40, 0.65], radius: 0.048, arch: 0.10, droop: 0.11, twist: 0.08, anchorTs: [0.62, 0.92] },
    { trunkT: 0.90, end: [0.62, 2.62, -0.22], radius: 0.040, arch: 0.09, droop: 0.09, twist: -0.07, anchorTs: [0.60, 0.92] },
  ];

  function growSecondaryAndTwigs(
    parent: CatmullRomCurve3,
    parentRadius: number,
    parentWindBase: number,
    parentWindTip: number,
    depth: number,
    baseLen: number
  ) {
    const count = depth === 2 ? 3 : 3;
    for (let i = 0; i < count; i++) {
      const tStart =
        depth === 2
          ? 0.30 + (i / count) * 0.58 + (random() - 0.5) * 0.05
          : 0.24 + (i / count) * 0.66 + (random() - 0.5) * 0.05;
      const tClamped = MathUtils.clamp(tStart, 0.2, 0.94);
      const start = parent.getPointAt(tClamped);
      const heading = parent.getTangentAt(tClamped).normalize();
      const parentWind = MathUtils.lerp(parentWindBase, parentWindTip, tClamped);

      const sideSign = i % 2 === 0 ? 1 : -1;
      const baseYaw = Math.atan2(heading.z, heading.x);
      // Gentle divergence angle (0.35..0.72 rad) instead of abrupt perpendicular turns
      const yaw = baseYaw + sideSign * (0.34 + random() * 0.38) + (random() - 0.5) * 0.14;
      const reach = baseLen * (0.78 + random() * 0.32);
      const lift = depth === 2 ? 0.16 + random() * 0.18 : 0.10 + random() * 0.22;
      const end = start.clone().add(v(Math.cos(yaw) * reach, reach * lift, Math.sin(yaw) * reach));

      const rStart = parentRadius * (depth === 2 ? 0.55 : 0.48);
      const rTip = depth === 2 ? rStart * 0.34 : Math.max(0.0032, rStart * 0.24);
      const windTip = Math.min(1.0, parentWind + (depth === 2 ? 0.26 : 0.32));

      const subCurve = growContinuousChild(
        parent,
        tClamped,
        end,
        reach * (depth === 2 ? 0.07 : 0.05),
        reach * (depth === 2 ? 0.11 : 0.08),
        (random() - 0.5) * 0.05,
        rStart,
        rTip,
        depth === 2 ? 'secondary' : 'twig',
        parentWind,
        windTip,
        depth === 2 ? 12 : 8,
        depth === 2 ? 6 : 5,
        depth === 2 ? 0.02 : 0.0
      );

      if (depth === 2) {
        scatterTwig(subCurve, parentWind, windTip, 5, false);
        growSecondaryAndTwigs(subCurve, rStart * 0.78, parentWind, windTip, 1, reach * 0.58);
      } else {
        scatterTwig(subCurve, parentWind, windTip, 11, true);
      }
    }

    if (depth === 2) {
      const tipStart = parent.getPointAt(0.95);
      const tipDir = parent.getTangentAt(0.96).normalize();
      const reach = baseLen * 0.52;
      const tipEnd = tipStart.clone().addScaledVector(tipDir, reach);
      const tipCurve = growContinuousChild(
        parent,
        0.95,
        tipEnd,
        0.025,
        reach * 0.12,
        0,
        parentRadius * 0.34,
        0.0032,
        'twig',
        parentWindTip * 0.85,
        1.0,
        7,
        5,
        0
      );
      scatterTwig(tipCurve, parentWindTip * 0.85, 1.0, 9, true);
    }
  }

  crownSpecs.forEach((spec) => {
    const branchWindBase = MathUtils.lerp(0.05, 0.20, spec.trunkT);
    const branchWindTip = 0.52;
    const bough = growContinuousChild(
      trunk,
      spec.trunkT,
      v(...spec.end),
      spec.arch,
      spec.droop,
      spec.twist,
      spec.radius,
      spec.radius * 0.22,
      'primary',
      branchWindBase,
      branchWindTip,
      20,
      9,
      0.04
    );

    spec.anchorTs.forEach((t) => anchors.push(bough.getPointAt(t)));
    scatterTwig(bough, branchWindBase, branchWindTip, 4, false);
    growSecondaryAndTwigs(bough, spec.radius, branchWindBase, branchWindTip, 2, 0.50 + random() * 0.12);
  });

  // 17th milestone anchor at upper crown apex
  const crownEnd = trunk.getPointAt(0.95);
  const apexCurve = growContinuousChild(
    trunk,
    0.95,
    crownEnd.clone().add(v(-0.12, 0.26, 0.06)),
    0.04,
    0.02,
    0,
    0.022,
    0.004,
    'twig',
    0.20,
    0.68,
    7,
    5,
    0
  );
  scatterTwig(apexCurve, 0.20, 0.68, 9, true);
  anchors.push(apexCurve.getPointAt(0.74));

  blossomSites.sort((a, b) => a.rank - b.rank);
  budSites.sort((a, b) => a.rank - b.rank);
  leafSites.sort((a, b) => a.rank - b.rank);

  return { limbs, blossomSites, budSites, leafSites, anchors };
}
export type TreeModel = ReturnType<typeof growTree>;

/**
 * Parallel-transport tapered tube generator with smooth UVs, aWindWeight, and aMossFactor.
 */
export function barkGeometry(limbs: Limb[]) {
  const geometries: BufferGeometry[] = [];
  const tempUp = new Vector3(0, 1, 0);
  const altUp = new Vector3(1, 0, 0);

  for (const limb of limbs) {
    const { curve, radius, tip, kind, windBase, windTip, segments, sides, fluteStrength } = limb;
    const ringCount = segments + 1;
    const vertPerRing = sides + 1;
    const totalVerts = ringCount * vertPerRing;

    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const windWeights = new Float32Array(totalVerts);
    const mossFactors = new Float32Array(totalVerts);
    const indices: number[] = [];

    const length = Math.max(0.05, curve.getLength());
    const tangents: Vector3[] = [];
    const centers: Vector3[] = [];
    for (let r = 0; r <= segments; r++) {
      const t = r / segments;
      centers.push(curve.getPointAt(t));
      tangents.push(curve.getTangentAt(t).normalize());
    }

    const normal0 = new Vector3()
      .crossVectors(tangents[0], Math.abs(tangents[0].dot(tempUp)) > 0.92 ? altUp : tempUp)
      .normalize();
    let prevTangent = tangents[0].clone();
    let prevNormal = normal0.clone();
    const rotQ = new Quaternion();

    for (let r = 0; r <= segments; r++) {
      const t = r / segments;
      const center = centers[r];
      const tangent = tangents[r];
      if (r > 0) {
        rotQ.setFromUnitVectors(prevTangent, tangent);
        prevNormal.applyQuaternion(rotQ).normalize();
        prevTangent.copy(tangent);
      }
      const frameN = prevNormal.clone();
      const frameB = new Vector3().crossVectors(tangent, frameN).normalize();

      let width = tip + (radius - tip) * Math.pow(1 - t, kind === 'root' ? 1.4 : 1.15);
      if (kind === 'trunk') {
        width *= 1 + 0.72 * Math.exp(-t * 12.0);
      } else if (kind === 'primary' || kind === 'secondary') {
        width *= 1 + 0.14 * Math.exp(-t * 14.0);
      }

      const windW = MathUtils.lerp(windBase, windTip, t * t * (3 - 2 * t));

      for (let s = 0; s <= sides; s++) {
        const idx = r * vertPerRing + s;
        const u = s / sides;
        const theta = u * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        const twistAngle = theta + t * (kind === 'trunk' ? 2.8 : 1.5);
        const flute =
          fluteStrength > 0
            ? 1 +
              fluteStrength *
                (kind === 'trunk' ? Math.exp(-t * 4.2) + 0.2 : 0.5) *
                (0.65 * Math.sin(twistAngle * 5.0) + 0.35 * Math.cos(twistAngle * 3.0 + 1.2))
            : 1;

        const dir = frameN.clone().multiplyScalar(cosT).addScaledVector(frameB, sinT).normalize();
        let rad = width * flute;
        if (kind === 'root') {
          const horiz = Math.sqrt(dir.x * dir.x + dir.z * dir.z);
          rad *= 0.78 + 0.36 * horiz;
        }

        const vx = center.x + dir.x * rad;
        let vy = center.y + dir.y * rad;
        const vz = center.z + dir.z * rad;
        if (kind === 'root' && dir.y > 0) {
          vy = center.y + dir.y * rad * 0.72;
        }

        positions[idx * 3] = vx;
        positions[idx * 3 + 1] = vy;
        positions[idx * 3 + 2] = vz;

        normals[idx * 3] = dir.x;
        normals[idx * 3 + 1] = dir.y;
        normals[idx * 3 + 2] = dir.z;

        uvs[idx * 2] = u;
        uvs[idx * 2 + 1] = t * Math.max(0.5, length / Math.max(0.18, radius * Math.PI * 2));

        windWeights[idx] = windW;
        const heightFade = 1 - MathUtils.smoothstep(vy, 0.08, 0.34);
        const upwardBoost = MathUtils.clamp(dir.y * 0.65 + 0.35, 0, 1);
        mossFactors[idx] = kind === 'root' ? upwardBoost * 0.45 : kind === 'trunk' ? heightFade * 0.42 * upwardBoost : 0;
      }
    }

    for (let r = 0; r < segments; r++) {
      for (let s = 0; s < sides; s++) {
        const a = r * vertPerRing + s;
        const b = (r + 1) * vertPerRing + s;
        const c = (r + 1) * vertPerRing + (s + 1);
        const d = r * vertPerRing + (s + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const geom = new BufferGeometry();
    geom.setAttribute('position', new BufferAttribute(positions, 3));
    geom.setAttribute('normal', new BufferAttribute(normals, 3));
    geom.setAttribute('uv', new BufferAttribute(uvs, 2));
    geom.setAttribute('aWindWeight', new BufferAttribute(windWeights, 1));
    geom.setAttribute('aMossFactor', new BufferAttribute(mossFactors, 1));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    geometries.push(geom);
  }

  const merged = mergeGeometries(geometries, false);
  geometries.forEach((g) => g.dispose());
  return merged;
}

/**
 * Refined sculpted single sakura petal with subtle cup and apical notch.
 */
export function petalGeometry() {
  const rim = [
    [0, 0],
    [0.021, 0.019],
    [0.039, 0.047],
    [0.043, 0.074],
    [0.03, 0.093],
    [0.014, 0.098],
    [0, 0.086],
    [-0.015, 0.099],
    [-0.032, 0.091],
    [-0.042, 0.072],
    [-0.039, 0.047],
    [-0.021, 0.019],
  ];
  const vertices = rim.flatMap(([x, y]) => [x, y, 1.9 * y * y - 0.8 * x * x]);
  const front = rim.length;
  const back = front + 1;
  vertices.push(0, 0.055, 0.016, 0, 0.055, 0.002);
  const indices: number[] = [];
  rim.forEach((_, i) => {
    const next = (i + 1) % rim.length;
    indices.push(front, i, next, back, next, i);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Sculpted 5-petal notched cherry blossom with vertex-colored golden-pink throat center.
 */
export function blossomGeometry() {
  // Compact 8-point rim per petal for clean crisp silhouette and efficient instancing
  const rim = [
    [0, 0.002],
    [0.022, 0.022],
    [0.034, 0.054],
    [0.022, 0.079],
    [0, 0.068],
    [-0.022, 0.079],
    [-0.034, 0.054],
    [-0.022, 0.022],
  ];
  const vertices = rim.flatMap(([x, y]) => [x, y, 1.5 * y * y - 0.6 * x * x]);
  const centerIdx = rim.length;
  vertices.push(0, 0.042, 0.013);
  const indices: number[] = [];
  for (let i = 0; i < rim.length; i++) {
    const next = (i + 1) % rim.length;
    indices.push(centerIdx, i, next);
  }
  const petal = new BufferGeometry();
  petal.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  petal.setIndex(indices);

  // Vertex tint: warm delicate blush throat at base fading to bright white tip (multiplied by instanceColor)
  const pos = petal.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const throat = new Color('#f6c3d4');
  const tip = new Color('#ffffff');
  const c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = MathUtils.clamp(y / 0.078, 0, 1);
    c.copy(throat).lerp(tip, Math.pow(t, 0.65));
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  petal.setAttribute('color', new BufferAttribute(cols, 3));
  petal.computeVertexNormals();

  const ring = Array.from({ length: 5 }, (_, i) => {
    const g = petal.clone();
    g.rotateX(-0.24);
    g.rotateZ((i * Math.PI * 2) / 5);
    return g;
  });
  const flower = mergeGeometries(ring, false);
  petal.dispose();
  ring.forEach((g) => g.dispose());
  return flower;
}

/**
 * Overlapping sculpted 3D 3-blossom cluster for crisp, luminous sakura foliage with zero alpha-edge noise.
 */
export function blossomClusterGeometry() {
  const flower = blossomGeometry();
  const f1 = flower.clone();
  f1.scale(0.68, 0.68, 0.68);
  f1.translate(0, 0.014, 0.012);

  const f2 = flower.clone();
  f2.scale(0.58, 0.58, 0.58);
  f2.rotateX(0.58);
  f2.rotateY(0.76);
  f2.translate(-0.028, -0.012, -0.008);

  const f3 = flower.clone();
  f3.scale(0.56, 0.56, 0.56);
  f3.rotateX(-0.52);
  f3.rotateY(-0.82);
  f3.translate(0.026, -0.014, -0.006);

  const merged = mergeGeometries([f1, f2, f3], false);
  flower.dispose();
  f1.dispose();
  f2.dispose();
  f3.dispose();
  return merged;
}

/**
 * Plump sculpted cherry blossom bud sprig with vertex-colored sepal cup & rose-blush tip.
 */
export function budSprigGeometry() {
  const parts: BufferGeometry[] = [];
  const createBud = (scale: number, rx: number, rz: number, ox: number, oy: number) => {
    const geom = new IcosahedronGeometry(0.014 * scale, 1);
    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cBase = new Color('#b56e83');
    const cMid = new Color('#efa4bc');
    const cTip = new Color('#fff0f5');
    const col = new Color();
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      let z = pos.getZ(i);
      const ny = (y / (0.014 * scale) + 1) * 0.5;
      const taper = ny < 0.4 ? 0.72 + ny * 0.8 : 1.04 - (ny - 0.4) * 0.92;
      x *= taper;
      z *= taper;
      pos.setXYZ(i, x, y * 1.48 + 0.014 * scale, z);
      if (ny < 0.35) col.copy(cBase).lerp(cMid, ny / 0.35);
      else col.copy(cMid).lerp(cTip, (ny - 0.35) / 0.65);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    geom.setAttribute('color', new BufferAttribute(colors, 3));
    geom.rotateX(rx);
    geom.rotateZ(rz);
    geom.translate(ox, oy, 0);
    geom.computeVertexNormals();
    return geom;
  };

  parts.push(createBud(1.0, 0.15, 0.1, 0, 0));
  parts.push(createBud(0.76, -0.35, -0.45, -0.01, -0.002));
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

/**
 * Clean sculpted 3D folded young sakura leaf (no noisy alpha texture edges).
 */
export function leafCardGeometry() {
  const w = 0.021;
  const h = 0.062;
  const positions = new Float32Array([
    0, 0, 0,
    -w, h * 0.42, 0.008,
    0, h * 0.45, -0.004,
    w, h * 0.42, 0.008,
    0, h, 0.016,
  ]);
  const indices = [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3];
  const geom = new BufferGeometry();
  geom.setAttribute('position', new BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates an organically stratified, weathered garden rock seated into the sand/moss.
 */
export function sculptedRockGeometry(seed: number, rx: number, ry: number, rz: number, detail = 3) {
  const geom = new IcosahedronGeometry(1, detail);
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  const mossAttr = new Float32Array(pos.count);

  const rand = seededRandom(seed);
  const ox = rand() * 50;
  const oy = rand() * 50;
  const oz = rand() * 50;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const macro = fbm3(x * 1.45 + ox, y * 1.85 + oy, z * 1.45 + oz, 4, seed);
    const ridge = 1 - Math.abs(noise3(x * 2.6 + ox, y * 3.8 + oy, z * 2.6 + oz, seed + 17) - 0.5) * 2;
    const strata = Math.sin((y * 4.5 + macro * 2.4) * Math.PI) * 0.045;
    const disp = 0.72 + macro * 0.42 + ridge * 0.14 + strata;

    const vx = x * rx * disp;
    let vy = y * ry * disp;
    const vz = z * rz * disp;

    if (vy < -ry * 0.25) {
      vy = -ry * 0.25 + (vy + ry * 0.25) * 0.35;
    }

    pos.setXYZ(i, vx, vy, vz);
    uvs[i * 2] = Math.atan2(vz, vx) / (Math.PI * 2) + 0.5;
    uvs[i * 2 + 1] = y * 0.5 + 0.5;

    const lowRim = 1 - MathUtils.smoothstep(vy / Math.max(ry, 0.01), -0.1, 0.36);
    const topCup = MathUtils.smoothstep(y, 0.45, 0.95) * (1 - macro) * 0.7;
    mossAttr[i] = MathUtils.clamp(lowRim * 0.75 + topCup * 0.45, 0, 1);
  }

  geom.setAttribute('uv', new BufferAttribute(uvs, 2));
  geom.setAttribute('aMossFactor', new BufferAttribute(mossAttr, 1));
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates the circular zen garden sand courtyard geometry matching gardenGroundHeight.
 */
export function gardenSandDiscGeometry(radius = GARDEN_RADIUS, radialSegs = 56, angularSegs = 80) {
  const vertCount = (radialSegs + 1) * (angularSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let rIdx = 0; rIdx <= radialSegs; rIdx++) {
    const t = rIdx / radialSegs;
    const r = radius * t;
    for (let aIdx = 0; aIdx <= angularSegs; aIdx++) {
      const a = (aIdx / angularSegs) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = gardenGroundHeight(x, z);
      const idx = rIdx * (angularSegs + 1) + aIdx;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      uvs[idx * 2] = x / (radius * 2) + 0.5;
      uvs[idx * 2 + 1] = z / (radius * 2) + 0.5;
    }
  }

  for (let rIdx = 0; rIdx < radialSegs; rIdx++) {
    for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
      const a = rIdx * (angularSegs + 1) + aIdx;
      const b = (rIdx + 1) * (angularSegs + 1) + aIdx;
      const c = (rIdx + 1) * (angularSegs + 1) + (aIdx + 1);
      const d = rIdx * (angularSegs + 1) + (aIdx + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geom = new BufferGeometry();
  geom.setAttribute('position', new BufferAttribute(positions, 3));
  geom.setAttribute('uv', new BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}
