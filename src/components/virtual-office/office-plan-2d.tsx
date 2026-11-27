"use client";

import { roomsByFloor, workstationPositions } from "@/components/virtual-office/rooms";
import type { OfficeFloor, OfficeRoomId } from "@/types/virtual-office";
import type { OfficeAgentState } from "@/lib/monitoring/view-model";
import type { CSSProperties, KeyboardEvent } from "react";
import styles from "./virtual-office.module.css";

type OfficePlan2DProps = {
  floor: OfficeFloor;
  selectedRoomId: OfficeRoomId;
  selectedStation: number | null;
  agents: OfficeAgentState[];
  onSelectRoom: (roomId: OfficeRoomId) => void;
  onSelectStation: (station: number) => void;
};

/** Status is rendered as a label as well as a colour, never colour alone. */
const STATUS_LABEL: Record<OfficeAgentState["status"], string> = {
  working: "Working",
  reviewing: "Reviewing",
  collaborating: "Collaborating",
  idle: "Idle",
  offline: "Offline",
  unknown: "Unknown",
};

function statusClass(status: OfficeAgentState["status"]) {
  if (status === "working" || status === "collaborating" || status === "reviewing") return styles.agentActive;
  if (status === "idle") return styles.agentIdle;
  if (status === "offline") return styles.agentOffline;
  return styles.agentUnknown;
}

