"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { EdgesGeometry, ExtrudeGeometry, type Group } from "three";
import type { Tier } from "@/lib/three/use-3d";
import { C, starShape } from "./geometry";
import RifqCanvas from "./rifq-canvas";

/** A small turning star-and-lattice ornament. Light: three meshes, no shadows. */
function Star({ reduced, x, y, scale, phase }: { reduced: boolean; x: number; y: number; scale: number; phase: number }) {
  const g = useRef<Group>(null);
  const { star, inner, lines } = useMemo(() => {
    const opts = { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 };
    const s = new ExtrudeGeometry(starShape(8, 1, 0.74), opts);
    return { star: s, inner: new ExtrudeGeometry(starShape(8, 0.46, 0.34), opts), lines: new EdgesGeometry(new ExtrudeGeometry(starShape(16, 1.35, 1.12), { depth: 0.02, bevelEnabled: false })) };
  }, []);
  useEffect(() => () => [star, inner, lines].forEach((x) => x.dispose()), [star, inner, lines]);
  useFrame((state, dt) => {
    if (reduced || !g.current) return;
    g.current.rotation.z += dt * 0.08 * (phase ? -1 : 1);
    g.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.4 + phase) * 0.35;
  });
  return (
      <group ref={g} position={[x, y, 0]} scale={scale} rotation={[0, 0.3, 0]}>
        <mesh geometry={star}>
          <meshStandardMaterial color={C.gold} metalness={0.95} roughness={0.22} emissive={C.mutedGold} emissiveIntensity={0.2} />
        </mesh>
        <mesh geometry={inner} position={[0, 0, 0.12]}>
          <meshStandardMaterial color={C.emerald} metalness={0.4} roughness={0.4} />
        </mesh>
        <lineSegments geometry={lines}>
          <lineBasicMaterial color={C.gold} transparent opacity={0.45} />
        </lineSegments>
      </group>
  );
}

/** A pair of ornaments in the upper corners of a header; the canvas spans the header behind its text. */
function OrnamentScene({ reduced }: { reduced: boolean }) {
  const vp = useThree((s) => s.viewport);
  const scale = Math.min(0.42, vp.height * 0.11);
  const x = vp.width / 2 - scale * 2.4;
  const y = vp.height / 2 - scale * 2.4;
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[2, 3, 4]} intensity={2.4} color={"#fff1d0"} />
      <pointLight position={[0, 1, 3]} intensity={5} color={C.gold} />
      <Star reduced={reduced} x={-x} y={y} scale={scale} phase={0} />
      <Star reduced={reduced} x={x} y={y} scale={scale} phase={1.5} />
    </>
  );
}

export default function Ornament(props: { tier: Tier; reduced: boolean; onReady: () => void; onFail: () => void; className?: string }) {
  return (
    <RifqCanvas name="ornament" tier={props.tier} reduced={props.reduced} onReady={props.onReady} onFail={props.onFail} className={props.className} camera={{ position: [0, 0, 6], fov: 40 }} transparent>
      <OrnamentScene reduced={props.reduced} />
    </RifqCanvas>
  );
}
