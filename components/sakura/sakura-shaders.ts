import {
  Color,
  DoubleSide,
  FrontSide,
  MeshDepthMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import type { PBRTextureSet } from './procedural-textures';

export type SakuraShaderUniforms = {
  uTime: { value: number };
  uWindStrength: { value: number };
  uSunDir: { value: Vector3 };
  uSunColor: { value: Color };
  uSkyTop: { value: Color };
  uSkyHorizon: { value: Color };
  uGroundTint: { value: Color };
  uMossTint: { value: Color };
  uStoneTint: { value: Color };
  uNight: { value: number };
  uTranslucency: { value: number };
};

export function createSakuraUniforms(): SakuraShaderUniforms {
  return {
    uTime: { value: 0 },
    uWindStrength: { value: 0.55 },
    uSunDir: { value: new Vector3(-4.2, 5.4, 4.6).normalize() },
    uSunColor: { value: new Color('#fff1df') },
    uSkyTop: { value: new Color('#f6edf2') },
    uSkyHorizon: { value: new Color('#fbe5ec') },
    uGroundTint: { value: new Color('#faf2ea') },
    uMossTint: { value: new Color('#d8e6c2') },
    uStoneTint: { value: new Color('#ece5df') },
    uNight: { value: 0 },
    uTranslucency: { value: 0.65 },
  };
}

const SHARED_NOISE_GLSL = /* glsl */ `
float sakuraHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float sakuraNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = sakuraHash21(i);
  float b = sakuraHash21(i + vec2(1.0, 0.0));
  float c = sakuraHash21(i + vec2(0.0, 1.0));
  float d = sakuraHash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float sakuraFbm2(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * sakuraNoise2(p);
    p = p * 2.03 + vec2(13.1, 7.7);
    a *= 0.5;
  }
  return v;
}
`;

const WIND_GLSL = /* glsl */ `
vec3 sakuraWindOffset(vec3 worldPos, float windWeight, float time, float windStrength) {
  if (windWeight <= 0.0001 || windStrength <= 0.0001) return vec3(0.0);
  float gust = 0.72 + 0.28 * sin(time * 0.48 + worldPos.x * 0.65 - worldPos.z * 0.45);
  float primary = sin(time * 1.45 + worldPos.x * 0.95 + worldPos.z * 0.70);
  float secondary = cos(time * 2.35 + worldPos.y * 1.35 + worldPos.z * 1.05);
  float amp = windWeight * windStrength * gust;
  return vec3(
    (primary * 0.044 + secondary * 0.014) * amp,
    (-abs(primary) * 0.008 + secondary * 0.007) * amp,
    (primary * 0.026 + secondary * 0.011) * amp
  );
}
`;

const PROJECT_WORLDPOS_REPLACEMENT = /* glsl */ `
vec4 mvPosition = viewMatrix * sakuraDisplacedWorld;
gl_Position = projectionMatrix * mvPosition;
`;

const WORLDPOS_REPLACEMENT = /* glsl */ `
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 worldPosition = sakuraDisplacedWorld;
#endif
`;

/**
 * Warm natural cherry-wood bark (#5C4033 tone, roughness ~0.85) with subtle base moss
 * and vertex-shader wind sway on outer twigs.
 */
export function patchBarkMaterial(textures: PBRTextureSet, uniforms: SakuraShaderUniforms) {
  const mat = new MeshStandardMaterial({
    map: textures.map,
    normalMap: textures.normalMap,
    normalScale: new Vector2(0.55, 0.55),
    roughnessMap: textures.roughnessMap,
    roughness: 0.85,
    metalness: 0.0,
    color: new Color('#ffffff'),
  });
  mat.customProgramCacheKey = () => 'sakura-bark-v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWindStrength = uniforms.uWindStrength;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        attribute float aWindWeight;
        attribute float aMossFactor;
        uniform float uTime;
        uniform float uWindStrength;
        varying float vMossFactor;
        varying vec3 vBarkWorldPos;
        varying vec3 vBarkWorldNormal;
        ${WIND_GLSL}
        `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vec4 sakuraLocal = vec4(transformed, 1.0);
        vec4 sakuraDisplacedWorld = modelMatrix * sakuraLocal;
        sakuraDisplacedWorld.xyz += sakuraWindOffset(sakuraDisplacedWorld.xyz, aWindWeight, uTime, uWindStrength);
        vMossFactor = aMossFactor;
        vBarkWorldPos = sakuraDisplacedWorld.xyz;
        vBarkWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        `
      )
      .replace('#include <project_vertex>', PROJECT_WORLDPOS_REPLACEMENT)
      .replace('#include <worldpos_vertex>', WORLDPOS_REPLACEMENT);

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying float vMossFactor;
        varying vec3 vBarkWorldPos;
        varying vec3 vBarkWorldNormal;
        ${SHARED_NOISE_GLSL}
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        float mossNoise = sakuraFbm2(vBarkWorldPos.xz * 10.0 + vec2(vBarkWorldPos.y * 4.0, 2.3));
        float mossMask = smoothstep(0.45, 0.85, vMossFactor * (0.55 + mossNoise * 0.75));
        float upFacing = clamp(vBarkWorldNormal.y * 0.55 + 0.45, 0.0, 1.0);
        mossMask *= mix(0.25, 0.85, upFacing);
        vec3 mossCol = mix(vec3(0.27, 0.38, 0.19), vec3(0.40, 0.52, 0.27), mossNoise);
        diffuseColor.rgb = mix(diffuseColor.rgb, mossCol, mossMask * 0.48);
        `
      );
  };
  return mat;
}

export function createBarkDepthMaterial(uniforms: SakuraShaderUniforms) {
  const depthMat = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  depthMat.customProgramCacheKey = () => 'sakura-bark-depth-v2';
  depthMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWindStrength = uniforms.uWindStrength;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        attribute float aWindWeight;
        uniform float uTime;
        uniform float uWindStrength;
        ${WIND_GLSL}
        `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vec4 sakuraDisplacedWorld = modelMatrix * vec4(transformed, 1.0);
        sakuraDisplacedWorld.xyz += sakuraWindOffset(sakuraDisplacedWorld.xyz, aWindWeight, uTime, uWindStrength);
        `
      )
      .replace('#include <project_vertex>', PROJECT_WORLDPOS_REPLACEMENT);
  };
  return depthMat;
}

/**
 * Clean, luminous 3D blossom/bud/leaf instanced material with soft blush emissive lift,
 * gentle backlit translucency, and synchronized wind sway (zero alpha fringes or muddy grey shadows).
 */
export function patchInstancedFoliageMaterial(
  options: {
    roughness?: number;
    doubleSided?: boolean;
    vertexColors?: boolean;
    emissive?: string;
    emissiveIntensity?: number;
    translucencyScale?: number;
    cacheKey: string;
  },
  uniforms: SakuraShaderUniforms
) {
  const mat = new MeshStandardMaterial({
    roughness: options.roughness ?? 0.68,
    metalness: 0.0,
    side: options.doubleSided ? DoubleSide : FrontSide,
    vertexColors: options.vertexColors ?? false,
    emissive: new Color(options.emissive ?? '#f4aec4'),
    emissiveIntensity: options.emissiveIntensity ?? 0.14,
    color: new Color('#ffffff'),
  });

  const tScale = options.translucencyScale ?? 1.0;

  mat.customProgramCacheKey = () => options.cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWindStrength = uniforms.uWindStrength;
    shader.uniforms.uSunDir = uniforms.uSunDir;
    shader.uniforms.uSunColor = uniforms.uSunColor;
    shader.uniforms.uTranslucency = uniforms.uTranslucency;
    shader.uniforms.uTransScale = { value: tScale };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        attribute vec3 aSway;
        uniform float uTime;
        uniform float uWindStrength;
        varying float vInnerFactor;
        varying vec3 vFolWorldPos;
        varying vec3 vFolWorldNormal;
        ${WIND_GLSL}
        `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        float flutter = sin(uTime * 3.4 + aSway.y + transformed.x * 24.0 + transformed.y * 18.0) * 0.0036 * uWindStrength * aSway.x;
        transformed.z += flutter;
        transformed.y += flutter * 0.4;
        vec4 sakuraInstLocal = vec4(transformed, 1.0);
        vec3 instAnchorLocal = vec3(0.0);
        #ifdef USE_INSTANCING
          sakuraInstLocal = instanceMatrix * sakuraInstLocal;
          instAnchorLocal = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        vec4 sakuraAnchorWorld = modelMatrix * vec4(instAnchorLocal, 1.0);
        vec4 sakuraDisplacedWorld = modelMatrix * sakuraInstLocal;
        sakuraDisplacedWorld.xyz += sakuraWindOffset(sakuraAnchorWorld.xyz, aSway.x, uTime, uWindStrength);
        vInnerFactor = aSway.z;
        vFolWorldPos = sakuraDisplacedWorld.xyz;
        #ifdef USE_INSTANCING
          vec3 rawFolN = mat3(modelMatrix) * (mat3(instanceMatrix) * objectNormal);
        #else
          vec3 rawFolN = mat3(modelMatrix) * objectNormal;
        #endif
        vFolWorldNormal = length(rawFolN) > 0.0001 ? normalize(rawFolN) : vec3(0.0, 1.0, 0.0);
        `
      )
      .replace('#include <project_vertex>', PROJECT_WORLDPOS_REPLACEMENT)
      .replace('#include <worldpos_vertex>', WORLDPOS_REPLACEMENT);

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uTranslucency;
        uniform float uTransScale;
        varying float vInnerFactor;
        varying vec3 vFolWorldPos;
        varying vec3 vFolWorldNormal;
        `
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        vec3 viewDirW = normalize(cameraPosition - vFolWorldPos);
        vec3 nW = normalize(vFolWorldNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        float backDot = clamp(dot(-viewDirW, uSunDir), 0.0, 1.0);
        float forwardScatter = pow(backDot, 2.2) * 0.45;
        float wrapTransmit = clamp((dot(-nW, uSunDir) + 0.65) / 1.65, 0.0, 1.0);
        float rimGlow = pow(1.0 - abs(dot(nW, viewDirW)), 2.2) * 0.25;
        float crownExposure = mix(0.45, 1.0, vInnerFactor);
        vec3 petalGlowTint = mix(diffuseColor.rgb, uSunColor * diffuseColor.rgb * 1.15, 0.35);
        vec3 sss = petalGlowTint * (forwardScatter * 0.48 + wrapTransmit * 0.24 + rimGlow) * crownExposure * uTranslucency * uTransScale;
        outgoingLight += sss;
        #include <opaque_fragment>
        `
      );
  };

  return mat;
}

/**
 * Weathered garden stone material with matte roughness and subtle moss near the base.
 */
export function patchStoneMaterial(textures: PBRTextureSet, uniforms: SakuraShaderUniforms) {
  const mat = new MeshStandardMaterial({
    map: textures.map,
    normalMap: textures.normalMap,
    normalScale: new Vector2(0.75, 0.75),
    roughnessMap: textures.roughnessMap,
    roughness: 0.94,
    metalness: 0.01,
    color: new Color('#ffffff'),
  });
  mat.customProgramCacheKey = () => 'sakura-stone-v3';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uStoneTint = uniforms.uStoneTint;
    shader.uniforms.uMossTint = uniforms.uMossTint;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        attribute float aMossFactor;
        varying float vStoneMoss;
        varying vec3 vStoneWorldPos;
        `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vStoneMoss = aMossFactor;
        vStoneWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform vec3 uStoneTint;
        uniform vec3 uMossTint;
        varying float vStoneMoss;
        varying vec3 vStoneWorldPos;
        ${SHARED_NOISE_GLSL}
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        diffuseColor.rgb *= uStoneTint;
        float n = sakuraFbm2(vStoneWorldPos.xz * 9.0 + vStoneWorldPos.y * 4.0);
        float mossMask = smoothstep(0.42, 0.80, vStoneMoss * (0.5 + n * 0.85));
        vec3 mossCol = mix(vec3(0.24, 0.35, 0.16), vec3(0.38, 0.50, 0.24), n) * uMossTint;
        diffuseColor.rgb = mix(diffuseColor.rgb, mossCol, mossMask * 0.58);
        `
      );
  };
  return mat;
}

/**
 * Soft undulating Kyoto velvet moss material with warm gentle rim sheen & atmosphere tint.
 */
export function patchMossMaterial(textures: PBRTextureSet, uniforms: SakuraShaderUniforms) {
  const mat = new MeshStandardMaterial({
    map: textures.map,
    normalMap: textures.normalMap,
    normalScale: new Vector2(0.85, 0.85),
    roughnessMap: textures.roughnessMap,
    roughness: 0.94,
    metalness: 0.0,
    color: new Color('#ffffff'),
  });
  mat.customProgramCacheKey = () => 'sakura-moss-v3';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = uniforms.uSunDir;
    shader.uniforms.uSunColor = uniforms.uSunColor;
    shader.uniforms.uMossTint = uniforms.uMossTint;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vMossWorldPos;
        varying vec3 vMossWorldNormal;
        `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vMossWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vMossWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uMossTint;
        varying vec3 vMossWorldPos;
        varying vec3 vMossWorldNormal;
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        diffuseColor.rgb *= uMossTint;
        `
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        vec3 viewDirW = normalize(cameraPosition - vMossWorldPos);
        vec3 nW = normalize(vMossWorldNormal);
        float rim = pow(1.0 - clamp(dot(nW, viewDirW), 0.0, 1.0), 2.3);
        float sunWrap = clamp(dot(nW, uSunDir) * 0.55 + 0.45, 0.2, 1.0);
        outgoingLight += vec3(0.36, 0.50, 0.20) * uSunColor * uMossTint * rim * sunWrap * 0.28;
        #include <opaque_fragment>
        `
      );
  };
  return mat;
}

