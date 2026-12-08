"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { Plan, RoomType } from "@/lib/vastu/plan-schema";
import type { FiredRuleSnapshot } from "@/lib/vastu/types";

type RoomStatus = "good" | "warn" | "alert";

const STATUS_COLOR: Record<RoomStatus, string> = {
  good: "#2E9E6A",
  warn: "#E0A526",
  alert: "#D9534F",
};

const COMPASS_MARKERS: { label: string; angleDeg: number; color: string }[] = [
  { label: "N", angleDeg: 0, color: "#C9A24B" },
  { label: "E", angleDeg: 90, color: "#C9A24B" },
  { label: "S", angleDeg: 180, color: "#C9A24B" },
  { label: "W", angleDeg: 270, color: "#C9A24B" },
];

function roomStatus(roomType: RoomType, fired: FiredRuleSnapshot[]): RoomStatus {
  const match = fired.find((f) => f.element === roomType);
  if (!match) return "good";
  return match.severity === "major" ? "alert" : "warn";
}

function buildRoomShape(polygon: { x: number; y: number }[], scale: number, cx: number, cy: number): THREE.Shape {
  const shape = new THREE.Shape();
  polygon.forEach((p, i) => {
    const x = (p.x - cx) * scale;
    const z = (p.y - cy) * scale;
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  });
  return shape;
}

function Room({
  shape,
  height,
  color,
  glow,
  onSelect,
}: {
  shape: THREE.Shape;
  height: number;
  color: string;
  glow: boolean;
  onSelect: () => void;
}) {
  const geometry = useMemo(() => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [shape, height]);

  const [hovered, setHovered] = useState(false);

  return (
    <mesh
      geometry={geometry}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <meshStandardMaterial
        color={color}
        roughness={0.7}
        metalness={0.05}
        emissive={color}
        emissiveIntensity={glow ? (hovered ? 0.55 : 0.35) : hovered ? 0.25 : 0.08}
      />
    </mesh>
  );
}

function MandalaFloor({ radius }: { radius: number }) {
  const rings = [0.3, 0.55, 0.8, 1].map((f) => f * radius);
  return (
    <group position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      {rings.map((r) => (
        <mesh key={r}>
          <ringGeometry args={[r - 0.015, r, 64]} />
          <meshBasicMaterial color="#C9A24B" transparent opacity={0.35} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(angle) * radius * 0.5, 0, Math.sin(angle) * radius * 0.5]}>
            <circleGeometry args={[radius * 0.04, 16]} />
            <meshBasicMaterial color="#C9A24B" transparent opacity={0.35} />
          </mesh>
        );
      })}
    </group>
  );
}

function CompassRose({ radius }: { radius: number }) {
  return (
    <group>
      {COMPASS_MARKERS.map((m) => {
        const rad = (m.angleDeg * Math.PI) / 180;
        const x = Math.sin(rad) * radius;
        const z = -Math.cos(rad) * radius;
        return (
          <mesh key={m.label} position={[x, 0.15, z]}>
            <coneGeometry args={[0.08, 0.2, 4]} />
            <meshStandardMaterial color={m.color} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Slowly spins the model on load so it reads as interactive 3D at a glance; stops the moment the buyer drags it (OrbitControls takes over). */
function AutoRotate({ children }: { children: React.ReactNode }) {
  const [userInteracted, setUserInteracted] = useState(false);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!userInteracted && groupRef.current) groupRef.current.rotation.y += delta * 0.15;
  });

  return (
    <group ref={groupRef} onPointerDown={() => setUserInteracted(true)}>
      {children}
    </group>
  );
}

export type RoomSelection = { type: RoomType; status: RoomStatus; explanationEn: string; explanationHi: string } | null;

export default function Home3DModel({
  plan,
  firedRules,
  fixesApplied,
  onSelectRoom,
}: {
  plan: Plan;
  firedRules: FiredRuleSnapshot[];
  fixesApplied: boolean;
  onSelectRoom: (selection: RoomSelection) => void;
}) {
  const { shapes, radius, height } = useMemo(() => {
    const cx = plan.imageSize.w / 2;
    const cy = plan.imageSize.h / 2;
    const maxDim = Math.max(plan.imageSize.w, plan.imageSize.h) || 1;
    const scale = 8 / maxDim;
    return {
      shapes: plan.rooms.map((r) => ({ room: r, shape: buildRoomShape(r.polygon, scale, cx, cy) })),
      radius: 4.2,
      height: 1.1,
    };
  }, [plan]);

  return (
    <Canvas camera={{ position: [6, 6, 6], fov: 40 }} dpr={[1, 1.5]}>
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 8, 3]} intensity={1.1} castShadow={false} />
      <MandalaFloor radius={radius} />
      <CompassRose radius={radius * 0.95} />
      <AutoRotate>
        {shapes.map(({ room, shape }) => {
          const status = fixesApplied ? "good" : roomStatus(room.type, firedRules);
          return (
            <Room
              key={room.id}
              shape={shape}
              height={height}
              color={STATUS_COLOR[status]}
              glow={status !== "good"}
              onSelect={() => {
                const matched = firedRules.find((f) => f.element === room.type);
                onSelectRoom({
                  type: room.type,
                  status,
                  explanationEn: matched?.explanationEn ?? "No issues found with this room.",
                  explanationHi: matched?.explanationHi ?? "इस कमरे में कोई समस्या नहीं मिली।",
                });
              }}
            />
          );
        })}
      </AutoRotate>
      <OrbitControls enablePan={false} minDistance={4} maxDistance={14} maxPolarAngle={Math.PI / 2.1} />
    </Canvas>
  );
}
