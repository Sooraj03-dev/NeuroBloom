'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Html } from '@react-three/drei/web/Html';
import {
  Color,
  DoubleSide,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from 'three';
import {
  ATMOSPHERE_PALETTES,
  GLB_BASE_OFFSET,
  GLB_BLOSSOM_PATH,
  GLB_CANOPY_ANCHORS,
  GLB_TREE_PATH,
  GLB_TREE_SCALE,
  TREE_BASE,
  type GardenAtmosphere,
  type GardenCourse,
} from './garden-model';
import { extractCherryBlossomParts } from './glb-assets';

type BlossomLayer = {
  mesh: Mesh;
  center: Vector3;
};

function Milestones({
  anchors,
  courses,
  onOpen,
  expanded,
  still,
  atmosphere,
}: {
  anchors: Vector3[];
  courses: GardenCourse[];
  onOpen: (href: string) => void;
  expanded: boolean;
  still: boolean;
  atmosphere: GardenAtmosphere;
}) {
  const { scene: blossomScene } = useGLTF(GLB_BLOSSOM_PATH, false, false);
  const parts = useMemo(() => extractCherryBlossomParts(blossomScene), [blossomScene]);
  const flowerMat = useMemo(() => parts.createFixedMaterial(), [parts]);

  const palette = ATMOSPHERE_PALETTES[atmosphere] ?? ATMOSPHERE_PALETTES.morning;

  useLayoutEffect(() => {
    flowerMat.color.set(palette.flowerTint);
    flowerMat.emissive.set(palette.flowerEmissive);
    flowerMat.emissiveIntensity = palette.flowerEmissiveIntensity;
    flowerMat.needsUpdate = true;
  }, [flowerMat, palette]);

  const nodes = useRef<InstancedMesh>(null);
  const targets = useRef<InstancedMesh>(null);
  const rings = useRef<InstancedMesh>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [locked, setLocked] = useState<number | null>(null);
  const size = useThree((s) => s.size);
  const canvas = useThree((s) => s.gl.domElement);
  const count = Math.min(anchors.length, courses.length);

  useLayoutEffect(() => {
    if (!nodes.current || !targets.current || !rings.current) return;
    const pose = new Object3D();
    for (let i = 0; i < count; i++) {
      const anchor = anchors[i];
      pose.position.copy(anchor);
      pose.position.y += 0.025;
      pose.rotation.set(0.35 + (i % 3) * 0.14, (i * 1.1) % (Math.PI * 2), i % 2 ? 0.22 : -0.22);
      pose.scale.setScalar((i === hover ? 1.48 : 1.0) * 0.175);
      pose.updateMatrix();
      nodes.current.setMatrixAt(i, pose.matrix);

      const priorLocked = i > 0 && courses[i - 1].progress < 100;
      const col =
        courses[i].progress === 100
          ? '#ffd588'
          : priorLocked
            ? '#d98ca4'
            : courses[i].progress > 0
              ? '#ffc0d4'
              : '#f7b6cc';
      nodes.current.setColorAt(i, new Color(col));

      pose.rotation.set(Math.PI / 2 - 0.35, 0, 0);
      pose.scale.setScalar(i === hover ? 0.125 : 0.088);
      pose.updateMatrix();
      rings.current.setMatrixAt(i, pose.matrix);

      pose.rotation.set(0, 0, 0);
      pose.scale.setScalar(0.155);
      pose.updateMatrix();
      targets.current.setMatrixAt(i, pose.matrix);
    }
    for (const mesh of [nodes.current, targets.current, rings.current]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    if (nodes.current.instanceColor) nodes.current.instanceColor.needsUpdate = true;
  }, [anchors, courses, count, hover]);

  useFrame(({ clock }) => {
    if (!nodes.current || !rings.current) return;
    if (still && locked === null) return;
    const pose = new Object3D();
    for (let i = 0; i < count; i++) {
      nodes.current.getMatrixAt(i, pose.matrix);
      pose.matrix.decompose(pose.position, pose.quaternion, pose.scale);
      const pulse = hover === i ? 1.48 : 1.0 + Math.sin(clock.elapsedTime * 1.9 + i * 0.7) * 0.06;
      const shake = locked === i ? Math.sin(clock.elapsedTime * 24) * 0.018 : 0;
      pose.position.copy(anchors[i]);
      pose.position.y += 0.025;
      pose.position.x += shake;
      pose.scale.setScalar(pulse * 0.175);
      pose.updateMatrix();
      nodes.current.setMatrixAt(i, pose.matrix);

      rings.current.getMatrixAt(i, pose.matrix);
      pose.matrix.decompose(pose.position, pose.quaternion, pose.scale);
      pose.position.copy(anchors[i]);
      pose.position.y += 0.025;
      pose.position.x += shake;
      pose.scale.setScalar((hover === i ? 0.125 : 0.088) * (1 + Math.sin(clock.elapsedTime * 2 + i) * 0.08));
      pose.updateMatrix();
      rings.current.setMatrixAt(i, pose.matrix);
    }
    nodes.current.instanceMatrix.needsUpdate = true;
    rings.current.instanceMatrix.needsUpdate = true;
  });

  useEffect(() => {
    if (hover === null) return;
    canvas.style.cursor = 'pointer';
    return () => {
      canvas.style.cursor = '';
    };
  }, [canvas, hover]);

  function point(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation();
    setHover(e.instanceId ?? null);
  }

  const course = hover === null ? null : courses[hover];

  return (
    <>
      <instancedMesh ref={nodes} args={[parts.flowerGeom, flowerMat, count]} />
      <instancedMesh ref={rings} args={[undefined, undefined, count]} visible={expanded || hover !== null}>
        <torusGeometry args={[1, 0.045, 6, 28]} />
        <meshBasicMaterial color="#ffe4ec" transparent opacity={0.85} />
      </instancedMesh>
      <instancedMesh
        ref={targets}
        args={[undefined, undefined, count]}
        onPointerMove={point}
        onPointerOver={point}
        onPointerOut={() => setHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta >= 5 || e.instanceId === undefined) return;
          const i = e.instanceId;
          if (i > 0 && courses[i - 1].progress < 100) {
            setLocked(i);
            window.setTimeout(() => setLocked(null), 650);
            return;
          }
          onOpen(courses[i].href);
        }}
      >
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </instancedMesh>
      {hover !== null && course && (
        <Html
          position={anchors[hover]}
          zIndexRange={[3, 1]}
          style={{ pointerEvents: 'none' }}
          calculatePosition={(obj, camera) => {
            const p = obj.getWorldPosition(new Vector3()).project(camera);
            const w = Math.min(205, size.width - 12);
            const x = MathUtils.clamp(((p.x + 1) * size.width) / 2 - w / 2, 6, size.width - w - 6);
            const y = MathUtils.clamp(((1 - p.y) * size.height) / 2 - 87, expanded ? 66 : 4, Math.max(6, size.height - 96));
            return [x, y];
          }}
        >
          <div className="tree-tooltip" style={{ width: Math.min(205, size.width - 12) }}>
            <small>Phase {course.phase}</small>
            <strong>{course.title}</strong>
            <span>
              {hover > 0 && courses[hover - 1].progress < 100
                ? 'Complete previous phase to bloom'
                : course.progress === 100
                  ? 'Completed blossom'
                  : course.progress > 0
                    ? 'Blossom in progress'
                    : course.progress + '% complete'}
            </span>
          </div>
        </Html>
      )}
    </>
  );
}