/**
 * Grounded circular zen garden sand material with analytical karesansui raked wave normals
 * transformed via vertex-supplied view-space basis vectors (100% WebGL2 GLSL compliant).
 */
export function createGroundMaterial(
  sandTextures: PBRTextureSet,
  mossTextures: PBRTextureSet,
  uniforms: SakuraShaderUniforms
) {
  const mat = new MeshStandardMaterial({
    map: sandTextures.map,
    normalMap: sandTextures.normalMap,
    normalScale: new Vector2(0.6, 0.6),
    roughnessMap: sandTextures.roughnessMap,
    roughness: 0.92,
    metalness: 0.0,
    color: new Color('#ffffff'),
  });

  mat.customProgramCacheKey = () => 'sakura-zen-ground-v5';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMossMap = { value: mossTextures.map };
    shader.uniforms.uGroundTint = uniforms.uGroundTint;
    shader.uniforms.uMossTint = uniforms.uMossTint;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vGroundLocalPos;
        varying vec3 vGroundViewRight;
        varying vec3 vGroundViewUp;
        varying vec3 vGroundViewForward;
        `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vGroundLocalPos = transformed;
        vGroundViewRight = normalize((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
        vGroundViewUp = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        vGroundViewForward = normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform sampler2D uMossMap;
        uniform vec3 uGroundTint;
        uniform vec3 uMossTint;
        varying vec3 vGroundLocalPos;
        varying vec3 vGroundViewRight;
        varying vec3 vGroundViewUp;
        varying vec3 vGroundViewForward;
        ${SHARED_NOISE_GLSL}

        float pondDistField(vec2 p) {
          vec2 dp = p - vec2(-1.14, 0.86);
          float c = cos(-0.28);
          float s = sin(-0.28);
          vec2 rot = vec2(dp.x * c - dp.y * s, dp.x * s + dp.y * c);
          vec2 scaled = rot / vec2(0.60, 0.44);
          float d = length(scaled);
          float wave = 1.0 + 0.07 * sin(atan(scaled.y, scaled.x) * 3.0 + 0.7);
          return d / wave;
        }

        float rakeHeight(vec2 p) {
          float dTree = length(p - vec2(-0.14, 0.04));
          float dRocks = length(p - vec2(-1.05, 0.14));
          float dLantern = length(p - vec2(1.48, 0.58));

          float flow = p.y + 0.14 * sin(p.x * 0.75 + 0.4) + 0.05 * cos(p.x * 1.4);
          float waveLinear = sin(flow * 36.0);

          float ringTree = sin((dTree - 0.85) * 36.0);
          float ringRocks = sin((dRocks - 0.42) * 36.0);
          float ringLantern = sin((dLantern - 0.34) * 36.0);

          float wTree = 1.0 - smoothstep(0.95, 1.85, dTree);
          float wRocks = 1.0 - smoothstep(0.48, 1.05, dRocks);
          float wLantern = 1.0 - smoothstep(0.42, 0.90, dLantern);

          float ringMix = mix(waveLinear, ringTree, wTree);
          ringMix = mix(ringMix, ringRocks, wRocks * 0.75);
          ringMix = mix(ringMix, ringLantern, wLantern * 0.85);

          float innerMask = smoothstep(0.36, 0.56, dTree);
          float pondMask = smoothstep(0.95, 1.22, pondDistField(p));
          return ringMix * innerMask * pondMask;
        }
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        vec2 gp = vGroundLocalPos.xz;
        float noiseGround = sakuraFbm2(gp * 3.0);
        float fineNoise = sakuraFbm2(gp * 9.5);

        // Warm light zen sand tone harmonized with atmosphere
        diffuseColor.rgb *= mix(vec3(0.96, 0.92, 0.88), vec3(1.02, 0.99, 0.96), noiseGround) * uGroundTint;

        // Subtle raked groove depth shading
        float rakeVal = rakeHeight(gp);
        diffuseColor.rgb *= 1.0 + rakeVal * 0.045;

        // Compact moss collar hugging only the trunk base & a subtle edge beneath the rock triad
        float dTree = length(gp - vec2(-0.14, 0.04));
        float mossSkirt = 1.0 - smoothstep(0.32, 0.52, dTree + (noiseGround - 0.5) * 0.14);
        float dRockMoss = 1.0 - smoothstep(0.14, 0.34, length(gp - vec2(-1.02, 0.14)) + (noiseGround - 0.5) * 0.12);
        float mossWeight = clamp(mossSkirt * 0.88 + dRockMoss * 0.65, 0.0, 1.0);
        vec3 mossSample = texture2D(uMossMap, gp * 0.85).rgb * uMossTint;
        diffuseColor.rgb = mix(diffuseColor.rgb, mossSample, mossWeight);

        // Recessed pond river-pebble bed & damp shoreline
        float pField = pondDistField(gp);
        float wetShore = 1.0 - smoothstep(0.88, 1.15, pField + (fineNoise - 0.5) * 0.08);
        float pondBed = 1.0 - smoothstep(0.55, 0.94, pField);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.68, wetShore * 0.55);
        vec3 riverBedCol = mix(vec3(0.16, 0.20, 0.19), vec3(0.25, 0.26, 0.23), fineNoise) * uGroundTint;
        diffuseColor.rgb = mix(diffuseColor.rgb, riverBedCol, pondBed);

        // Subtle contact AO beneath rocks and lantern
        float aoRocks = mix(0.70, 1.0, smoothstep(0.08, 0.44, length(gp - vec2(-1.22, 0.20))));
        float aoLantern = mix(0.68, 1.0, smoothstep(0.08, 0.38, length(gp - vec2(1.48, 0.58))));
        diffuseColor.rgb *= aoRocks * aoLantern;
        `
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `
        #include <normal_fragment_maps>
        vec2 gPos = vGroundLocalPos.xz;
        float eps = 0.012;
        float hC = rakeHeight(gPos);
        float hX = rakeHeight(gPos + vec2(eps, 0.0));
        float hZ = rakeHeight(gPos + vec2(0.0, eps));
        float dHdx = (hX - hC) / eps;
        float dHdz = (hZ - hC) / eps;
        vec3 rakeViewN = normalize(
          vGroundViewUp - vGroundViewRight * dHdx * 0.022 - vGroundViewForward * dHdz * 0.022
        );
        normal = normalize(mix(normal, rakeViewN, 0.62));
        `
      );
  };

  return mat;
}

