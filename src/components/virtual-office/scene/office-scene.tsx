"use client";

import { AdaptiveDpr, AdaptiveEvents, OrbitControls, Text } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BoxGeometry, CylinderGeometry, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Vector3 } from "three";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { RefObject } from "react";
import { officeRooms, roomsByFloor, workstationPositions } from "@/components/virtual-office/rooms";
import type { OfficeFloor, OfficeRoomId } from "@/types/virtual-office";
import type { OfficeAgentState } from "@/lib/monitoring/view-model";

type OfficeSceneProps = {
  floor: OfficeFloor;
  selectedRoomId: OfficeRoomId;
  selectedStation: number | null;
  agents: OfficeAgentState[];
  theme: "light" | "dark";
  panMode: boolean;
  controlsRef: RefObject<OrbitControlsImpl | null>;
  onSelectRoom: (roomId: OfficeRoomId) => void;
  onSelectStation: (station: number) => void;
};

const geometry = new BoxGeometry(1, 1, 1);
const plane = new PlaneGeometry(1, 1);
const cylinder = new CylinderGeometry(0.5, 0.5, 1, 10);
const sphere = new THREE.SphereGeometry(0.5, 10, 8);
const materialCache = new Map<string, MeshStandardMaterial>();
const hitMaterialCache = new Map<string, MeshBasicMaterial>();
const glassCache = new Map<string, MeshStandardMaterial>();
const palette = {
  light: { floor: "#dfe5d9", wall: "#d0d8ce", wood: "#ae8b64", woodLight: "#c3a47b", metal: "#85918a", fabric: "#718775", fabricLight: "#a5b39d", screen: "#364940", glass: "#91b7a6", tile: "#cbd2c8", white: "#f1f0e6", plant: "#4f7656", trim: "#68776b" },
  dark: { floor: "#29362e", wall: "#46574a", wood: "#765f43", woodLight: "#8b7454", metal: "#637169", fabric: "#596c5d", fabricLight: "#758a72", screen: "#1c2b25", glass: "#607d70", tile: "#3c4940", white: "#c7d0c2", plant: "#456449", trim: "#8c9d88" },
} as const;

function material(color: string, roughness = 0.8) {
  const key = `${color}:${roughness}`;
  let cached = materialCache.get(key);
  if (!cached) {
    cached = new MeshStandardMaterial({ color, roughness });
    materialCache.set(key, cached);
  }
  return cached;
}

function hitMaterial(color: string, opacity: number) {
  const key = `${color}:${opacity}`;
  let cached = hitMaterialCache.get(key);
  if (!cached) {
    cached = new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    hitMaterialCache.set(key, cached);
  }
  return cached;
}

function glassMaterial(color: string) {
  let cached = glassCache.get(color);
  if (!cached) {
    cached = new MeshStandardMaterial({ color, transparent: true, opacity: 0.32, roughness: 0.24, metalness: 0.12, side: DoubleSide, depthWrite: false });
    glassCache.set(color, cached);
  }
  return cached;
}

function Block({ position, scale, color, roughness = 0.82, castShadow = true, receiveShadow = true }: { position: [number, number, number]; scale: [number, number, number]; color: string; roughness?: number; castShadow?: boolean; receiveShadow?: boolean }) {
  return <mesh geometry={geometry} material={material(color, roughness)} position={position} scale={scale} castShadow={castShadow} receiveShadow={receiveShadow} dispose={null} />;
}

function GlassPanel({ position, scale, color }: { position: [number, number, number]; scale: [number, number, number]; color: string }) {
  return <mesh geometry={geometry} material={glassMaterial(color)} position={position} scale={scale} receiveShadow dispose={null} />;
}

function Round({ position, scale, color, horizontal = false }: { position: [number, number, number]; scale: [number, number, number]; color: string; horizontal?: boolean }) {
  return <mesh geometry={horizontal ? cylinder : sphere} material={material(color)} position={position} scale={scale} castShadow receiveShadow dispose={null} />;
}

