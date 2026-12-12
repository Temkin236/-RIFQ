"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, InstancedMesh, MathUtils, Object3D, SphereGeometry, MeshStandardMaterial, type Group } from "three";
import type { Tier } from "@/lib/three/use-3d";
import { C } from "./geometry";
import RifqCanvas from "./rifq-canvas";

const RADIUS = 2.05;

/**
 * A ring of prayer beads around the tasbih counter, drawn as one instanced mesh (one draw call).
 * Counted beads turn gold and the ring turns so the newest one rests at the top.
 */
function BeadRing({ count, target, dark, reduced, tier }: { count: number; target: number; dark: boolean; reduced: boolean; tier: Tier }) {
  const beads = target <= 100 ? target : 33;
  const lit = target <= 100 ? Math.min(count, target) : count % 33;
  const ring = useRef<Group>(null);
  const mesh = useRef<InstancedMesh>(null);
  const scales = useRef<number[]>([]);
  const geo = useMemo(() => new SphereGeometry(1, tier === "high" ? 20 : 12, tier === "high" ? 14 : 8), [tier]);
  const mat = useMemo(() => new MeshStandardMaterial({ roughness: 0.28, metalness: 0.55 }), []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  const size = Math.min(0.2, (Math.PI * RADIUS) / beads * 0.82);
  const gold = useMemo(() => new Color(C.gold), []);
  const idle = useMemo(() => new Color(dark ? C.forest : C.sage), [dark]);
  const dummy = useMemo(() => new Object3D(), []);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    for (let i = 0; i < beads; i++) m.setColorAt(i, i < lit ? gold : idle);
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [beads, lit, gold, idle]);

  // The ring's resting angle puts bead `lit` (the next one) at the top.
  const step = (Math.PI * 2) / beads;
  const target_ = lit * step;
  useFrame((state, dt) => {
    const g = ring.current;
    const m = mesh.current;
    if (!g || !m) return;
    g.rotation.z = reduced ? target_ : MathUtils.damp(g.rotation.z, target_, 7, dt);
    if (!reduced) g.rotation.x = -0.35 + Math.sin(state.clock.elapsedTime * 0.5) * 0.03;
    for (let i = 0; i < beads; i++) {
      const a = Math.PI / 2 - i * step;
      const want = i === lit - 1 ? 1.35 : 1;
      scales.current[i] = reduced ? want : MathUtils.damp(scales.current[i] ?? 1, want, 8, dt);
      dummy.position.set(Math.cos(a) * RADIUS, Math.sin(a) * RADIUS, 0);
      dummy.scale.setScalar(size * scales.current[i]);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={ring} rotation={[-0.35, 0, 0]}>
      <mesh>
        <torusGeometry args={[RADIUS, 0.018, 8, tier === "high" ? 160 : 80]} />
        <meshStandardMaterial color={C.mutedGold} metalness={0.8} roughness={0.35} />
      </mesh>
      <instancedMesh key={beads} ref={mesh} args={[geo, mat, beads]} />
    </group>
  );
}

export default function Beads(props: { count: number; target: number; dark: boolean; tier: Tier; reduced: boolean; onReady: () => void; onFail: () => void; className?: string }) {
  return (
    <RifqCanvas name="beads" tier={props.tier} reduced={props.reduced} onReady={props.onReady} onFail={props.onFail} className={props.className} camera={{ position: [0, 0, 6], fov: 45 }} transparent deps={[props.count, props.target, props.dark]}>
      <ambientLight intensity={props.dark ? 0.5 : 0.9} />
      <directionalLight position={[2, 4, 5]} intensity={2.2} color={"#fff1d0"} />
      <pointLight position={[0, 0, 2]} intensity={5} color={C.gold} />
      <BeadRing count={props.count} target={props.target} dark={props.dark} reduced={props.reduced} tier={props.tier} />
    </RifqCanvas>
  );
}
