"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { ExtrudeGeometry, MathUtils, Shape, type Group } from "three";
import type { Tier } from "@/lib/three/use-3d";
import { C, dialTexture, starShape } from "./geometry";
import RifqCanvas from "./rifq-canvas";

/** Shortest signed difference between two angles in radians. */
const angleDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

function needleShape(): Shape {
  const s = new Shape();
  s.moveTo(0, 1.55);
  s.lineTo(0.13, 0);
  s.lineTo(0, 0.14);
  s.lineTo(-0.13, 0);
  s.closePath();
  return s;
}

function CompassScene({ bearing, heading, dark, reduced, tier }: { bearing: number; heading: number | null; dark: boolean; reduced: boolean; tier: Tier }) {
  const dial = useRef<Group>(null);
  const tilt = useRef<Group>(null);
  const fg = dark ? C.ivory : C.midnight;
  const { face, needle, marker } = useMemo(
    () => ({
      face: dialTexture(tier === "high" ? 1024 : 512, fg, dark ? C.gold : C.mutedGold, "#c2410c"),
      needle: new ExtrudeGeometry(needleShape(), { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }),
      marker: new ExtrudeGeometry(starShape(8, 0.17, 0.12), { depth: 0.08, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }),
    }),
    [fg, dark, tier],
  );
  useEffect(
    () => () => {
      face.dispose();
      needle.dispose();
      marker.dispose();
    },
    [face, needle, marker],
  );

  // The dial turns so north matches the device; the needle points at the Qibla on the dial.
  const target = heading == null ? 0 : MathUtils.degToRad(heading);
  useFrame((state, dt) => {
    if (dial.current) {
      const cur = dial.current.rotation.z;
      const next = reduced ? target : cur + angleDelta(cur, target) * Math.min(1, dt * 6);
      dial.current.rotation.z = next;
    }
    if (tilt.current && !reduced) {
      const t = state.clock.elapsedTime;
      tilt.current.rotation.x = -0.5 + Math.sin(t * 0.5) * 0.03;
      tilt.current.rotation.y = Math.sin(t * 0.35) * 0.04;
    }
  });

  return (
    <>
      <ambientLight intensity={dark ? 0.45 : 0.85} />
      <directionalLight position={[2, 4, 5]} intensity={2.2} color={"#fff1d0"} />
      <pointLight position={[-2, 1, 2]} intensity={5} color={C.gold} />
      <group ref={tilt} rotation={[-0.5, 0, 0]}>
        {/* Bezel */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[2.1, 2.16, 0.22, tier === "high" ? 96 : 48]} />
          <meshStandardMaterial color={C.gold} metalness={0.92} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.115]}>
          <circleGeometry args={[1.98, tier === "high" ? 96 : 48]} />
          <meshStandardMaterial color={dark ? C.emerald : C.ivory} roughness={0.55} metalness={0.1} />
        </mesh>
        <group ref={dial} position={[0, 0, 0.12]}>
          <mesh>
            <planeGeometry args={[3.96, 3.96]} />
            <meshBasicMaterial map={face} transparent depthWrite={false} />
          </mesh>
          <group rotation={[0, 0, -MathUtils.degToRad(bearing)]}>
            <mesh geometry={needle} position={[0, 0, 0.02]}>
              <meshStandardMaterial color={C.gold} metalness={0.9} roughness={0.22} emissive={C.gold} emissiveIntensity={0.25} />
            </mesh>
            <mesh geometry={marker} position={[0, 1.72, 0.03]}>
              <meshStandardMaterial color={dark ? C.ivory : C.emerald} metalness={0.4} roughness={0.35} />
            </mesh>
          </group>
        </group>
        <mesh position={[0, 0, 0.2]}>
          <sphereGeometry args={[0.1, 24, 16]} />
          <meshStandardMaterial color={C.forest} metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
    </>
  );
}

export default function Compass(props: { bearing: number; heading: number | null; dark: boolean; tier: Tier; reduced: boolean; onReady: () => void; onFail: () => void; className?: string }) {
  return (
    <RifqCanvas name="compass" tier={props.tier} reduced={props.reduced} onReady={props.onReady} onFail={props.onFail} className={props.className} camera={{ position: [0, 0, 6.4], fov: 40 }} transparent deps={[props.bearing, props.heading, props.dark]}>
      <CompassScene bearing={props.bearing} heading={props.heading} dark={props.dark} reduced={props.reduced} tier={props.tier} />
    </RifqCanvas>
  );
}
