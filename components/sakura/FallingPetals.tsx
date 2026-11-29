'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Color, InstancedMesh, MathUtils, Object3D } from 'three';
import { ATMOSPHERE_PALETTES, GLB_BLOSSOM_PATH, seededRandom, type GardenAtmosphere } from './garden-model';
import { extractCherryBlossomParts } from './glb-assets';

const MAX_PETALS = 76;

export default function FallingPetals({
  burstAt,
  still,
  breeze = 'calm',
  atmosphere = 'morning',
}: {
  burstAt: number;
  still: boolean;
  expanded?: boolean;
  breeze?: string;
  atmosphere?: GardenAtmosphere;
}) {
  const { scene: blossomScene } = useGLTF(GLB_BLOSSOM_PATH, false, false);
  const parts = useMemo(() => extractCherryBlossomParts(blossomScene), [blossomScene]);
  const material = useMemo(() => parts.createFixedMaterial(), [parts]);
  const mesh = useRef<InstancedMesh>(null);
  const pose = useMemo(() => new Object3D(), []);

  const palette = ATMOSPHERE_PALETTES[atmosphere] ?? ATMOSPHERE_PALETTES.morning;

  useLayoutEffect(() => {
    material.color.set(palette.petalTint);
    material.emissive.set(palette.petalEmissive);
    material.emissiveIntensity = palette.petalEmissiveIntensity;
    material.needsUpdate = true;
  }, [material, palette]);

  const particles = useMemo(() => {
    const random = seededRandom(7923);
    const tintVariations = ['#ffffff', '#fff0f5', '#ffdce8', '#f9cbe0'];
    return Array.from({ length: MAX_PETALS }, () => ({
      x: (random() - 0.5) * 2.85,
      y: 1.55 + random() * 1.15,
      z: (random() - 0.5) * 1.95,
      driftX: 0.25 + random() * 0.55,
      fallSpeed: 0.22 + random() * 0.16,
      spinX: (random() - 0.5) * 2.8,
      spinY: (random() - 0.5) * 2.4,
      spinZ: (random() - 0.5) * 2.2,
      phase: random() * Math.PI * 2,
      offset: random(),
      size: 0.046 + random() * 0.036,
      color: new Color(tintVariations[Math.floor(random() * tintVariations.length)]),
    }));
  }, []);

  useEffect(() => {
    if (!mesh.current) return;
    particles.forEach((p, i) => mesh.current!.setColorAt(i, p.color));
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [particles]);

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    mesh.current.visible = !still;
    if (still) return;

    const elapsed = clock.elapsedTime;
    const burstElapsed = burstAt > 0 ? (performance.now() - burstAt) / 1000 : 99;
    const burstActive = burstAt > 0 && burstElapsed >= 0 && burstElapsed < 6.5;

    const activeBase = breeze === 'storm' ? 68 : breeze === 'breezy' ? 34 : 18;
    const activeCount = burstActive ? MAX_PETALS : activeBase;
    const windSpeed = breeze === 'storm' ? 2.1 : breeze === 'breezy' ? 1.15 : 0.45;
    const cycleRate = breeze === 'storm' ? 0.22 : breeze === 'breezy' ? 0.14 : 0.085;

    for (let i = 0; i < activeCount; i++) {
      const p = particles[i];
      const u = (elapsed * cycleRate * (0.85 + p.fallSpeed) + p.offset) % 1;
      const travelY = u * (p.y + 0.02);
      const y = p.y - travelY;

      const swayX = Math.sin(u * 9.0 + p.phase) * 0.22 + u * p.driftX * windSpeed * 1.45;
      const swayZ = Math.cos(u * 7.5 + p.phase * 1.3) * 0.18 + u * 0.28 * windSpeed;

      pose.position.set(p.x + swayX, Math.max(-0.02, y), p.z + swayZ);
      pose.rotation.set(
        p.phase + elapsed * p.spinX,
        p.phase * 0.7 + elapsed * p.spinY,
        p.phase * 1.3 + elapsed * p.spinZ
      );

      const fadeIn = MathUtils.smoothstep(u, 0, 0.08);
      const fadeOut = 1 - MathUtils.smoothstep(u, 0.82, 1.0);
      pose.scale.setScalar(p.size * fadeIn * fadeOut);
      pose.updateMatrix();
      mesh.current.setMatrixAt(i, pose.matrix);
    }
    mesh.current.count = activeCount;
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[parts.petalGeom, material, MAX_PETALS]}
      frustumCulled={false}
      visible={false}
    />
  );
}
