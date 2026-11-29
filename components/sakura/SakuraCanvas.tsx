'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sparkles, Stars } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { ACESFilmicToneMapping, Group, MathUtils, Vector3, type PerspectiveCamera } from 'three';
import ProceduralSakuraTree from './ProceduralSakuraTree';
import FallingPetals from './FallingPetals';
import GardenBase from './GardenBase';
import { ATMOSPHERE_PALETTES, type GardenAtmosphere, type GardenProps } from './garden-model';
import { createSakuraUniforms } from './sakura-shaders';

type Props = GardenProps & { expanded: boolean; onOpen: (href: string) => void; onReady: () => void };
const bannerTarget: [number, number, number] = [0, 1.24, 0];
const expandedTarget: [number, number, number] = [0, 1.32, 0];

type AtmospherePreset = {
  sunPos: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  rimPos: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  skyTop: string;
  skyHorizon: string;
  translucency: number;
  exposure: number;
};

const ATMOSPHERES: Record<GardenAtmosphere, AtmospherePreset> = {
  morning: {
    sunPos: [-4.6, 5.4, 4.4],
    sunColor: '#fff1db',
    sunIntensity: 2.3,
    hemiSky: '#fff8fb',
    hemiGround: '#7d6255',
    hemiIntensity: 1.32,
    ambientColor: '#fff0eb',
    ambientIntensity: 0.54,
    rimPos: [2.4, 3.8, -4.6],
    rimColor: '#c4d8ff',
    rimIntensity: 0.72,
    skyTop: '#f5eef4',
    skyHorizon: '#fbe4ec',
    translucency: 0.65,
    exposure: 1.04,
  },
  sunset: {
    sunPos: [-5.8, 3.2, 3.4],
    sunColor: '#ffc896',
    sunIntensity: 2.6,
    hemiSky: '#ffe8e0',
    hemiGround: '#74564d',
    hemiIntensity: 1.18,
    ambientColor: '#ffe3d4',
    ambientIntensity: 0.5,
    rimPos: [2.4, 3.8, -4.6],
    rimColor: '#b7ccff',
    rimIntensity: 0.85,
    skyTop: '#eadde9',
    skyHorizon: '#f9d8c4',
    translucency: 0.8,
    exposure: 1.05,
  },
  night: {
    sunPos: [4.2, 5.2, -3.5],
    sunColor: '#b8caf2',
    sunIntensity: 1.35,
    hemiSky: '#8fa4d9',
    hemiGround: '#322b3d',
    hemiIntensity: 0.9,
    ambientColor: '#7688bd',
    ambientIntensity: 0.36,
    rimPos: [2.4, 3.8, -4.6],
    rimColor: '#9ec0ff',
    rimIntensity: 2.45,
    skyTop: '#161b33',
    skyHorizon: '#2a2a46',
    translucency: 0.38,
    exposure: 0.98,
  },
};