function RoomSurface({ id, selected, dark, onSelect }: { id: OfficeRoomId; selected: boolean; dark: boolean; onSelect: (id: OfficeRoomId) => void }) {
  const room = officeRooms.find((item) => item.id === id)!;
  const tone = id === "meeting" ? (dark ? "#403a31" : "#e5ddd0") : id === "game" ? (dark ? "#333e39" : "#dbe3d9") : id === "infrastructure" || id === "bathroom" ? (dark ? "#35413f" : "#dce4e1") : dark ? "#354238" : "#e6eadf";
  return <group>
    <mesh geometry={plane} material={material(tone)} rotation={[-Math.PI / 2, 0, 0]} position={[room.x, 0.005, room.z]} scale={[room.width, room.depth, 1]} receiveShadow dispose={null} />
    <mesh geometry={plane} material={hitMaterial(dark ? "#afc8a7" : "#517a59", selected ? 0.18 : 0.001)} rotation={[-Math.PI / 2, 0, 0]} position={[room.x, 0.016, room.z]} scale={[room.width, room.depth, 1]} dispose={null} onClick={(event) => { event.stopPropagation(); onSelect(id); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }} />
  </group>;
}

function Desk({ x, z, station, dark, selected, agent, onSelect }: { x: number; z: number; station: number; dark: boolean; selected: boolean; agent: OfficeAgentState | null; onSelect: (station: number) => void }) {
  const p = palette[dark ? "dark" : "light"];
  return <group position={[x, 0, z]} onClick={(event) => { event.stopPropagation(); onSelect(station); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }}>
    <Block position={[0, 0.68, 0]} scale={[1.6, 0.13, 0.9]} color={selected ? (dark ? "#9fbd98" : "#68886c") : p.woodLight} />
    {[-0.68, 0.68].map((xLeg) => [-0.34, 0.34].map((zLeg) => <Block key={`${xLeg}-${zLeg}`} position={[xLeg, 0.33, zLeg]} scale={[0.065, 0.62, 0.065]} color={p.metal} />))}
    <Block position={[0, 1.02, -0.23]} scale={[0.66, 0.44, 0.075]} color={p.trim} />
    <Block position={[0, 1.03, -0.185]} scale={[0.56, 0.32, 0.018]} color={p.screen} roughness={0.42} castShadow={false} receiveShadow={false} />
    <Block position={[0, 0.77, 0.18]} scale={[0.56, 0.035, 0.22]} color={p.metal} />
    <Round position={[0.43, 0.76, 0.16]} scale={[0.08, 0.025, 0.11]} color={p.trim} />
    <Block position={[0, 0.2, 0.83]} scale={[0.7, 0.12, 0.62]} color={p.fabric} />
    <Block position={[0, 0.46, 1.1]} scale={[0.7, 0.53, 0.12]} color={p.fabricLight} />
    {[[-0.25, 0.11, 0.62], [0.25, 0.11, 0.62]].map(([xLeg, yLeg, zLeg]) => <Block key={xLeg} position={[xLeg, yLeg, zLeg]} scale={[0.055, 0.22, 0.055]} color={p.metal} />)}
    {/* An agent only appears at a desk when the collector reported it. No idle
        wandering: DESIGN.md forbids animation that implies unverified work. */}
    {agent && <AgentAvatar agent={agent} dark={dark} />}
  </group>;
}

const AGENT_COLOR: Record<OfficeAgentState["status"], { light: string; dark: string }> = {
  working: { light: "#3f7d4d", dark: "#7fc294" },
  collaborating: { light: "#3f7d4d", dark: "#7fc294" },
  reviewing: { light: "#8a6d1f", dark: "#e0c073" },
  idle: { light: "#77897a", dark: "#9aab9c" },
  offline: { light: "#9a5c52", dark: "#c98b80" },
  unknown: { light: "#85918a", dark: "#7d8a80" },
};

