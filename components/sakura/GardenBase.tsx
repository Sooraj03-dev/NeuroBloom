'use client';

import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Object3D,
  PointLight,
  Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  ATMOSPHERE_PALETTES,
  fbm3,
  GARDEN_RADIUS,
  gardenGroundHeight,
  gardenSandDiscGeometry,
  GLB_BLOSSOM_PATH,
  GLB_GRASS_PATH,
  LANTERN_POS,
  mossSurfaceHeight,
  POND_CENTER,
  sculptedRockGeometry,
  seededRandom,
  TREE_BASE,
  type GardenAtmosphere,
} from './garden-model';
import { extractCherryBlossomParts, extractGrassParts, extendSpecGlossLoader } from './glb-assets';
import { getMossTextures, getSandTextures, getStoneTextures } from './procedural-textures';
import {
  createGroundMaterial,
  createWaterMaterial,
  patchMossMaterial,
  patchStoneMaterial,
  type SakuraShaderUniforms,
} from './sakura-shaders';

function buildMossMoundsGeometry() {
  const geoms: BufferGeometry[] = [];

  const radSegs = 22;
  const angSegs = 40;
  const rx = 0.44;
  const rz = 0.38;
  const vCount = (radSegs + 1) * (angSegs + 1);
  const pos = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);
  const idx: number[] = [];

  for (let r = 0; r <= radSegs; r++) {
    const f = r / radSegs;
    for (let a = 0; a <= angSegs; a++) {
      const theta = (a / angSegs) * Math.PI * 2;
      const organicRim = 1 + 0.08 * Math.sin(theta * 3 + 0.5) + 0.05 * Math.cos(theta * 5 - 0.8);
      const x = TREE_BASE.x + Math.cos(theta) * rx * f * organicRim;
      const z = TREE_BASE.z + Math.sin(theta) * rz * f * organicRim;
      const y = f > 0.92 ? gardenGroundHeight(x, z) - 0.004 : mossSurfaceHeight(x, z);
      const i = r * (angSegs + 1) + a;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      uvs[i * 2] = x * 1.4;
      uvs[i * 2 + 1] = z * 1.4;
    }
  }
  for (let r = 0; r < radSegs; r++) {
    for (let a = 0; a < angSegs; a++) {
      const a0 = r * (angSegs + 1) + a;
      const b0 = (r + 1) * (angSegs + 1) + a;
      const c0 = (r + 1) * (angSegs + 1) + (a + 1);
      const d0 = r * (angSegs + 1) + (a + 1);
      idx.push(a0, d0, b0, b0, d0, c0);
    }
  }
  const mainMound = new BufferGeometry();
  mainMound.setAttribute('position', new BufferAttribute(pos, 3));
  mainMound.setAttribute('uv', new BufferAttribute(uvs, 2));
  mainMound.setIndex(idx);
  mainMound.computeVertexNormals();
  geoms.push(mainMound.toNonIndexed());
  mainMound.dispose();

  const pillows = [
    { cx: -1.04, cz: 0.14, rx: 0.24, rz: 0.20, h: 0.028, seed: 61 },
    { cx: -0.74, cz: 0.60, rx: 0.19, rz: 0.15, h: 0.022, seed: 83 },
  ];
  for (const p of pillows) {
    const g = new IcosahedronGeometry(1, 3);
    const pAttr = g.attributes.position;
    const pUvs = new Float32Array(pAttr.count * 2);
    for (let i = 0; i < pAttr.count; i++) {
      const lx = pAttr.getX(i);
      const ly = pAttr.getY(i);
      const lz = pAttr.getZ(i);
      const warp = 0.82 + fbm3(lx * 2.2 + p.seed, ly * 2.2, lz * 2.2, 3, p.seed) * 0.34;
      const wx = p.cx + lx * p.rx * warp;
      const wz = p.cz + lz * p.rz * warp;
      const groundY = gardenGroundHeight(wx, wz);
      const dome = ly >= 0 ? Math.pow(ly, 0.72) * p.h * (0.75 + 0.4 * warp) : ly * 0.02;
      pAttr.setXYZ(i, wx, groundY + dome - 0.002, wz);
      pUvs[i * 2] = wx * 1.4;
      pUvs[i * 2 + 1] = wz * 1.4;
    }
    g.setAttribute('uv', new BufferAttribute(pUvs, 2));
    g.computeVertexNormals();
    geoms.push(g);
  }

  const merged = mergeGeometries(geoms, false);
  geoms.forEach((g) => g.dispose());
  return merged;
}

