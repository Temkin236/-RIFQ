"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { ExtrudeGeometry, MathUtils, TorusGeometry, type Group, type Mesh } from "three";
import type { Tier } from "@/lib/three/use-3d";
import { C, starShape } from "./geometry";
import RifqCanvas from "./rifq-canvas";

export type Ring = { key: string; value: number; color: string };

const RADII = [1.55, 1.22, 0.9, 0.6];

/** One progress ring: a faint full track and a bright arc that grows to the real value. */
function ProgressRing({ radius, value, color, track, reduced, tier }: { radius: number; value: number; color: string; track: string; reduced: boolean; tier: Tier }) {
  const arc = useRef<Mesh>(null);
  const shown = useRef(reduced ? value : 0);
  const seg = tier === "high" ? 160 : 72;
  const trackGeo = useMemo(() => new TorusGeometry(radius, 0.045, 12, seg), [radius, seg]);
  // The arc is a full torus rebuilt only when the displayed value moves by a visible step.
  const built = useRef(-1);
  useEffect(() => () => trackGeo.dispose(), [trackGeo]);
  useEffect(() => () => arc.current?.geometry.dispose(), []);

  useFrame((_, dt) => {
    shown.current = reduced ? value : MathUtils.damp(shown.current, value, 3, dt);
    const v = Math.round(Math.max(0, Math.min(1, shown.current)) * 400) / 400;
    if (arc.current && v !== built.current) {
      built.current = v;
      arc.current.geometry.dispose();
      arc.current.geometry = new TorusGeometry(radius, 0.1, 16, Math.max(8, Math.round(seg * v)), Math.max(0.0001, v * Math.PI * 2));
      arc.current.visible = v > 0;
    }
  });

  return (
    <group rotation={[0, 0, Math.PI / 2]} scale={[-1, 1, 1]}>
      <mesh geometry={trackGeo}>
        <meshStandardMaterial color={track} roughness={0.7} metalness={0.1} transparent opacity={0.55} />
      </mesh>
      <mesh ref={arc} visible={false}>
        <meshStandardMaterial color={color} roughness={0.25} metalness={0.85} emissive={color} emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

function RingsScene({ rings, reduced, tier, dark }: { rings: Ring[]; reduced: boolean; tier: Tier; dark: boolean }) {
  const group = useRef<Group>(null);
  const star = useRef<Mesh>(null);
  const starGeo = useMemo(() => new ExtrudeGeometry(starShape(8, 0.3, 0.22), { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), []);
  useEffect(() => () => starGeo.dispose(), [starGeo]);
  useFrame((state, dt) => {
    if (reduced) return;
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.x = -0.42 + Math.sin(t * 0.4) * 0.05;
      group.current.rotation.y = Math.sin(t * 0.25) * 0.12;
      group.current.position.y = Math.sin(t * 0.6) * 0.04;
    }
    if (star.current) star.current.rotation.z += dt * 0.25;
  });
  return (
    <>
      <ambientLight intensity={dark ? 0.5 : 0.9} />
      <directionalLight position={[2, 3, 4]} intensity={dark ? 2 : 2.4} color={"#fff1d0"} />
      <pointLight position={[-2, -1, 2]} intensity={6} color={C.gold} />
      <group ref={group} rotation={[-0.42, 0, 0]}>
        {rings.map((r, i) => (
          <ProgressRing key={r.key} radius={RADII[i]} value={r.value} color={r.color} track={dark ? "#2a6a59" : C.sand} reduced={reduced} tier={tier} />
        ))}
        <mesh ref={star} geometry={starGeo} position={[0, 0, -0.04]}>
          <meshStandardMaterial color={C.gold} metalness={0.9} roughness={0.25} emissive={C.gold} emissiveIntensity={0.2} />
        </mesh>
      </group>
    </>
  );
}

export default function ProgressRings(props: { rings: Ring[]; dark: boolean; tier: Tier; reduced: boolean; onReady: () => void; onFail: () => void; className?: string }) {
  const key = props.rings.map((r) => r.value.toFixed(3)).join(",");
  return (
    <RifqCanvas name="rings" tier={props.tier} reduced={props.reduced} onReady={props.onReady} onFail={props.onFail} className={props.className} camera={{ position: [0, 0, 5.2], fov: 38 }} transparent deps={[key, props.dark]}>
      <RingsScene rings={props.rings} reduced={props.reduced} tier={props.tier} dark={props.dark} />
    </RifqCanvas>
  );
}
