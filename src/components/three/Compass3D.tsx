"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function Needle({ headingDegrees }: { headingDegrees: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!ref.current) return;
    const target = (-headingDegrees * Math.PI) / 180;
    // Shortest-path lerp so the needle never spins the long way round at the 0/360 wrap.
    let delta = target - ref.current.rotation.y;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    ref.current.rotation.y += delta * 0.15;
  });

  return (
    <group ref={ref}>
      <mesh position={[0, 0.05, -0.45]}>
        <coneGeometry args={[0.12, 0.6, 4]} />
        <meshStandardMaterial color="#D9534F" metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.05, 0.3]}>
        <coneGeometry args={[0.1, 0.4, 4]} />
        <meshStandardMaterial color="#F6EFE4" metalness={0.1} roughness={0.5} />
      </mesh>
    </group>
  );
}

/** §10.3.2 — a brass-and-glass 3D compass, tier A only; LiveCompass falls back to its 2D dial otherwise. */
export default function Compass3D({ headingDegrees }: { headingDegrees: number }) {
  return (
    <Canvas camera={{ position: [0, 2.6, 0.01], fov: 42 }} dpr={[1, 1.5]}>
      <ambientLight intensity={0.8} />
      <directionalLight position={[2, 4, 2]} intensity={1} />

      {/* Glass disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <cylinderGeometry args={[1.4, 1.4, 0.08, 48]} />
        <meshPhysicalMaterial color="#F6EFE4" transparent opacity={0.35} roughness={0.1} transmission={0.6} thickness={0.3} />
      </mesh>

      {/* Brass ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.4, 0.07, 16, 64]} />
        <meshStandardMaterial color="#C9A24B" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* N/E/S/W markers */}
      {[0, 90, 180, 270].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <mesh key={deg} position={[Math.sin(rad) * 1.15, 0.02, -Math.cos(rad) * 1.15]}>
            <boxGeometry args={[0.08, 0.04, 0.2]} />
            <meshStandardMaterial color={deg === 0 ? "#D9534F" : "#2B1E16"} />
          </mesh>
        );
      })}

      <Needle headingDegrees={headingDegrees} />
    </Canvas>
  );
}