/**
 * Instanced realistic grass tufts from realistics_grass_06.glb nestled around the mossy mound,
 * rocks, pond shoreline, and lantern base, tinted dynamically to match the active atmosphere.
 */
function RealisticGrass({ atmosphere }: { atmosphere: GardenAtmosphere }) {
  const { scene: grassScene } = useGLTF(GLB_GRASS_PATH, false, false, extendSpecGlossLoader);
  const parts = useMemo(() => extractGrassParts(grassScene), [grassScene]);
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);

  const tufts = useMemo(() => {
    const rand = seededRandom(3491);
    const placements: [number, number, number][] = [
      // Delicate miniature grass tufts tucked around stones, pond rim, and lantern (leaving sand & trunk clean)
      [-1.44, 0.02, 0.32],
      [-1.14, -0.14, 0.28],
      [-0.86, 0.02, 0.26],
      [-1.34, 0.40, 0.28],
      [-1.66, 0.88, 0.32],
      [-0.72, 0.64, 0.26],
      [-0.76, 1.22, 0.26],
      [1.18, -0.44, 0.30],
      [1.56, -0.42, 0.26],
      [1.28, 0.70, 0.26],
      [1.70, 0.46, 0.28],
      [-0.48, -0.34, 0.24],
    ];
    return placements.map(([x, z, scale]) => {
      const y = Math.max(gardenGroundHeight(x, z), mossSurfaceHeight(x, z) - 0.01) - 0.008;
      const shade = 0.94 + rand() * 0.16;
      return {
        x,
        y,
        z,
        yaw: rand() * Math.PI * 2,
        scale: scale * (0.9 + rand() * 0.22),
        col: new Color(shade, shade * (1.02 + rand() * 0.06), shade * 0.92),
      };
    });
  }, []);

  const palette = ATMOSPHERE_PALETTES[atmosphere] ?? ATMOSPHERE_PALETTES.morning;

  useLayoutEffect(() => {
    parts.grassMat.color.set(palette.grassTint);
    parts.grassMat.emissive.set(atmosphere === 'night' ? '#1f2e24' : '#3a5426');
    parts.grassMat.emissiveIntensity = atmosphere === 'night' ? 0.08 : 0.16;
    parts.grassMat.needsUpdate = true;
    invalidate();
  }, [parts, palette, atmosphere, invalidate]);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    const pose = new Object3D();
    tufts.forEach((t, i) => {
      pose.position.set(t.x, t.y, t.z);
      pose.rotation.set(0, t.yaw, 0);
      pose.scale.set(t.scale, t.scale * 0.95, t.scale);
      pose.updateMatrix();
      mesh.current!.setMatrixAt(i, pose.matrix);
      mesh.current!.setColorAt(i, t.col);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
    invalidate();
  }, [tufts, invalidate]);

  return (
    <instancedMesh
      ref={mesh}
      args={[parts.grassGeom, parts.grassMat, tufts.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
}

/**
 * Textured whole blossoms and individual petals from cherry_blossom.glb resting softly
 * on the moss mound, sand, and floating on the reflective pond water.
 */
function SettledBlossoms({ atmosphere }: { atmosphere: GardenAtmosphere }) {
  const { scene: blossomScene } = useGLTF(GLB_BLOSSOM_PATH, false, false);
  const parts = useMemo(() => extractCherryBlossomParts(blossomScene), [blossomScene]);
  const flowerMat = useMemo(() => parts.createFixedMaterial(), [parts]);
  const petalMat = useMemo(() => parts.createFixedMaterial(), [parts]);
  const flowersRef = useRef<InstancedMesh>(null);
  const petalsRef = useRef<InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);

  const palette = ATMOSPHERE_PALETTES[atmosphere] ?? ATMOSPHERE_PALETTES.morning;

  useLayoutEffect(() => {
    flowerMat.color.set(palette.flowerTint);
    flowerMat.emissive.set(palette.flowerEmissive);
    flowerMat.emissiveIntensity = palette.flowerEmissiveIntensity * 0.55;
    flowerMat.needsUpdate = true;

    petalMat.color.set(palette.petalTint);
    petalMat.emissive.set(palette.petalEmissive);
    petalMat.emissiveIntensity = palette.petalEmissiveIntensity;
    petalMat.needsUpdate = true;
  }, [flowerMat, petalMat, palette]);

  const { flowers, petals } = useMemo(() => {
    const rand = seededRandom(5519);
    const fSpots: [number, number, number][] = [
      // Floating serenely on pond surface & resting on moss mound
      [POND_CENTER.x + 0.14, POND_CENTER.z - 0.08, 0.085],
      [POND_CENTER.x - 0.18, POND_CENTER.z + 0.10, 0.075],
      [TREE_BASE.x - 0.42, TREE_BASE.z + 0.28, 0.082],
      [TREE_BASE.x + 0.34, TREE_BASE.z + 0.22, 0.078],
      [-0.86, 0.20, 0.080],
      [0.92, 0.72, 0.072],
    ];
    const flowerItems = fSpots.map(([x, z, s]) => {
      const groundY = Math.max(gardenGroundHeight(x, z), mossSurfaceHeight(x, z) - 0.005);
      const y = groundY < -0.016 ? -0.014 : groundY + 0.004;
      return { x, y, z, yaw: rand() * Math.PI * 2, s };
    });

    const petalItems = Array.from({ length: 22 }, () => {
      const a = rand() * Math.PI * 2;
      const r = 0.45 + rand() * 1.72;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 0.82;
      const groundY = Math.max(gardenGroundHeight(x, z), mossSurfaceHeight(x, z) - 0.005);
      const y = groundY < -0.016 ? -0.014 : groundY + 0.006;
      return { x, y, z, yaw: rand() * Math.PI * 2, s: 0.048 + rand() * 0.032 };
    });

    return { flowers: flowerItems, petals: petalItems };
  }, []);

  useLayoutEffect(() => {
    const pose = new Object3D();
    if (flowersRef.current) {
      flowers.forEach((f, i) => {
        pose.position.set(f.x, f.y, f.z);
        pose.rotation.set(0.06, f.yaw, 0);
        pose.scale.setScalar(f.s);
        pose.updateMatrix();
        flowersRef.current!.setMatrixAt(i, pose.matrix);
      });
      flowersRef.current.instanceMatrix.needsUpdate = true;
    }
    if (petalsRef.current) {
      petals.forEach((p, i) => {
        pose.position.set(p.x, p.y, p.z);
        pose.rotation.set(0.1, p.yaw, 0.05);
        pose.scale.setScalar(p.s);
        pose.updateMatrix();
        petalsRef.current!.setMatrixAt(i, pose.matrix);
      });
      petalsRef.current.instanceMatrix.needsUpdate = true;
    }
    invalidate();
  }, [flowers, petals, invalidate]);

  return (
    <>
      <instancedMesh ref={flowersRef} args={[parts.flowerGeom, flowerMat, flowers.length]} />
      <instancedMesh ref={petalsRef} args={[parts.petalGeom, petalMat, petals.length]} />
    </>
  );
}

function StoneLantern({
  lit,
  night,
  still,
  stoneMat,
}: {
  lit: boolean;
  night: boolean;
  still: boolean;
  stoneMat: ReturnType<typeof patchStoneMaterial>;
}) {
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    if (!light.current) return;
    if (!(lit || night)) {
      light.current.intensity = 0;
      return;
    }
    const flicker = still
      ? 1.0
      : 0.86 + Math.sin(clock.elapsedTime * 5.8) * 0.09 + Math.sin(clock.elapsedTime * 11.4) * 0.05;
    light.current.intensity = (night ? 3.2 : 1.55) * flicker;
  });

  const roof = useMemo(
    () =>
      [
        [0.055, 0],
        [0.24, 0.015],
        [0.31, 0.048],
        [0.26, 0.078],
        [0.18, 0.10],
        [0.10, 0.155],
        [0.072, 0.19],
        [0.038, 0.21],
      ].map(([r, y]) => new Vector2(r, y)),
    []
  );

  const groundY = gardenGroundHeight(LANTERN_POS.x, LANTERN_POS.z) - 0.012;
  const active = lit || night;

  return (
    <group position={[LANTERN_POS.x, groundY, LANTERN_POS.z]} rotation-y={0.36}>
      <mesh position-y={0.055} material={stoneMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.195, 0.245, 0.11, 8]} />
      </mesh>
      <mesh position-y={0.24} material={stoneMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.092, 0.118, 0.29, 8]} />
      </mesh>
      <mesh position-y={0.415} material={stoneMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.205, 0.135, 0.088, 8]} />
      </mesh>
      <mesh position-y={0.568}>
        <boxGeometry args={[0.188, 0.225, 0.188]} />
        <meshStandardMaterial
          color={active ? '#ffd69a' : '#d5cbc2'}
          emissive="#ffb347"
          emissiveIntensity={active ? (night ? 2.4 : 1.25) : 0}
          roughness={0.85}
          toneMapped={!active}
        />
      </mesh>
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <mesh key={x + ',' + z} position={[x * 0.112, 0.568, z * 0.112]} material={stoneMat} castShadow>
            <boxGeometry args={[0.048, 0.242, 0.048]} />
          </mesh>
        ))
      )}
      <mesh position-y={0.682} material={stoneMat} castShadow receiveShadow>
        <latheGeometry args={[roof, 8]} />
      </mesh>
      <mesh position-y={0.922} material={stoneMat} castShadow>
        <sphereGeometry args={[0.062, 12, 10]} />
      </mesh>
      <pointLight ref={light} position={[0, 0.57, 0.02]} color="#ffb347" intensity={0} distance={3.6} decay={2} />
    </group>
  );
}