/**
 * Reflective pond water shader with ripples, Fresnel sky reflection, and translucent depth.
 */
export function createWaterMaterial(uniforms: SakuraShaderUniforms) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: uniforms.uTime,
      uWindStrength: uniforms.uWindStrength,
      uSunDir: uniforms.uSunDir,
      uSunColor: uniforms.uSunColor,
      uSkyTop: uniforms.uSkyTop,
      uSkyHorizon: uniforms.uSkyHorizon,
      uNight: uniforms.uNight,
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vPondUv;
      void main() {
        vPondUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uWindStrength;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyHorizon;
      uniform float uNight;
      varying vec3 vWorldPos;
      varying vec2 vPondUv;
      ${SHARED_NOISE_GLSL}

      float waterWaveHeight(vec2 p, float t, float wind) {
        float speed = 0.5 + wind * 0.6;
        float w1 = sakuraFbm2(p * 7.5 + vec2(t * speed * 0.22, t * speed * 0.14));
        float w2 = sakuraFbm2(p * 14.0 - vec2(t * speed * 0.18, -t * speed * 0.25));
        float d = length(p - vec2(0.05, -0.02));
        float ring = sin(d * 32.0 - t * 2.1) * exp(-d * 3.8) * 0.12;
        return (w1 * 0.55 + w2 * 0.45 + ring) * (0.011 + wind * 0.007);
      }

      void main() {
        vec2 c = (vPondUv - 0.5) * 2.0;
        float angle = atan(c.y, c.x);
        float rimWave = 1.0 + 0.07 * sin(angle * 3.0 + 0.7);
        float radial = length(c) / rimWave;
        if (radial > 1.0) discard;

        float shoreFade = 1.0 - smoothstep(0.76, 1.0, radial);
        float depthFactor = 1.0 - smoothstep(0.0, 0.88, radial);

        float eps = 0.012;
        float h0 = waterWaveHeight(vWorldPos.xz, uTime, uWindStrength);
        float hx = waterWaveHeight(vWorldPos.xz + vec2(eps, 0.0), uTime, uWindStrength);
        float hz = waterWaveHeight(vWorldPos.xz + vec2(0.0, eps), uTime, uWindStrength);
        vec3 n = normalize(vec3((h0 - hx) / eps, 1.0, (h0 - hz) / eps));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 reflDir = reflect(-viewDir, n);

        float fresnel = 0.08 + 0.82 * pow(1.0 - clamp(dot(n, viewDir), 0.0, 1.0), 3.4);
        float skyGrad = clamp(reflDir.y * 0.75 + 0.15, 0.0, 1.0);
        vec3 skyRefl = mix(uSkyHorizon, uSkyTop, pow(skyGrad, 0.7));

        float canopyReflMask = smoothstep(0.15, 0.75, reflDir.y) * (1.0 - smoothstep(0.0, 0.8, length(c)));
        vec3 blossomTint = mix(vec3(0.98, 0.86, 0.91), vec3(0.32, 0.28, 0.42), uNight);
        skyRefl = mix(skyRefl, blossomTint, canopyReflMask * 0.26);

        vec3 halfVec = normalize(uSunDir + viewDir);
        float sunSpec = pow(max(dot(n, halfVec), 0.0), 140.0) * (1.1 - uNight * 0.5);
        float sunGlow = pow(max(dot(reflDir, uSunDir), 0.0), 16.0) * 0.22;

        vec3 deepWater = mix(vec3(0.26, 0.44, 0.44), vec3(0.08, 0.13, 0.20), uNight);
        vec3 color = mix(deepWater, skyRefl, clamp(fresnel * 1.1, 0.0, 0.9)) + uSunColor * (sunSpec + sunGlow);

        float alpha = clamp((0.36 + depthFactor * 0.36 + fresnel * 0.28) * shoreFade, 0.0, 0.88);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}