function CameraRig({ expanded }: { expanded: boolean }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const controls = useRef<any>(null);
  const reset = useRef(false);
  const slope = 0.235;
  const polar = Math.PI / 2 - slope;
  const target = expanded ? expandedTarget : bannerTarget;

  useLayoutEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const share = expanded ? 1 : 0.48;
    const baseFrame = expanded ? 5.65 : 4.55;
    const frame = Math.max(baseFrame, (expanded ? 6.4 : 5.9) / Math.max(0.1, aspect * share));
    const distance = frame / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)));
    const bearing = 0.16;
    camera.position.set(
      distance * Math.cos(slope) * Math.sin(bearing),
      target[1] + distance * Math.sin(slope),
      distance * Math.cos(slope) * Math.cos(bearing)
    );
    camera.lookAt(...target);
    if (expanded) camera.clearViewOffset();
    else camera.setViewOffset(size.width, size.height, -size.width * 0.245, -size.height * 0.01, size.width, size.height);
    camera.updateProjectionMatrix();
    if (controls.current) {
      controls.current.target.set(...target);
      controls.current.update();
    }
    invalidate();
  }, [camera, size.width, size.height, expanded, target, invalidate]);

  useEffect(() => {
    const resetView = () => {
      reset.current = true;
      invalidate();
    };
    window.addEventListener('neurobloom:reset-camera', resetView);
    return () => window.removeEventListener('neurobloom:reset-camera', resetView);
  }, [invalidate]);

  useFrame((_, dt) => {
    if (!reset.current) return;
    const aspect = size.width / Math.max(size.height, 1);
    const share = expanded ? 1 : 0.48;
    const baseFrame = expanded ? 5.65 : 4.55;
    const frame = Math.max(baseFrame, (expanded ? 6.4 : 5.9) / Math.max(0.1, aspect * share));
    const distance = frame / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)));
    const bearing = 0.16;
    const desired = new Vector3(
      distance * Math.cos(slope) * Math.sin(bearing),
      target[1] + distance * Math.sin(slope),
      distance * Math.cos(slope) * Math.cos(bearing)
    );
    camera.position.lerp(desired, 1 - Math.exp(-dt * 4));
    if (controls.current) {
      controls.current.target.set(...target);
      controls.current.update();
    } else {
      camera.lookAt(...target);
    }
    if (camera.position.distanceTo(desired) < 0.035) {
      camera.position.copy(desired);
      if (controls.current) controls.current.update();
      reset.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={target}
      enableZoom={expanded}
      enablePan={false}
      enableDamping
      dampingFactor={0.09}
      rotateSpeed={expanded ? 0.64 : 0.38}
      zoomSpeed={0.75}
      minDistance={2.05}
      maxDistance={25}
      minPolarAngle={expanded ? 0.08 : polar}
      maxPolarAngle={expanded ? Math.PI - 0.08 : polar}
      minAzimuthAngle={expanded ? -Infinity : -0.58}
      maxAzimuthAngle={expanded ? Infinity : 0.78}
      onStart={() => {
        reset.current = false;
      }}
    />
  );
}