function PondKoi({ showSecond, still }: { showSecond: boolean; still: boolean }) {
  const koi1 = useRef<Group>(null);
  const koi2 = useRef<Group>(null);

  useFrame(({ clock }) => {
    const t = still ? 0.5 : clock.elapsedTime;
    if (koi1.current) {
      const a = t * 0.34;
      koi1.current.position.set(Math.cos(a) * 0.21, -0.048, Math.sin(a) * 0.13);
      koi1.current.rotation.y = -a + Math.PI / 2;
      koi1.current.rotation.z = still ? 0 : Math.sin(t * 4.2) * 0.05;
    }
    if (koi2.current && showSecond) {
      const a = t * 0.26 + 2.4;
      koi2.current.position.set(Math.cos(a) * 0.14, -0.052, Math.sin(a) * 0.10);
      koi2.current.rotation.y = -a + Math.PI / 2;
      koi2.current.rotation.z = still ? 0 : Math.sin(t * 3.8 + 1.1) * 0.05;
    }
  });

  return (
    <group position={[POND_CENTER.x, 0, POND_CENTER.z]} rotation-y={0.28}>
      <group ref={koi1}>
        <mesh rotation-z={Math.PI / 2} scale={[0.7, 1, 0.55]}>
          <capsuleGeometry args={[0.022, 0.075, 4, 8]} />
          <meshStandardMaterial color="#e5754b" roughness={0.45} />
        </mesh>
        <mesh position={[-0.062, 0, 0]} rotation-y={Math.PI / 2} scale={[0.6, 0.85, 1]}>
          <coneGeometry args={[0.02, 0.042, 4]} />
          <meshStandardMaterial color="#f5d0b8" roughness={0.5} />
        </mesh>
      </group>
      {showSecond && (
        <group ref={koi2}>
          <mesh rotation-z={Math.PI / 2} scale={[0.65, 0.95, 0.52]}>
            <capsuleGeometry args={[0.018, 0.064, 4, 8]} />
            <meshStandardMaterial color="#f4c792" roughness={0.48} />
          </mesh>
          <mesh position={[-0.052, 0, 0]} rotation-y={Math.PI / 2} scale={[0.55, 0.8, 1]}>
            <coneGeometry args={[0.017, 0.036, 4]} />
            <meshStandardMaterial color="#fff1e6" roughness={0.5} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export default function GardenBase({
  lit,
  night = false,
  pond = false,
  still = false,
  atmosphere = 'morning',
  uniforms,
}: {
  lit: boolean;
  night?: boolean;
  pond?: boolean;
  still?: boolean;
  atmosphere?: GardenAtmosphere;
  uniforms: SakuraShaderUniforms;
}) {
  const sandGeom = useMemo(() => gardenSandDiscGeometry(GARDEN_RADIUS, 56, 80), []);
  const mossGeom = useMemo(buildMossMoundsGeometry, []);

  const sandTextures = useMemo(getSandTextures, []);
  const mossTextures = useMemo(getMossTextures, []);
  const stoneTextures = useMemo(getStoneTextures, []);

  const groundMat = useMemo(
    () => createGroundMaterial(sandTextures, mossTextures, uniforms),
    [sandTextures, mossTextures, uniforms]
  );
  const mossMat = useMemo(() => patchMossMaterial(mossTextures, uniforms), [mossTextures, uniforms]);
  const stoneMat = useMemo(() => patchStoneMaterial(stoneTextures, uniforms), [stoneTextures, uniforms]);
  const waterMat = useMemo(() => createWaterMaterial(uniforms), [uniforms]);

  const rocks = useMemo(() => {
    const specs = [
      { seed: 101, x: -1.24, z: 0.14, rx: 0.25, ry: 0.20, rz: 0.19, ryRot: 0.4 },
      { seed: 202, x: -1.01, z: 0.29, rx: 0.16, ry: 0.125, rz: 0.135, ryRot: 1.5 },
      { seed: 303, x: -0.83, z: 0.36, rx: 0.135, ry: 0.068, rz: 0.11, ryRot: 2.3 },
      { seed: 404, x: 1.34, z: -0.36, rx: 0.20, ry: 0.125, rz: 0.165, ryRot: 0.9 },
      { seed: 505, x: 1.60, z: -0.26, rx: 0.13, ry: 0.072, rz: 0.115, ryRot: 2.6 },
      { seed: 606, x: 0.35, z: 1.08, rx: 0.16, ry: 0.042, rz: 0.13, ryRot: 0.3 },
      { seed: 707, x: 0.72, z: 0.99, rx: 0.15, ry: 0.04, rz: 0.12, ryRot: 1.1 },
      { seed: 808, x: 1.06, z: 0.88, rx: 0.145, ry: 0.038, rz: 0.12, ryRot: 2.1 },
      { seed: 909, x: -1.62, z: 0.66, rx: 0.17, ry: 0.092, rz: 0.13, ryRot: 0.7 },
      { seed: 1010, x: -1.46, z: 1.22, rx: 0.15, ry: 0.075, rz: 0.12, ryRot: 1.9 },
      { seed: 1111, x: -0.71, z: 1.16, rx: 0.14, ry: 0.07, rz: 0.11, ryRot: 2.8 },
    ];
    return specs.map((s) => ({
      ...s,
      y: gardenGroundHeight(s.x, s.z) + s.ry * 0.24,
      geom: sculptedRockGeometry(s.seed, s.rx, s.ry, s.rz, 3),
    }));
  }, []);

  const rimColor = night ? '#2c3045' : atmosphere === 'sunset' ? '#5e4641' : '#56433e';

  return (
    <>
      {/* Grounded circular zen garden tray with atmosphere-matched dark stone/timber rim */}
      <group>
        <mesh position-y={-0.068} castShadow receiveShadow>
          <cylinderGeometry args={[GARDEN_RADIUS + 0.08, GARDEN_RADIUS + 0.02, 0.13, 88]} />
          <meshStandardMaterial color={rimColor} roughness={0.86} metalness={0.04} />
        </mesh>
        <mesh position-y={-0.002} rotation-x={Math.PI / 2} castShadow receiveShadow>
          <torusGeometry args={[GARDEN_RADIUS + 0.035, 0.052, 12, 88]} />
          <meshStandardMaterial color={rimColor} roughness={0.84} metalness={0.03} />
        </mesh>
        <mesh geometry={sandGeom} material={groundMat} receiveShadow />
      </group>

      {/* Soft undulating velvet moss cushions */}
      <mesh geometry={mossGeom} material={mossMat} castShadow receiveShadow />

      {/* Realistic GLB grass tufts & settled cherry blossoms matching the atmosphere */}
      <Suspense fallback={null}>
        <RealisticGrass atmosphere={atmosphere} />
        <SettledBlossoms atmosphere={atmosphere} />
      </Suspense>

      {/* Sculpted weathered suiseki stones */}
      {rocks.map((r) => (
        <mesh
          key={r.seed}
          geometry={r.geom}
          material={stoneMat}
          position={[r.x, r.y, r.z]}
          rotation={[0.02, r.ryRot, 0.015]}
          castShadow
          receiveShadow
        />
      ))}

      {/* Stone-rimmed pond with reflective water shader */}
      <mesh
        position={[POND_CENTER.x, -0.018, POND_CENTER.z]}
        rotation={[-Math.PI / 2, 0, 0.28]}
        material={waterMat}
      >
        <planeGeometry args={[1.34, 1.00, 1, 1]} />
      </mesh>
      <PondKoi showSecond={pond} still={still} />
      <StoneLantern lit={lit} night={night} still={still} stoneMat={stoneMat} />

      {/* Transparent floor plane catching soft directional shadow on page gradient */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.135} receiveShadow>
        <circleGeometry args={[6.5, 64]} />
        <shadowMaterial transparent opacity={night ? 0.24 : 0.14} />
      </mesh>
    </>
  );
}
