import type { OfficeFloor, OfficeRoom, OfficeRoomId } from "@/types/virtual-office";

/** Shared world coordinates used by both the accessible 2D plan and the 3D scene. */
export const officeRooms = [
  { id: "workspace", name: "Main workspace", purpose: "Hot desk area", detail: "Six neutral workstations. None is linked to an agent profile.", floor: 1, x: -5.55, z: 0, width: 9.9, depth: 11.8, accent: "--accent" },
  { id: "meeting", name: "Meeting room", purpose: "Shared meeting space", detail: "A shared room with a long table, display and whiteboard. No participants are reported.", floor: 1, x: 1, z: 4, width: 3, depth: 3.8, accent: "--warning-text" },
  { id: "operations", name: "Operations", purpose: "Operations area", detail: "Monitoring desks are illustrative. Operational signals are not connected.", floor: 1, x: 1, z: -2, width: 3, depth: 3.8, accent: "--success" },
  { id: "infrastructure", name: "Infrastructure", purpose: "Infrastructure area", detail: "Server equipment is illustrative. VPS and service health are unavailable.", floor: 1, x: 4.7, z: 4, width: 4.1, depth: 3.8, accent: "--text-muted" },
  { id: "pantry", name: "Pantry", purpose: "Refreshment area", detail: "A shared pantry with a water dispenser and counter.", floor: 1, x: 8.25, z: 4, width: 2.9, depth: 3.8, accent: "--warning-text" },
  { id: "lounge", name: "Lounge", purpose: "Shared break area", detail: "A quiet common area with comfortable seating.", floor: 1, x: 6.15, z: 0, width: 6.2, depth: 3.8, accent: "--accent-strong" },
  { id: "game", name: "Game room", purpose: "Recreation area", detail: "A ping-pong table, arcade corner and carrom board. No activity is being monitored here.", floor: 1, x: 6.15, z: -4, width: 6.2, depth: 3.8, accent: "--accent" },
  { id: "dormitory", name: "Dormitory", purpose: "Resting area", detail: "Neutral beds are part of the illustrative second-floor plan; no agent is placed here.", floor: 2, x: -3.5, z: 0, width: 13.8, depth: 11.8, accent: "--accent" },
  { id: "upstairs-lounge", name: "Relaxation corner", purpose: "Shared resting area", detail: "A floor lounge with low seating and plants.", floor: 2, x: 7.2, z: 2.5, width: 6.4, depth: 6.8, accent: "--accent-strong" },
  { id: "bathroom", name: "Washroom", purpose: "Shared facilities", detail: "A small washroom area on the second floor.", floor: 2, x: 7.2, z: -3.4, width: 6.4, depth: 4.6, accent: "--text-muted" },
  { id: "balcony", name: "Balcony", purpose: "Outdoor resting area", detail: "A balcony with rattan seating, a hammock and plants.", floor: 2, x: 0, z: -7.15, width: 20.8, depth: 2.1, accent: "--success" },
] satisfies OfficeRoom[];

export const officeRoomById = Object.fromEntries(officeRooms.map((room) => [room.id, room])) as Record<OfficeRoomId, OfficeRoom>;
export const roomsByFloor: Record<OfficeFloor, OfficeRoom[]> = {
  1: officeRooms.filter((room) => room.floor === 1),
  2: officeRooms.filter((room) => room.floor === 2),
};

export const workstationPositions = [
  [-8.4, -3.7], [-5.7, -3.7], [-3, -3.7],
  [-8.4, 1.8], [-5.7, 1.8], [-3, 1.8],
] as const;

export const officeWorldBounds = { minX: -10.6, maxX: 10.6, minZ: -8.4, maxZ: 6.1 } as const;
