/**
 * Shapes the 3D office renders.
 *
 * Ported from the reference office (yugienugraha/ruang) so the scene, layout and
 * animation code could be reused unchanged. The data feeding these shapes comes
 * from verified telemetry in this project, not from the reference's `hermes` CLI
 * shell-out — `state` is derived from real session activity and is never
 * defaulted to a busy-looking value.
 */

export type Availability = "available" | "unavailable";

export interface Source<T> {
  availability: Availability;
  data: T;
  error?: { code: string; message: string };
}

export type OfficeState =
  | "Idle"
  | "Working"
  | "Reviewing"
  | "Collaborating"
  | "Offline"
  | "Unknown";

export type OfficeRoom = "Workspace" | "Lounge";

export interface OfficeStation {
  /** Agent id: the Hermes profile name. Also the key for its folder and memory. */
  id: string;
  name: string;
  role: string;
  room: OfficeRoom;
  /** `desk`, `meeting-area`, or a lounge position name. */
  roomPosition: string;
  state: OfficeState;
  currentTask: string;
  recentActivity: string;
  /** One-line description shown in the speech bubble while busy. */
  activity: string;
  /** 1-based desk index. */
  seat: number;
  provenance: string;
  freshness: string;
}

export interface OfficeSummary {
  declared: number;
  active: number;
  idle: number;
  offline: number;
  unknown: number;
  gatewaysReachable: number;
  gatewaysDeclared: number;
}