function AgentAvatar({ agent, dark }: { agent: OfficeAgentState; dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  const tint = AGENT_COLOR[agent.status][dark ? "dark" : "light"];
  const seated = agent.status === "working" || agent.status === "collaborating" || agent.status === "reviewing";
  return <group position={[0, 0, 0.72]}>
    <Round position={[0, 0.62, 0]} scale={[0.2, 0.36, 0.2]} color={tint} />
    <Round position={[0, 1.03, 0]} scale={[0.19, 0.19, 0.19]} color={p.white} />
    {/* A raised forearm reads as "at the keyboard"; it is bound to reported
        status, not a decorative animation loop. */}
    {seated && <Block position={[0.16, 0.82, -0.14]} scale={[0.075, 0.26, 0.075]} color={tint} />}
    <Text position={[0, 1.36, 0]} fontSize={0.17} color={dark ? "#e6ece4" : "#283d2f"} anchorX="center" anchorY="middle" maxWidth={1.6} textAlign="center">
      {agent.name}
    </Text>
  </group>;
}

function Plant({ position, dark, scale = 1 }: { position: [number, number, number]; dark: boolean; scale?: number }) {
  const p = palette[dark ? "dark" : "light"];
  return <group position={position} scale={scale}>
    <Round position={[0, 0.2, 0]} scale={[0.4, 0.38, 0.4]} color={p.wood} />
    <Block position={[0, 0.42, 0]} scale={[0.32, 0.18, 0.32]} color={p.woodLight} />
    {[[-0.18, 0.95, 0], [0.17, 1.08, 0.08], [0, 1.22, -0.12], [0.08, 0.91, -0.2]].map(([x, y, z]) => <Round key={`${x}-${y}-${z}`} position={[x, y, z]} scale={[0.2, 0.36, 0.2]} color={p.plant} />)}
  </group>;
}

function MeetingFurniture({ dark }: { dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <group>
    <Block position={[1, 0.78, 4.05]} scale={[2.2, 0.15, 1.15]} color={p.wood} />
    {[-0.8, -0.26, 0.26, 0.8].map((dx) => [-0.9, 0.9].map((dz) => <group key={`${dx}-${dz}`} position={[1 + dx, 0, 4.05 + dz]}>
      <Block position={[0, 0.32, 0]} scale={[0.42, 0.09, 0.42]} color={p.fabric} />
      <Block position={[0, 0.55, dz > 0 ? -0.14 : 0.14]} scale={[0.42, 0.43, 0.08]} color={p.fabricLight} />
      {[[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].map(([lx, lz]) => <Block key={`${lx}-${lz}`} position={[lx, 0.15, lz]} scale={[0.035, 0.28, 0.035]} color={p.metal} />)}
    </group>))}
    <Block position={[1, 1.65, 5.72]} scale={[1.8, 1.1, 0.09]} color={p.metal} />
    <Block position={[1, 1.67, 5.66]} scale={[1.6, 0.87, 0.025]} color={p.screen} castShadow={false} />
    <Block position={[-0.08, 1.5, 5.62]} scale={[0.08, 1.45, 0.05]} color={p.white} />
    <Block position={[-0.08, 2.25, 5.58]} scale={[0.26, 0.06, 0.07]} color={p.metal} />
    <Plant position={[2.15, 0, 2.65]} dark={dark} scale={0.68} />
  </group>;
}

function OperationsFurniture({ dark }: { dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <group>
    {[-0.05, 1.22].map((z) => <group key={z} position={[1, 0, z]}>
      <Block position={[0, 0.72, 0]} scale={[2.15, 0.14, 0.62]} color={p.wood} />
      {[-0.75, 0, 0.75].map((x) => <group key={x} position={[x, 0, -0.12]}>
        <Block position={[0, 1.18, 0]} scale={[0.55, 0.42, 0.06]} color={p.metal} />
        <Block position={[0, 1.18, 0.04]} scale={[0.45, 0.3, 0.02]} color={p.screen} castShadow={false} />
        <Block position={[0, 0.8, 0.16]} scale={[0.38, 0.035, 0.17]} color={p.white} />
      </group>)}
      <Block position={[0, 0.28, -0.18]} scale={[1.9, 0.055, 0.055]} color={p.metal} />
    </group>)}
    <Plant position={[2.15, 0, -3.35]} dark={dark} scale={0.68} />
  </group>;
}

function InfrastructureFurniture({ dark }: { dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <group>{[3.55, 4.7, 5.85].map((x) => <group key={x} position={[x, 0, 4.1]}>
    <Block position={[0, 1.12, 0]} scale={[0.78, 2.1, 1.3]} color={p.metal} />
    <Block position={[0, 1.12, 0.66]} scale={[0.66, 1.92, 0.035]} color={p.trim} />
    {[0.45, 0.78, 1.11, 1.44, 1.77].map((y) => <group key={y}>
      <Block position={[0, y, 0.69]} scale={[0.48, 0.18, 0.025]} color={p.screen} castShadow={false} />
      <Round position={[0.25, y + 0.01, 0.71]} scale={[0.04, 0.04, 0.025]} color={dark ? "#b39a62" : "#8b9c72"} />
    </group>)}
    <Block position={[0, 2.22, 0.71]} scale={[0.32, 0.045, 0.025]} color={p.woodLight} />
  </group>)}</group>;
}

function LoungeFurniture({ dark }: { dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <group>
    <Block position={[5.3, 0.42, 0.1]} scale={[3.05, 0.7, 0.7]} color={p.fabric} />
    <Block position={[5.3, 0.84, -0.18]} scale={[3.05, 0.65, 0.16]} color={p.fabricLight} />
    {[-0.8, 0, 0.8].map((x) => <Block key={x} position={[5.3 + x, 0.81, 0.09]} scale={[0.08, 0.055, 0.62]} color={p.white} />)}
    <Block position={[5.3, 0.34, 1.08]} scale={[1.5, 0.12, 0.62]} color={p.wood} />
    {[4.4, 6.2].map((x) => <Block key={x} position={[x, 0.16, 1.08]} scale={[0.06, 0.32, 0.06]} color={p.metal} />)}
    <Block position={[5.3, 1.5, -1.55]} scale={[1.7, 0.95, 0.08]} color={p.metal} />
    <Block position={[5.3, 1.5, -1.49]} scale={[1.52, 0.78, 0.022]} color={p.screen} castShadow={false} />
    <Plant position={[8.8, 0, 1.35]} dark={dark} scale={0.83} />
    <Plant position={[3.35, 0, -1.4]} dark={dark} scale={0.75} />
  </group>;
}

function GameFurniture({ dark }: { dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <group>
    <Block position={[6.15, 0.82, -4]} scale={[3.6, 0.12, 1.45]} color={dark ? "#446d6a" : "#77a39a"} />
    <Block position={[6.15, 0.13, -4]} scale={[0.12, 1.35, 0.12]} color={p.metal} />
    <Block position={[6.15, 1.51, -4]} scale={[0.045, 1.1, 0.045]} color={p.white} />
    <Round position={[6.15, 1.98, -4]} scale={[0.11, 0.11, 0.11]} color={p.white} />
    {[4.1, 8.1].map((x) => <group key={x} position={[x, 0, -5.2]}>
      <Block position={[0, 0.9, 0]} scale={[0.8, 1.8, 0.52]} color={p.trim} />
      <Block position={[0, 1.08, 0.28]} scale={[0.55, 0.62, 0.03]} color={dark ? "#758976" : "#99aa87"} />
      <Block position={[0, 0.18, 0.29]} scale={[0.44, 0.18, 0.025]} color={p.woodLight} />
    </group>)}
    <Block position={[8.35, 0.72, -2.45]} scale={[1.5, 0.12, 0.88]} color={p.wood} />
    {[7.85, 8.85].map((x) => <Block key={x} position={[x, 0.35, -2.45]} scale={[0.08, 0.7, 0.08]} color={p.metal} />)}
    {[4.4, 8].map((x) => <Plant key={x} position={[x, 0, -2.25]} dark={dark} scale={0.65} />)}
  </group>;
}

function PantryFurniture({ dark }: { dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <group>
    <Block position={[8.15, 0.56, 4.45]} scale={[2.1, 1.02, 0.72]} color={p.wood} />
    <Block position={[8.15, 1.09, 4.45]} scale={[2.16, 0.08, 0.78]} color={p.white} />
    <Block position={[7.65, 1.77, 5.03]} scale={[0.77, 1.28, 0.68]} color={p.white} />
    <Cylinder position={[7.65, 2.05, 4.98]} scale={[0.55, 0.76, 0.55]} color={dark ? "#77947f" : "#9ab6a0"} />
    <Block position={[7.65, 2.46, 4.98]} scale={[0.44, 0.09, 0.44]} color={p.metal} />
    <Block position={[8.9, 1.66, 4.25]} scale={[0.63, 1.2, 0.12]} color={p.trim} />
    <Block position={[8.9, 2.3, 4.25]} scale={[0.54, 0.05, 0.13]} color={p.woodLight} />
    <Plant position={[9.35, 0, 2.5]} dark={dark} scale={0.7} />
  </group>;
}

function Cylinder({ position, scale, color }: { position: [number, number, number]; scale: [number, number, number]; color: string }) {
  return <mesh geometry={cylinder} material={material(color)} position={position} scale={scale} castShadow receiveShadow dispose={null} />;
}

function GroundFloor({ dark, selectedRoomId, selectedStation, agents, onSelectRoom, onSelectStation }: Omit<OfficeSceneProps, "floor" | "theme" | "controlsRef" | "panMode"> & { dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <group>
    <Block position={[0, -0.25, 0]} scale={[21.5, 0.5, 12.5]} color={p.tile} />
    {roomsByFloor[1].map((room) => <RoomSurface key={room.id} id={room.id} selected={selectedRoomId === room.id && selectedStation === null} dark={dark} onSelect={onSelectRoom} />)}
    {/* Low perimeter walls and glass partitions keep the single-level plan open to the camera. */}
    <Block position={[0, 0.52, -6.05]} scale={[21.3, 1.04, 0.18]} color={p.wall} />
    <Block position={[-10.55, 0.52, 0]} scale={[0.18, 1.04, 12.1]} color={p.wall} />
    <Block position={[10.55, 0.52, -1.65]} scale={[0.18, 1.04, 8.8]} color={p.wall} />
    <Block position={[10.55, 0.52, 5.2]} scale={[0.18, 1.04, 1.5]} color={p.wall} />
    <Block position={[0, 0.52, 6.05]} scale={[21.3, 1.04, 0.18]} color={p.wall} />
    <GlassPanel position={[-0.4, 0.42, -4]} scale={[0.1, 0.84, 3.8]} color={p.glass} />
    <GlassPanel position={[-0.4, 0.42, 2.0]} scale={[0.1, 0.84, 7.7]} color={p.glass} />
    <GlassPanel position={[2.62, 0.42, -4]} scale={[0.1, 0.84, 3.8]} color={p.glass} />
    <GlassPanel position={[2.62, 0.42, 4.6]} scale={[0.1, 0.84, 2.9]} color={p.glass} />
    <GlassPanel position={[4.7, 0.42, 2.05]} scale={[4.05, 0.84, 0.1]} color={p.glass} />
    <GlassPanel position={[6.78, 0.42, 4.0]} scale={[0.1, 0.84, 3.8]} color={p.glass} />
    <GlassPanel position={[6.78, 0.42, -4.0]} scale={[0.1, 0.84, 3.8]} color={p.glass} />
    <MeetingFurniture dark={dark} />
    <OperationsFurniture dark={dark} />
    <InfrastructureFurniture dark={dark} />
    <LoungeFurniture dark={dark} />
    <GameFurniture dark={dark} />
    <PantryFurniture dark={dark} />
    {workstationPositions.map(([x, z], index) => <Desk key={index} x={x} z={z} station={index + 1} dark={dark} selected={selectedStation === index + 1} agent={agents.find((item) => item.station === index + 1) ?? null} onSelect={onSelectStation} />)}
    <Stairs dark={dark} />
    <Flag dark={dark} />
    <Plant position={[-9.6, 0, 5.05]} dark={dark} scale={0.8} />
    <Plant position={[-9.6, 0, -5.2]} dark={dark} scale={0.8} />
  </group>;
}

function CylinderLikePost({ x, z, dark }: { x: number; z: number; dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <Cylinder position={[x, 0.45, z]} scale={[0.17, 0.9, 0.17]} color={p.metal} />;
}

function Stairs({ dark }: { dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <group>{Array.from({ length: 9 }, (_, index) => <Block key={index} position={[9.1 - index * 0.32, 0.13 + index * 0.2, 0.9 - index * 0.34]} scale={[1.35, 0.18, 0.55]} color={p.woodLight} />)}
    <CylinderLikePost x={8.45} z= {0.15} dark={dark} />
    <Block position={[8.62, 0.4, -0.05]} scale={[0.08, 0.08, 2.45]} color={p.metal} />
  </group>;
}

function Flag({ dark }: { dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <group position={[-9.95, 0, 7.25]}>
    <Cylinder position={[0, 1.6, 0]} scale={[0.06, 3.2, 0.06]} color={p.metal} />
    <Block position={[0.65, 2.55, 0]} scale={[1.25, 0.65, 0.05]} color="#b94842" />
    <Block position={[0.65, 2.22, 0]} scale={[1.25, 0.65, 0.05]} color="#f4f0e6" />
  </group>;
}

function Bed({ position, dark }: { position: [number, number, number]; dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <group position={position}>
    <Block position={[0, 0.35, 0]} scale={[2.25, 0.24, 1.42]} color={p.wood} />
    <Block position={[0, 0.53, -0.02]} scale={[2.12, 0.2, 1.29]} color={p.fabricLight} />
    <Block position={[-0.74, 0.67, -0.38]} scale={[0.56, 0.12, 0.43]} color={p.white} />
    <Block position={[0, 0.56, 0.31]} scale={[2.08, 0.1, 0.68]} color={dark ? "#6e8870" : "#9aae9a"} />
    {[[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]].map(([x, z]) => <Block key={`${x}-${z}`} position={[x, 0.16, z]} scale={[0.08, 0.3, 0.08]} color={p.metal} />)}
  </group>;
}

function Upstairs({ dark, selectedRoomId, onSelectRoom }: { dark: boolean; selectedRoomId: OfficeRoomId; onSelectRoom: (id: OfficeRoomId) => void }) {
  const p = palette[dark ? "dark" : "light"];
  return <group position={[0, 4, 0]}>
    <Block position={[0, -0.25, 0]} scale={[21.5, 0.5, 12.5]} color={p.tile} />
    {roomsByFloor[2].filter((room) => room.id !== "balcony").map((room) => <RoomSurface key={room.id} id={room.id} selected={selectedRoomId === room.id} dark={dark} onSelect={onSelectRoom} />)}
    <mesh geometry={plane} material={material(dark ? "#34443a" : "#d9e0d3")} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -7.15]} scale={[20.8, 2.1, 1]} receiveShadow dispose={null} />
    <Block position={[0, 0.45, -8.15]} scale={[20.7, 0.9, 0.16]} color={p.wall} />
    <Block position={[-10.55, 0.45, -7.15]} scale={[0.16, 0.9, 2.1]} color={p.wall} />
    <Block position={[10.55, 0.45, -7.15]} scale={[0.16, 0.9, 2.1]} color={p.wall} />
    <Block position={[0, 0.42, 6]} scale={[21.2, 0.84, 0.18]} color={p.wall} />
    <Block position={[-10.55, 0.42, 0]} scale={[0.18, 0.84, 12]} color={p.wall} />
    <Block position={[10.55, 0.42, 0]} scale={[0.18, 0.84, 12]} color={p.wall} />
    <GlassPanel position={[3.55, 0.42, -0.55]} scale={[0.1, 0.84, 10.7]} color={p.glass} />
    <GlassPanel position={[3.55, 0.42, -4.2]} scale={[6.85, 0.84, 0.1]} color={p.glass} />
    <GlassPanel position={[3.55, 0.42, 5.85]} scale={[6.85, 0.84, 0.1]} color={p.glass} />
    {[[-8.3, -3.85], [-4.55, -3.85], [-0.8, -3.85], [-8.3, 0.15], [-4.55, 0.15], [-0.8, 0.15], [-8.3, 4.15], [-4.55, 4.15], [-0.8, 4.15]].map(([x, z]) => <Bed key={`${x}-${z}`} position={[x, 0, z]} dark={dark} />)}
    <Block position={[6.3, 0.56, 1.2]} scale={[3.2, 0.58, 0.82]} color={p.fabric} />
    <Block position={[6.3, 0.9, 0.88]} scale={[3.2, 0.55, 0.15]} color={p.fabricLight} />
    <Block position={[6.3, 0.31, 2.55]} scale={[1.4, 0.1, 0.58]} color={p.wood} />
    <Block position={[7.1, 0.55, -3.45]} scale={[3.8, 0.12, 0.52]} color={p.white} />
    {[-4.1, -3.3, -2.5].map((z) => <Block key={z} position={[8.8, 0.5, z]} scale={[0.35, 0.9, 0.35]} color={p.white} />)}
    <Plant position={[8.9, 0, 3.2]} dark={dark} scale={0.85} />
    <Plant position={[4.4, 0, 3.2]} dark={dark} scale={0.75} />
    {/* Rattan-style chairs and low table. */}
    {[[-6.2, -7.2], [6.2, -7.2]].map(([x, z]) => <group key={x} position={[x, 0, z]}>
      <Block position={[0, 0.42, 0]} scale={[1, 0.16, 0.86]} color={p.woodLight} />
      <Block position={[0, 0.83, -0.33]} scale={[1, 0.7, 0.13]} color={p.wood} />
      {[[-0.37, -0.25], [0.37, -0.25], [-0.37, 0.25], [0.37, 0.25]].map(([lx, lz]) => <Block key={`${lx}-${lz}`} position={[lx, 0.22, lz]} scale={[0.06, 0.42, 0.06]} color={p.wood} />)}
    </group>)}
    <Block position={[0, 0.4, -7.05]} scale={[1.2, 0.12, 0.72]} color={p.wood} />
    {/* Hammock fabric between two posts, decorative and never an agent state. */}
    <Cylinder position={[-2.9, 1, -7.15]} scale={[0.1, 2, 0.1]} color={p.wood} />
    <Cylinder position={[2.9, 1, -7.15]} scale={[0.1, 2, 0.1]} color={p.wood} />
    <Block position={[0, 0.9, -7.15]} scale={[4.7, 0.1, 0.72]} color={p.fabricLight} />
    <Plant position={[-9.4, 0, -7.2]} dark={dark} scale={0.8} />
    <Plant position={[9.4, 0, -7.2]} dark={dark} scale={0.8} />
    <Stairs dark={dark} />
  </group>;
}

function RoomLabels({ floor, dark }: { floor: OfficeFloor; dark: boolean }) {
  return <>{roomsByFloor[floor].map((room) => {
    return <Text key={room.id} position={[room.x, (floor - 1) * 4 + 2.35, room.z - room.depth / 2 + 0.42]} fontSize={0.31} maxWidth={room.width - 0.3} anchorX="center" anchorY="middle" color={dark ? "#e0ebdc" : "#334939"} outlineWidth={0.012} outlineColor={dark ? "#243329" : "#f8faf4"}>{room.name}</Text>;
  })}</>;
}

function FloorCamera({ floor, controlsRef, reducedMotion }: { floor: OfficeFloor; controlsRef: RefObject<OrbitControlsImpl | null>; reducedMotion: boolean }) {
  const { camera, size } = useThree();
  const destination = useRef<{ position: Vector3; target: Vector3 } | null>(null);
  const direction = useMemo(() => new Vector3(17, 18, 21).normalize(), []);
  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const focus = new Vector3(0, floor === 1 ? 0 : 4, 0);
    const distance = 34 * Math.max(1, 1.18 / aspect);
    destination.current = { position: focus.clone().add(direction.clone().multiplyScalar(distance)), target: focus };
  }, [camera, direction, floor, size.width, size.height]);
  useFrame((_, delta) => {
    const next = destination.current;
    if (!next) return;
    const controls = controlsRef.current;
    const alpha = reducedMotion ? 1 : 1 - Math.exp(-delta * 4.2);
    camera.position.lerp(next.position, alpha);
    if (controls) {
      controls.target.lerp(next.target, alpha);
      controls.update();
    } else camera.lookAt(next.target);
    if (camera.position.distanceTo(next.position) < 0.025) destination.current = null;
  });
  return null;
}

function KeyboardPan({ controlsRef }: { controlsRef: RefObject<OrbitControlsImpl | null> }) {
  useEffect(() => {
    const controls = controlsRef.current;
    const element = controls?.domElement;
    if (!controls || !element) return;
    controls.listenToKeyEvents(element);
    return () => controls.stopListenToKeyEvents();
  }, [controlsRef]);
  return null;
}

function PanBounds({ controlsRef }: { controlsRef: RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree();
  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const x = THREE.MathUtils.clamp(controls.target.x, -15, 15);
    const z = THREE.MathUtils.clamp(controls.target.z, -13, 12);
    if (x !== controls.target.x || z !== controls.target.z) {
      const offset = new Vector3(x - controls.target.x, 0, z - controls.target.z);
      controls.target.add(offset);
      camera.position.add(offset);
      controls.update();
    }
  });
  return null;
}

function Environment({ floor, dark, selectedRoomId, selectedStation, agents, onSelectRoom, onSelectStation }: Omit<OfficeSceneProps, "theme" | "controlsRef" | "panMode"> & { dark: boolean }) {
  const p = palette[dark ? "dark" : "light"];
  return <>
    <color attach="background" args={[dark ? "#18221b" : "#e8eee6"]} />
    <ambientLight intensity={dark ? 0.9 : 1.15} />
    <hemisphereLight args={[dark ? "#c3d4c1" : "#fbfff7", dark ? "#354338" : "#a49f88", dark ? 0.7 : 0.9]} />
    <directionalLight position={[-9, 18, 12]} intensity={dark ? 1.8 : 2.5} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-17} shadow-camera-right={17} shadow-camera-top={15} shadow-camera-bottom={-15} />
    <group visible={floor === 1}>
      <GroundFloor dark={dark} selectedRoomId={selectedRoomId} selectedStation={selectedStation} agents={agents} onSelectRoom={onSelectRoom} onSelectStation={onSelectStation} />
      <RoomLabels floor={1} dark={dark} />
    </group>
    <group visible={floor === 2}>
      <Upstairs dark={dark} selectedRoomId={selectedRoomId} onSelectRoom={onSelectRoom} />
      <RoomLabels floor={2} dark={dark} />
    </group>
    <Block position={[-0.5, floor === 1 ? 0.06 : 4.06, -0.4]} scale={[0.1, 0.03, 0.1]} color={p.trim} castShadow={false} receiveShadow={false} />
  </>;
}

export function OfficeScene({ floor, selectedRoomId, selectedStation, agents, theme, panMode, controlsRef, onSelectRoom, onSelectStation, reducedMotion = false }: OfficeSceneProps & { reducedMotion?: boolean }) {
  return <Canvas
    shadows
    dpr={[1, 1.35]}
    camera={{ position: [17, 18, 21], fov: 38, near: 0.1, far: 220, up: [0, 1, 0] }}
    gl={{ antialias: true, powerPreference: "low-power", alpha: false }}
    aria-label={`Interactive isometric 3D office, floor ${floor}`}
    tabIndex={0}
  >
    <AdaptiveDpr />
    <AdaptiveEvents />
    <Environment floor={floor} dark={theme === "dark"} selectedRoomId={selectedRoomId} selectedStation={selectedStation} agents={agents} onSelectRoom={onSelectRoom} onSelectStation={onSelectStation} />
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0, 0, 0]}
      enableDamping
      dampingFactor={0.08}
      minDistance={18}
      maxDistance={96}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2.15}
      screenSpacePanning={false}
      mouseButtons={{ LEFT: panMode ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: panMode ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN }}
      touches={{ ONE: panMode ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
    />
    <FloorCamera floor={floor} controlsRef={controlsRef} reducedMotion={reducedMotion} />
    <PanBounds controlsRef={controlsRef} />
    <KeyboardPan controlsRef={controlsRef} />
  </Canvas>;
}
