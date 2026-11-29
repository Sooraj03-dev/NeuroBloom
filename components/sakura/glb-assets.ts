import {
  Box3,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { GLTFLoader, GLTFParser } from 'three-stdlib';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type AssignTextureWithColorSpace = (
  materialParams: Record<string, unknown>,
  mapName: string,
  mapDef: { index: number; texCoord?: number; extensions?: unknown },
  colorSpace?: string
) => Promise<void>;

/**
 * Registers KHR_materials_pbrSpecularGlossiness on GLTFLoader so models exported
 * with legacy Sketchfab spec-gloss textures (like realistics_grass_06.glb) load
 * their diffuse PNG texture cleanly as a MeshStandardMaterial map.
 */
export function extendSpecGlossLoader(loader: GLTFLoader) {
  loader.register((parser: GLTFParser) => ({
    name: 'KHR_materials_pbrSpecularGlossiness',
    extendMaterialParams(materialIndex: number, materialParams: Record<string, unknown>) {
      const materialDef = parser.json.materials?.[materialIndex];
      const sg = materialDef?.extensions?.KHR_materials_pbrSpecularGlossiness as
        | { diffuseFactor?: number[]; diffuseTexture?: { index: number } }
        | undefined;
      if (!sg) return Promise.resolve();
      const pending: Promise<unknown>[] = [];
      if (Array.isArray(sg.diffuseFactor)) {
        materialParams.color = new Color().fromArray(sg.diffuseFactor);
      }
      if (sg.diffuseTexture !== undefined) {
        const assignTex = parser.assignTexture.bind(parser) as unknown as AssignTextureWithColorSpace;
        pending.push(assignTex(materialParams, 'map', sg.diffuseTexture, SRGBColorSpace));
      }
      materialParams.metalness = 0.0;
      materialParams.roughness = 0.88;
      return Promise.all(pending);
    },
  }));
}

export type CherryBlossomParts = {
  flowerGeom: BufferGeometry;
  petalGeom: BufferGeometry;
  createFixedMaterial: () => MeshStandardMaterial;
  dispose: () => void;
};

const cherryBlossomCache = new WeakMap<Object3D, CherryBlossomParts>();

/**
 * Extracts (and caches per GLB scene) a merged 3D flower geometry, a single centered
 * petal geometry, and a fixed non-metallic double-sided material factory from cherry_blossom.glb.
 */
export function extractCherryBlossomParts(scene: Object3D): CherryBlossomParts {
  const cached = cherryBlossomCache.get(scene);
  if (cached) return cached;

  scene.updateMatrixWorld(true);
  const parts: BufferGeometry[] = [];
  const mats: MeshStandardMaterial[] = [];
  let firstPetal: BufferGeometry | undefined;

  scene.traverse((obj) => {
    if (!(obj instanceof Mesh)) return;
    const g = obj.geometry.clone();
    g.applyMatrix4(obj.matrixWorld);
    g.computeVertexNormals();
    parts.push(g);
    if (!firstPetal) firstPetal = g.clone();
    if (mats.length === 0) {
      const m = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (m) mats.push((m as MeshStandardMaterial).clone());
    }
  });

  const flowerGeom = (parts.length > 0 ? mergeGeometries(parts, false) : null) ?? new BufferGeometry();
  parts.forEach((p) => p.dispose());

  flowerGeom.computeBoundingBox();
  const fBox = flowerGeom.boundingBox ?? new Box3();
  const fCenter = fBox.getCenter(new Vector3());
  const fSize = fBox.getSize(new Vector3());
  const maxHoriz = Math.max(fSize.x, fSize.z, 0.001);
  flowerGeom.translate(-fCenter.x, -fBox.min.y, -fCenter.z);
  flowerGeom.scale(1 / maxHoriz, 1 / maxHoriz, 1 / maxHoriz);

  const petalGeom: BufferGeometry = firstPetal ?? new BufferGeometry();
  if (firstPetal) {
    petalGeom.computeBoundingBox();
    const box = petalGeom.boundingBox ?? new Box3();
    const center = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3());
    const span = Math.max(size.x, size.y, size.z, 0.001);
    petalGeom.translate(-center.x, -center.y, -center.z);
    petalGeom.scale(1 / span, 1 / span, 1 / span);
  }

  const sourceMat = mats[0] ?? null;

  const createFixedMaterial = () => {
    const mat = sourceMat ? sourceMat.clone() : new MeshStandardMaterial();
    mat.alphaTest = 0.45;
    mat.transparent = false;
    mat.depthWrite = true;
    mat.side = DoubleSide;
    mat.metalness = 0.0;
    mat.roughness = 0.65;
    mat.needsUpdate = true;
    return mat;
  };

  const result: CherryBlossomParts = {
    flowerGeom,
    petalGeom,
    createFixedMaterial,
    dispose: () => {
      flowerGeom.dispose();
      petalGeom.dispose();
      sourceMat?.dispose();
    },
  };
  cherryBlossomCache.set(scene, result);
  return result;
}

export type GrassParts = {
  grassGeom: BufferGeometry;
  grassMat: MeshStandardMaterial;
  dispose: () => void;
};

const grassCache = new WeakMap<Object3D, GrassParts>();

/**
 * Extracts (and caches per GLB scene) normalized, ground-aligned grass tuft geometry
 * and alpha-masked material from realistics_grass_06.glb.
 */
export function extractGrassParts(scene: Object3D): GrassParts {
  const cached = grassCache.get(scene);
  if (cached) return cached;

  scene.updateMatrixWorld(true);
  const parts: BufferGeometry[] = [];
  const mats: MeshStandardMaterial[] = [];

  scene.traverse((obj) => {
    if (!(obj instanceof Mesh)) return;
    const g = obj.geometry.clone();
    g.applyMatrix4(obj.matrixWorld);
    g.computeVertexNormals();
    parts.push(g);
    if (mats.length === 0) {
      const m = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (m) mats.push((m as MeshStandardMaterial).clone());
    }
  });

  const grassGeom = (parts.length > 0 ? mergeGeometries(parts, false) : null) ?? new BufferGeometry();
  parts.forEach((p) => p.dispose());

  grassGeom.computeBoundingBox();
  const box = grassGeom.boundingBox ?? new Box3();
  const center = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  const maxHoriz = Math.max(size.x, size.z, 0.001);
  // Anchor base slightly below ground so blade roots nestle into the moss & soil
  grassGeom.translate(-center.x, -box.min.y - size.y * 0.06, -center.z);
  grassGeom.scale(1 / maxHoriz, 1 / maxHoriz, 1 / maxHoriz);

  const grassMat = mats[0] ? mats[0] : new MeshStandardMaterial();
  // Keep alphaTest low enough (0.22) so fine mipmapped grass blades stay crisp and visible
  grassMat.alphaTest = 0.22;
  grassMat.transparent = false;
  grassMat.depthWrite = true;
  grassMat.side = DoubleSide;
  grassMat.metalness = 0.0;
  grassMat.roughness = 0.86;
  if (grassMat.map) {
    grassMat.map.anisotropy = 4;
    grassMat.map.needsUpdate = true;
  }
  grassMat.needsUpdate = true;

  const result: GrassParts = {
    grassGeom,
    grassMat,
    dispose: () => {
      grassGeom.dispose();
      grassMat.dispose();
    },
  };
  grassCache.set(scene, result);
  return result;
}
