"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  EdgesGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  MathUtils,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
  type PointLight,
  type PerspectiveCamera,
  type Points,
  ShaderMaterial,
} from "three";
import type { Tier } from "@/lib/three/use-3d";
import { archTrimShape, archWallShape, C, glowTexture, latticeTexture, rosetteTexture, starShape } from "./geometry";
import RifqCanvas from "./rifq-canvas";

/** Shared, mutable inputs read every frame (kept out of React state to avoid re-renders). */
type Inputs = { px: number; py: number; scroll: number };

const ARCH_Z = [-0.6, -3.4, -6.2, -9, -11.8];

function Arches({ tier }: { tier: Tier }) {
  const count = tier === "high" ? 5 : 3;
  const pattern = useMemo(() => {
    const t = latticeTexture(tier === "high" ? 512 : 256, 1, C.emerald, "#2d6b55");
    t.repeat.set(0.42, 0.42);
    return t;
  }, [tier]);
  useEffect(() => () => pattern.dispose(), [pattern]);
  const { wall, trim, pillar } = useMemo(() => {
    const bevel = { bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: tier === "high" ? 2 : 1, curveSegments: tier === "high" ? 24 : 12 };
    return {
      wall: new ExtrudeGeometry(archWallShape(30, 14, 1.45, 2.5), { depth: 0.42, ...bevel }),
      trim: new ExtrudeGeometry(archTrimShape(1.45, 2.5, 0.12), { depth: 0.5, ...bevel }),
      pillar: new ExtrudeGeometry(archTrimShape(1.62, 2.5, 0.05), { depth: 0.08, bevelEnabled: false, curveSegments: bevel.curveSegments }),
    };
  }, [tier]);
  useEffect(() => () => [wall, trim, pillar].forEach((g) => g.dispose()), [wall, trim, pillar]);

  return (
    <group>
      {ARCH_Z.slice(0, count).map((z, i) => (
        <group key={z} position={[0, 0, z]} scale={1 - i * 0.04}>
          <mesh geometry={wall} castShadow receiveShadow>
            <meshStandardMaterial map={pattern} color={i % 2 ? "#cfe3d8" : "#ffffff"} roughness={0.55} metalness={0.15} emissive={C.forest} emissiveIntensity={0.35} />
          </mesh>
          <mesh geometry={trim} position={[0, 0, -0.04]} castShadow>
            <meshStandardMaterial color={C.gold} roughness={0.28} metalness={0.92} emissive={C.mutedGold} emissiveIntensity={0.12} />
          </mesh>
          <mesh geometry={pillar} position={[0, 0, 0.47]}>
            <meshStandardMaterial color={C.mutedGold} roughness={0.4} metalness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** The illuminated centrepiece: a turning eight-pointed star, an inner star, a lattice and a light. */
function Centrepiece({ tier, reduced, inputs }: { tier: Tier; reduced: boolean; inputs: React.RefObject<Inputs> }) {
  const outer = useRef<Mesh>(null);
  const inner = useRef<Mesh>(null);
  const lattice = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const { star, small, edges, halo } = useMemo(() => {
    const opts = { depth: 0.16, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.04, bevelSegments: tier === "high" ? 3 : 1 };
    return {
      star: new ExtrudeGeometry(starShape(8, 1, 0.74), opts),
      small: new ExtrudeGeometry(starShape(8, 0.5, 0.36), opts),
      edges: new EdgesGeometry(new IcosahedronGeometry(1.75, 1)),
      halo: glowTexture(128),
    };
  }, [tier]);
  useEffect(
    () => () => {
      [star, small, edges].forEach((g) => g.dispose());
      halo.dispose();
    },
    [star, small, edges, halo],
  );

  useFrame((state, dt) => {
    if (reduced) return;
    const t = state.clock.elapsedTime;
    if (outer.current) outer.current.rotation.z += dt * 0.12;
    if (inner.current) inner.current.rotation.z -= dt * 0.2;
    if (lattice.current) {
      lattice.current.rotation.y += dt * 0.06;
      lattice.current.rotation.x = Math.sin(t * 0.2) * 0.15;
    }
    // A slow "breath" of light, brighter as the visitor scrolls into the sanctuary.
    if (light.current) light.current.intensity = 26 + Math.sin(t * 0.8) * 4 + (inputs.current?.scroll ?? 0) * 18;
  });

  return (
    <group position={[0, 2.85, -4.8]}>
      <mesh ref={outer} geometry={star} castShadow position={[0, 0, -0.08]}>
        <meshStandardMaterial color={C.gold} metalness={0.95} roughness={0.22} emissive={C.gold} emissiveIntensity={0.18} />
      </mesh>
      <mesh ref={inner} geometry={small} position={[0, 0, 0.14]}>
        <meshStandardMaterial color={C.ivory} metalness={0.5} roughness={0.3} emissive={"#f3dca4"} emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.3]}>
        <sphereGeometry args={[0.16, 24, 16]} />
        <meshBasicMaterial color={"#fff4d6"} toneMapped={false} />
      </mesh>
      <group ref={lattice}>
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={C.gold} transparent opacity={0.32} />
        </lineSegments>
        <mesh rotation={[Math.PI / 2.6, 0, 0]}>
          <torusGeometry args={[1.55, 0.025, 16, 64]} />
          <meshStandardMaterial color={C.gold} metalness={0.95} roughness={0.2} emissive={C.gold} emissiveIntensity={0.25} />
        </mesh>
      </group>
      <sprite scale={[5.5, 5.5, 1]} position={[0, 0, -0.3]}>
        <spriteMaterial map={halo} transparent opacity={0.55} blending={AdditiveBlending} depthWrite={false} />
      </sprite>
      <pointLight ref={light} color={"#f6d999"} intensity={26} distance={16} decay={1.6} position={[0, 0, 1.2]} />
    </group>
  );
}

/** Small stars that drift around the centrepiece. Hover or tap one and it glows and turns. */
function Orbiters({ reduced, count }: { reduced: boolean; count: number }) {
  const group = useRef<Group>(null);
  const meshes = useRef<(Mesh | null)[]>([]);
  const spin = useRef<number[]>(Array.from({ length: count }, () => 0));
  const [hover, setHover] = useState<number | null>(null);
  const geo = useMemo(() => new ExtrudeGeometry(starShape(8, 0.2, 0.15), { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const invalidate = useThree((s) => s.invalidate);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (!reduced && group.current) group.current.rotation.y += dt * 0.05;
    meshes.current.forEach((m, i) => {
      if (!m) return;
      if (!reduced) m.position.y = Math.sin(t * 0.6 + i) * 0.25;
      spin.current[i] = MathUtils.damp(spin.current[i], 0, 2, dt);
      m.rotation.z += dt * (0.3 + spin.current[i] * 8);
      const target = hover === i ? 1.6 : 1;
      m.scale.setScalar(MathUtils.damp(m.scale.x, target, 6, dt));
      const mat = m.material as MeshStandardMaterial;
      mat.emissiveIntensity = MathUtils.damp(mat.emissiveIntensity, hover === i ? 1.4 : 0.25, 6, dt);
    });
  });

  return (
    <group ref={group} position={[0, 2.85, -4.8]}>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        return (
          <mesh
            key={i}
            ref={(m) => {
              meshes.current[i] = m;
            }}
            geometry={geo}
            position={[Math.cos(a) * 3, 0, Math.sin(a) * 1.6]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHover(i);
              document.body.style.cursor = "pointer";
              invalidate();
            }}
            onPointerOut={() => {
              setHover(null);
              document.body.style.cursor = "";
              invalidate();
            }}
            onClick={(e) => {
              e.stopPropagation();
              spin.current[i] = 1;
              invalidate();
            }}
          >
            <meshStandardMaterial color={C.gold} metalness={0.9} roughness={0.25} emissive={C.gold} emissiveIntensity={0.25} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Rising motes of light, animated entirely on the GPU. */
function Motes({ count, reduced, size }: { count: number; reduced: boolean; size: number }) {
  const { geometry, material } = useMemo(() => {
    const g = new BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    // Deterministic layout (no Math.random), so every visit looks the same.
    for (let i = 0; i < count; i++) {
      const r = (n: number) => {
        const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
        return x - Math.floor(x);
      };
      pos[i * 3] = (r(1) - 0.5) * 12;
      pos[i * 3 + 1] = r(2) * 7;
      pos[i * 3 + 2] = -r(3) * 13 + 2;
      seed[i] = r(4);
    }
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("seed", new BufferAttribute(seed, 1));
    const m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uMap: { value: glowTexture(64) }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float seed;
        uniform float uTime;
        uniform float uScale;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * (0.12 + seed * 0.18), 7.0);
          p.x += sin(uTime * 0.3 + seed * 6.28) * 0.25;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (14.0 + seed * 22.0) * uScale / -mv.z;
          vAlpha = smoothstep(0.0, 1.2, p.y) * (1.0 - smoothstep(5.0, 7.0, p.y)) * (0.35 + seed * 0.5);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying float vAlpha;
        void main() {
          vec4 c = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(c.rgb * vec3(1.0, 0.9, 0.7), c.a * vAlpha);
        }`,
    });
    return { geometry: g, material: m };
  }, [count]);
  useEffect(
    () => () => {
      geometry.dispose();
      (material.uniforms.uMap.value as { dispose: () => void }).dispose();
      material.dispose();
    },
    [geometry, material],
  );
  const dpr = useThree((s) => s.viewport.dpr);
  const pts = useRef<Points>(null);
  useFrame((state) => {
    const m = pts.current?.material as ShaderMaterial | undefined;
    if (!m) return;
    m.uniforms.uScale.value = dpr * size;
    if (!reduced) m.uniforms.uTime.value = state.clock.elapsedTime;
  });
  return <points ref={pts} geometry={geometry} material={material} />;
}

/** Soft shafts of light falling from above: open cones with a fading additive shader. */
function LightShafts({ count }: { count: number }) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        uniforms: { uColor: { value: new Color("#f3d79b") } },
        vertexShader: /* glsl */ `
          varying float vH;
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            vH = uv.y;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vN = normalize(normalMatrix * normal);
            vV = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          varying float vH;
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            float edge = pow(abs(dot(vN, vV)), 2.0);
            float a = edge * vH * 0.11;
            gl_FragColor = vec4(uColor, a);
          }`,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  const shafts: [number, number, number, number][] = [
    [-1.4, 4.6, -3.2, 0.18],
    [1.6, 4.6, -6.4, -0.16],
    [0, 4.8, -9.5, 0.05],
  ];
  return (
    <group>
      {shafts.slice(0, count).map(([x, y, z, rz]) => (
        <mesh key={z} position={[x, y, z]} rotation={[0, 0, rz]} material={material}>
          <cylinderGeometry args={[0.35, 1.5, 9.5, 32, 1, true]} />
        </mesh>
      ))}
    </group>
  );
}

function Floor({ tier }: { tier: Tier }) {
  const map = useMemo(() => latticeTexture(tier === "high" ? 512 : 256, 14), [tier]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -6]} receiveShadow>
      <planeGeometry args={[40, 40]} />
      <meshStandardMaterial map={map} emissiveMap={map} emissive={C.mutedGold} emissiveIntensity={0.2} roughness={0.6} metalness={0.15} />
    </mesh>
  );
}

function FarWall() {
  const map = useMemo(() => rosetteTexture(1024), []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group position={[0, 0, -14.5]}>
      <mesh position={[0, 7, -0.2]}>
        <planeGeometry args={[40, 16]} />
        <meshStandardMaterial color={C.midnight} roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.6, 0]}>
        <planeGeometry args={[8, 8]} />
        <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * Gentle camera: a slow drift, a little parallax toward the pointer, and a dolly on scroll.
 * On wide screens a film offset slides the whole frontal composition to the side opposite the
 * headline, so the sanctuary stays symmetrical instead of being viewed at an angle.
 */
function CameraRig({ inputs, reduced, wide, rtl }: { inputs: React.RefObject<Inputs>; reduced: boolean; wide: boolean; rtl: boolean }) {
  const cur = useRef<{ x: number; y: number; z: number } | null>(null);
  useFrame((state, dt) => {
    const camera = state.camera as PerspectiveCamera;
    const offset = wide ? (rtl ? 7.5 : -7.5) : 0;
    if (camera.filmOffset !== offset) {
      camera.filmOffset = offset;
      camera.updateProjectionMatrix();
    }
    const i = inputs.current ?? { px: 0, py: 0, scroll: 0 };
    const t = state.clock.elapsedTime;
    const m = reduced ? 0 : 1;
    const tx = m * (Math.sin(t * 0.09) * 0.25 + i.px * 0.6);
    const ty = (wide ? 2.5 : 2.7) + m * (Math.cos(t * 0.12) * 0.1 - i.py * 0.3 + i.scroll * 0.7);
    const tz = (wide ? 10.5 : 9.6) - m * i.scroll * 4;
    if (!cur.current || reduced) cur.current = { x: tx, y: ty, z: tz };
    const c = cur.current;
    c.x = MathUtils.damp(c.x, tx, 2.2, dt);
    c.y = MathUtils.damp(c.y, ty, 2.2, dt);
    c.z = MathUtils.damp(c.z, tz, 2.2, dt);
    camera.position.set(c.x, c.y, c.z);
    camera.lookAt(0, 2.75, -5);
  });
  return null;
}

function SanctuaryScene({ tier, reduced, rtl, sectionId }: { tier: Tier; reduced: boolean; rtl: boolean; sectionId: string }) {
  const inputs = useRef<Inputs>({ px: 0, py: 0, scroll: 0 });
  const size = useThree((s) => s.size);
  const wide = size.width / Math.max(1, size.height) > 1.25;
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    if (reduced) {
      inputs.current = { px: 0, py: 0, scroll: 0 };
      invalidate();
      return;
    }
    const section = document.getElementById(sectionId);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      inputs.current.px = (e.clientX / window.innerWidth - 0.5) * 2;
      inputs.current.py = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onScroll = () => {
      if (!section) return;
      const r = section.getBoundingClientRect();
      inputs.current.scroll = MathUtils.clamp(-r.top / Math.max(1, r.height), 0, 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduced, sectionId, invalidate]);

  const high = tier === "high";
  return (
    <>
      <color attach="background" args={[C.midnight]} />
      <fog attach="fog" args={[C.midnight, 9, high ? 30 : 24]} />
      <hemisphereLight args={["#d9e6dc", C.emerald, 0.55]} />
      <ambientLight intensity={0.18} />
      <directionalLight
        position={[4, 9, 6]}
        intensity={1.4}
        color={"#ffe9bf"}
        castShadow={high}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={10}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0005}
      />
      <CameraRig inputs={inputs} reduced={reduced} wide={wide} rtl={rtl} />
      <Floor tier={tier} />
      <FarWall />
      <Arches tier={tier} />
      <Centrepiece tier={tier} reduced={reduced} inputs={inputs} />
      <Orbiters reduced={reduced} count={high ? 8 : 5} />
      <LightShafts count={high ? 3 : 1} />
      <Motes count={high ? 520 : 160} reduced={reduced} size={high ? 10 : 6} />
    </>
  );
}

export default function Sanctuary(props: { tier: Tier; reduced: boolean; rtl: boolean; sectionId: string; onReady: () => void; onFail: () => void; className?: string }) {
  return (
    <RifqCanvas name="sanctuary" tier={props.tier} reduced={props.reduced} onReady={props.onReady} onFail={props.onFail} className={props.className} camera={{ position: [0, 2.1, 7.6], fov: 42 }} shadows interactive deps={[props.rtl]}>
      <SanctuaryScene tier={props.tier} reduced={props.reduced} rtl={props.rtl} sectionId={props.sectionId} />
    </RifqCanvas>
  );
}