function Scene({
  overallProgress,
  learningStreak,
  courses,
  burstAt,
  expanded,
  onOpen,
  still,
  onReady,
  atmosphere = 'morning',
  breeze = 'calm',
}: Props & { still: boolean }) {
  const scene = useRef<Group>(null);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const [lost, setLost] = useState(false);
  const modelReady = useRef(false);
  const notified = useRef(false);
  const hovering = useRef(false);
  const uniforms = useMemo(createSakuraUniforms, []);
  const preset = ATMOSPHERES[atmosphere] ?? ATMOSPHERES.morning;
  const night = atmosphere === 'night';

  useEffect(() => {
    const el = gl.domElement;
    const onLoss = (event: Event) => {
      event.preventDefault();
      setLost(true);
    };
    const enter = () => {
      hovering.current = true;
    };
    const leave = () => {
      hovering.current = false;
    };
    el.addEventListener('webglcontextlost', onLoss);
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('webglcontextlost', onLoss);
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
    };
  }, [gl]);

  useLayoutEffect(() => {
    const texPalette = ATMOSPHERE_PALETTES[atmosphere] ?? ATMOSPHERE_PALETTES.morning;
    gl.setClearColor(0x000000, 0);
    gl.toneMappingExposure = preset.exposure;
    uniforms.uSunDir.value.set(...preset.sunPos).normalize();
    uniforms.uSunColor.value.set(preset.sunColor);
    uniforms.uSkyTop.value.set(preset.skyTop);
    uniforms.uSkyHorizon.value.set(preset.skyHorizon);
    uniforms.uGroundTint.value.set(texPalette.groundTint);
    uniforms.uMossTint.value.set(texPalette.mossTint);
    uniforms.uStoneTint.value.set(texPalette.stoneTint);
    uniforms.uNight.value = night ? 1 : 0;
    uniforms.uTranslucency.value = preset.translucency;
    uniforms.uWindStrength.value = still ? 0 : breeze === 'storm' ? 2.0 : breeze === 'breezy' ? 1.1 : 0.5;
    invalidate();
  }, [uniforms, preset, atmosphere, night, breeze, still, gl, invalidate, overallProgress, expanded, courses]);

  useFrame(({ clock, pointer }, dt) => {
    if (modelReady.current && !notified.current) {
      notified.current = true;
      onReady();
    }
    if (!still) {
      uniforms.uTime.value = clock.elapsedTime;
    }
    if (!scene.current) return;
    const tilt = !still && !expanded && hovering.current;
    scene.current.rotation.y = MathUtils.damp(scene.current.rotation.y, tilt ? pointer.x * 0.052 : 0, 6, dt);
    scene.current.rotation.x = MathUtils.damp(scene.current.rotation.x, tilt ? -pointer.y * 0.016 : 0, 6, dt);
  });

  if (lost) throw new Error('Garden graphics context lost');

  return (
    <>
      <hemisphereLight color={preset.hemiSky} groundColor={preset.hemiGround} intensity={preset.hemiIntensity} />
      <ambientLight color={preset.ambientColor} intensity={preset.ambientIntensity} />
      <directionalLight
        color={preset.sunColor}
        intensity={preset.sunIntensity}
        position={preset.sunPos}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-radius={3.5}
        shadow-normalBias={0.025}
        shadow-bias={-0.00025}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-far={17}
      />
      {/* Cool moonlight rim directional light behind the tree */}
      <directionalLight color={preset.rimColor} intensity={preset.rimIntensity} position={preset.rimPos} />

      {night && (
        <Stars
          radius={36}
          depth={22}
          count={1400}
          factor={2.8}
          saturation={0.25}
          fade
          speed={still ? 0 : 0.45}
        />
      )}

      <CameraRig expanded={expanded} />

      <group ref={scene}>
        <GardenBase
          lit={learningStreak > 0}
          night={night}
          pond={overallProgress >= 50}
          still={still}
          atmosphere={atmosphere}
          uniforms={uniforms}
        />
        <Suspense fallback={null}>
          <ProceduralSakuraTree
            progress={overallProgress}
            courses={courses}
            onOpen={onOpen}
            still={still}
            expanded={expanded}
            breeze={breeze}
            atmosphere={atmosphere}
            onModelReady={() => {
              modelReady.current = true;
              invalidate();
            }}
          />
          <FallingPetals
            burstAt={burstAt}
            still={still}
            expanded={expanded}
            breeze={breeze}
            atmosphere={atmosphere}
          />
        </Suspense>
        <Sparkles
          count={night ? 44 : 16}
          scale={[3.4, 2.3, 3.0]}
          position={[0, 1.35, 0]}
          size={night ? 3.2 : 1.6}
          speed={still ? 0 : 0.35}
          opacity={night ? 0.85 : 0.34}
          color={night ? '#ffd573' : '#fff2c9'}
          noise={1.2}
        />
      </group>

      <EffectComposer multisampling={4}>
        <Bloom intensity={0.8} luminanceThreshold={0.9} mipmapBlur />
      </EffectComposer>
    </>
  );
}

export default function SakuraCanvas(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [still, setStill] = useState(true);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setStill(media.matches);
    update();
    media.addEventListener('change', update);
    let intersects = true;
    const visible = () => setActive(intersects && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      intersects = entry.isIntersecting;
      visible();
    });
    if (host.current) observer.observe(host.current);
    document.addEventListener('visibilitychange', visible);
    return () => {
      observer.disconnect();
      media.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', visible);
    };
  }, []);

  return (
    <div
      ref={host}
      className={'sakura-canvas ' + (props.expanded ? 'expanded' : 'banner')}
      role="group"
      aria-label="Interactive cherry blossom tree"
    >
      <Canvas
        dpr={[1, 2]}
        shadows="percentage"
        frameloop={!active ? 'never' : still ? 'demand' : 'always'}
        camera={{ position: [1, 3, 7], fov: 34, near: 0.08, far: 70 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'low-power',
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <Scene {...props} still={still} />
      </Canvas>
    </div>
  );
}