export function OfficePlan2D({ floor, selectedRoomId, selectedStation, agents, onSelectRoom, onSelectStation }: OfficePlan2DProps) {
  const rooms = roomsByFloor[floor];
  const roomColor = (id: OfficeRoomId) => `var(${rooms.find((item) => item.id === id)?.accent ?? "--accent"})`;
  const selectable = (event: KeyboardEvent<SVGGElement>, action: () => void) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      action();
    }
  };

  return (
    <div className={styles.planFrame}>
      <svg className={styles.planSvg} viewBox="-11 -8.6 22 15.5" role="group" aria-label={`Floor ${floor} interactive top-down office plan`}>
        <defs>
          <pattern id={`walkway-${floor}`} width="0.32" height="0.32" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M 0 0 L 0 0.32" className={styles.planWalkPattern} />
          </pattern>
        </defs>
        <rect x="-10.75" y="-6.2" width="21.5" height="12.4" rx="0.22" className={styles.planShell} />
        <path d="M-0.35 -5.9 V5.8 M2.65 -5.9 V5.8 M6.75 -5.9 V5.8 M-0.45 -0.05 H2.55 M2.6 2.05 H9.8 M3 -2 H9.4" className={styles.planWall} />
        <path d="M-0.45 -0.2 H2.55 M2.6 2.15 H3.2" className={styles.planDoor} />
        <path d="M-0.55 0.1 H2.6 M2.9 -0.02 H3.12" className={styles.planWalkway} />
        {rooms.map((room) => {
          const selected = selectedRoomId === room.id && selectedStation === null;
          return (
            <g
              key={room.id}
              role="button"
              tabIndex={0}
              aria-label={`${room.name}. ${room.purpose}. Select room.`}
              aria-pressed={selected}
              className={`${styles.planRoom} ${selected ? styles.planRoomSelected : ""}`}
              onClick={() => onSelectRoom(room.id)}
              onKeyDown={(event) => selectable(event, () => onSelectRoom(room.id))}
              style={{ "--plan-room-accent": roomColor(room.id) } as CSSProperties}
            >
              <rect x={room.x - room.width / 2} y={room.z - room.depth / 2} width={room.width} height={room.depth} rx="0.12" />
            </g>
          );
        })}

        {floor === 1 && <>
          {workstationPositions.map(([x, z], index) => {
            const station = index + 1;
            const selected = selectedStation === station;
            const occupant = agents.find((agent) => agent.station === station) ?? null;
            const label = occupant
              ? `${occupant.name}. ${STATUS_LABEL[occupant.status]}. Workstation ${String(station).padStart(2, "0")}. Select desk.`
              : `Unassigned workstation ${String(station).padStart(2, "0")}`;
            return (
              <g
                key={station}
                role="button"
                tabIndex={0}
                aria-label={label}
                aria-pressed={selected}
                className={`${styles.planDesk} ${selected ? styles.planDeskSelected : ""} ${occupant ? statusClass(occupant.status) : ""}`}
                onClick={() => onSelectStation(station)}
                onKeyDown={(event) => selectable(event, () => onSelectStation(station))}
              >
                <rect x={x - 0.76} y={z - 0.42} width="1.52" height="0.84" rx="0.08" />
                <rect x={x - 0.23} y={z - 0.34} width="0.46" height="0.26" rx="0.03" className={styles.planMonitor} />
                {occupant && <>
                  <circle cx={x} cy={z + 0.5} r="0.2" className={styles.planAgentDot} />
                  {/* Plate is 2.4 world units wide — the desk pitch is 2.7, so a
                      longer name would run into its neighbour. textLength keeps
                      the label inside the plate instead of overflowing. */}
                  <rect x={x - 1.2} y={z - 1.08} width="2.4" height="0.46" rx="0.1" className={styles.planAgentPlate} />
                  <text x={x} y={z - 0.76} textAnchor="middle" textLength="2.16" lengthAdjust="spacingAndGlyphs" className={styles.planAgentName}>{occupant.name}</text>
                </>}
                <text x={x} y={z + 0.72} textAnchor="middle" className={styles.planDeskLabel}>
                  {occupant ? STATUS_LABEL[occupant.status] : `D${String(station).padStart(2, "0")}`}
                </text>
              </g>
            );
          })}
          <g className={styles.planFurniture} aria-hidden="true">
            <rect x="-0.25" y="2.8" width="2.5" height="0.68" rx="0.12" />
            {[0, 0.62, 1.24, 1.86].map((dx) => <circle key={dx} cx={-0.05 + dx} cy="2.52" r="0.13" />)}
            {[0, 0.62, 1.24, 1.86].map((dx) => <circle key={dx} cx={-0.05 + dx} cy="3.76" r="0.13" />)}
            <rect x="3.65" y="2.8" width="1.15" height="1.8" rx="0.1" />
            <rect x="7.05" y="3.15" width="1.8" height="0.32" rx="0.06" />
            <rect x="4.2" y="-0.7" width="1.55" height="0.76" rx="0.12" />
            <rect x="6.3" y="-0.5" width="1.1" height="0.45" rx="0.1" />
            <rect x="4.2" y="-4.55" width="2.9" height="0.72" rx="0.1" />
            <rect x="7.55" y="-5.35" width="1.15" height="1.8" rx="0.08" />
            <rect x="-9.9" y="-5.35" width="1.25" height="0.45" rx="0.05" />
            <rect x="-8.45" y="-5.35" width="1.25" height="0.45" rx="0.05" />
            <rect x="-7" y="-5.35" width="1.25" height="0.45" rx="0.05" />
            <rect x="-9.9" y="4.85" width="1.25" height="0.45" rx="0.05" />
            <rect x="-8.45" y="4.85" width="1.25" height="0.45" rx="0.05" />
            <rect x="-7" y="4.85" width="1.25" height="0.45" rx="0.05" />
          </g>
          <path d="M-9.8 0 H-1.2 M-9.8 2.8 H-1.2" className={styles.planAisle} />
          <text x="0.9" y="5.35" textAnchor="middle" className={styles.planRoomLabel}>MEETING TABLE</text>
          <text x="4.7" y="5.25" textAnchor="middle" className={styles.planSmallLabel}>RACKS</text>
          <text x="8.25" y="5.25" textAnchor="middle" className={styles.planSmallLabel}>GALON</text>
          <text x="6.1" y="-2.7" textAnchor="middle" className={styles.planSmallLabel}>PING-PONG</text>
        </>}

        {floor === 2 && <g className={styles.planFurniture} aria-hidden="true">
          {[[-9.4, -4.2], [-6.7, -4.2], [-4, -4.2], [-1.3, -4.2], [1.4, -4.2], [4.1, -4.2], [-9.4, 3.8], [-6.7, 3.8], [-4, 3.8], [-1.3, 3.8], [1.4, 3.8], [4.1, 3.8]].map(([x, y]) => <g key={`${x}-${y}`}><rect x={x} y={y} width="1.9" height="0.92" rx="0.12" /><rect x={x + 0.14} y={y + 0.14} width="0.35" height="0.64" rx="0.04" className={styles.planPillow} /></g>)}
          <rect x="5.15" y="-4.55" width="3.2" height="0.64" rx="0.16" />
          <circle cx="6.8" cy="-2.65" r="0.48" />
          <path d="M-3 -7.85 Q0 -6.7 3 -7.85" className={styles.planHammock} />
          <circle cx="-6.7" cy="-7.15" r="0.4" /><circle cx="6.6" cy="-7.15" r="0.4" />
        </g>}
        {rooms.map((item) => {
          const labelPoints: Partial<Record<OfficeRoomId, [number, number]>> = {
            workspace: [-10.2, -5.55], meeting: [-0.27, 2.32], operations: [-0.27, -3.58], infrastructure: [2.82, 2.32], pantry: [6.97, 2.32], lounge: [3.2, -1.55], game: [3.2, -5.55],
            dormitory: [-10.2, -5.55], "upstairs-lounge": [4.05, -0.72], bathroom: [4.05, -5.4], balcony: [-9.8, -7.88],
          };
          const [x, y] = labelPoints[item.id] ?? [item.x - item.width / 2 + 0.2, item.z - item.depth / 2 + 0.35];
          const labelWidth = Math.min(item.width - 0.42, item.name.length * 0.29);
          return <text key={item.id} x={x} y={y} textLength={labelWidth} lengthAdjust="spacingAndGlyphs" className={styles.planRoomLabel}>{item.name}</text>;
        })}
        <text x="-10.35" y="6.85" className={styles.planCompass}>N</text>
        <path d="M-10.15 6.53 v-.42 m-.13 .16 .13-.16 .13 .16" className={styles.planNorth} />
      </svg>
      <p className={styles.planCaption}>TOP-DOWN PLAN <span>·</span> FLOOR {floor}</p>
    </div>
  );
}
