export type OfficeFloor = 1 | 2;

export type OfficeRoomId =
  | "workspace"
  | "meeting"
  | "operations"
  | "infrastructure"
  | "pantry"
  | "lounge"
  | "game"
  | "dormitory"
  | "upstairs-lounge"
  | "bathroom"
  | "balcony";

export type OfficeRoom = {
  id: OfficeRoomId;
  name: string;
  purpose: string;
  detail: string;
  floor: OfficeFloor;
  /** Room center in shared plan and 3D world coordinates. */
  x: number;
  z: number;
  width: number;
  depth: number;
  accent: "--accent" | "--warning-text" | "--success" | "--text-muted" | "--accent-strong";
};

/** Future-facing only: no records are created until a verified source provides them. */
export type OfficeAgent = {
  id: string;
  name: string;
  state: "Working" | "Reviewing" | "Collaborating" | "Idle" | "Unknown";
  currentTask?: string;
  updatedAt: string;
  source: string;
};