export default function ProceduralSakuraTree({
  progress,
  courses,
  onOpen,
  still,
  expanded,
  breeze = 'calm',
  atmosphere = 'morning',
  onModelReady,
}: {
  progress: number;
  courses: GardenCourse[];
  onOpen: (href: string) => void;
  still: boolean;
  expanded: boolean;
  breeze?: string;
  atmosphere?: GardenAtmosphere;
  onModelReady?: () => void;
}) {
  const { scene: gltfScene } = useGLTF(GLB_TREE_PATH, false, false);
  const invalidate = useThree((s) => s.invalidate);

  const { treeScene, blossomLayers, blossomMats, barkMats } = useMemo(() => {
    const cloned = gltfScene.clone(true);
    const layers: BlossomLayer[] = [];
    const bMats: MeshStandardMaterial[] = [];
    const kMats: MeshStandardMaterial[] = [];

    cloned.traverse((obj) => {
      if (!(obj instanceof Mesh)) return;
      const origMats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const clonedMats = origMats.map((m) => (m ? m.clone() : m));
      obj.material = Array.isArray(obj.material) ? clonedMats : clonedMats[0];

      const isBlossom = clonedMats.some((m) => m?.name?.toLowerCase().includes('blossoms'));
      if (isBlossom) {
        obj.castShadow = true;
        obj.receiveShadow = false;
        clonedMats.forEach((mat) => {
          if (!mat) return;
          const std = mat as MeshStandardMaterial;
          std.alphaTest = 0.5;
          std.transparent = false;
          std.depthWrite = true;
          std.side = DoubleSide;
          std.roughness = 0.72;
          std.metalness = 0.0;
          std.emissive = new Color('#ff9ebb');
          std.emissiveIntensity = 0.15;
          std.needsUpdate = true;
          bMats.push(std);
        });

        obj.geometry.computeBoundingBox();
        const center = new Vector3();
        if (obj.geometry.boundingBox) {
          obj.geometry.boundingBox.getCenter(center);
        }
        layers.push({ mesh: obj, center });
      } else {
        obj.castShadow = true;
        obj.receiveShadow = true;
        clonedMats.forEach((mat) => {
          if (!mat) return;
          const std = mat as MeshStandardMaterial;
          std.roughness = 0.88;
          std.metalness = 0.0;
          kMats.push(std);
        });
      }
    });

    layers.sort((a, b) => a.mesh.name.localeCompare(b.mesh.name));
    return { treeScene: cloned, blossomLayers: layers, blossomMats: bMats, barkMats: kMats };
  }, [gltfScene]);

  // Match bark & blossom textures smoothly with active atmosphere
  const palette = ATMOSPHERE_PALETTES[atmosphere] ?? ATMOSPHERE_PALETTES.morning;
  useLayoutEffect(() => {
    barkMats.forEach((m) => {
      m.color.set(palette.barkTint);
      m.needsUpdate = true;
    });
    blossomMats.forEach((m) => {
      m.color.set(palette.blossomTint);
      m.emissive.set(palette.blossomEmissive);
      m.emissiveIntensity = palette.blossomEmissiveIntensity;
      m.needsUpdate = true;
    });
    invalidate();
  }, [barkMats, blossomMats, palette, invalidate]);

  const anchors = useMemo(
    () => GLB_CANOPY_ANCHORS.map(([x, y, z]) => new Vector3(TREE_BASE.x + x, y, TREE_BASE.z + z)),
    []
  );

  const lastBloom = useRef(-1);
  const target = MathUtils.clamp(progress / 100, 0, 1);

  const applyGrowth = (bloom: number, time: number) => {
    const breezeAmp = still ? 0 : breeze === 'storm' ? 0.022 : breeze === 'breezy' ? 0.011 : 0.004;
    const breezeSpeed = breeze === 'storm' ? 2.4 : breeze === 'breezy' ? 1.4 : 0.8;

    blossomLayers.forEach(({ mesh, center }, idx) => {
      const start = idx * 0.14;
      const end = start + 0.30;
      const f = MathUtils.smoothstep(bloom, start, end);
      mesh.visible = f > 0.005;
      if (!mesh.visible) return;

      const s = Math.max(0.01, f);
      mesh.scale.setScalar(s);
      mesh.position.copy(center).multiplyScalar(1 - s);

      if (breezeAmp > 0) {
        mesh.rotation.z = Math.sin(time * breezeSpeed + idx * 1.1) * breezeAmp;
        mesh.rotation.x = Math.cos(time * breezeSpeed * 0.8 + idx * 0.7) * breezeAmp * 0.6;
      } else {
        mesh.rotation.set(0, 0, 0);
      }
    });
  };

  useLayoutEffect(() => {
    onModelReady?.();
  }, [onModelReady]);

  useLayoutEffect(() => {
    if (lastBloom.current < 0 || still) {
      lastBloom.current = target;
      applyGrowth(target, 0);
    }
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, still, breeze, blossomLayers, invalidate]);

  useFrame(({ clock }, delta) => {
    const needsDamp = lastBloom.current !== target;
    let bloom = lastBloom.current < 0 ? target : lastBloom.current;
    if (needsDamp) {
      const value = still ? target : MathUtils.damp(bloom, target, 7, Math.min(delta, 0.1));
      bloom = Math.abs(value - target) < 0.0005 ? target : value;
      lastBloom.current = bloom;
      invalidate();
    }
    applyGrowth(bloom, clock.elapsedTime);
  });

  return (
    <group>
      <group position={[TREE_BASE.x, 0, TREE_BASE.z]}>
        <primitive object={treeScene} position={GLB_BASE_OFFSET} scale={GLB_TREE_SCALE} />
      </group>
      <Milestones
        anchors={anchors}
        courses={courses}
        onOpen={onOpen}
        expanded={expanded}
        still={still}
        atmosphere={atmosphere}
      />
    </group>
  );
}
