"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Component, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode, RefObject } from "react";
import { Activity, AlertCircle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, AudioLines, Box, Building2, CalendarClock, Camera, Check, ChevronRight, CircleHelp, ClipboardList, Clock, Files, Layers2, Menu, Minus, Monitor, Move, Plus, RotateCcw, Users, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { allNavigationItems } from "@/config/navigation";
import { officeRoomById, roomsByFloor, workstationPositions } from "@/components/virtual-office/rooms";
import { OfficePlan2D } from "@/components/virtual-office/office-plan-2d";
import type { OfficeFloor, OfficeRoom, OfficeRoomId } from "@/types/virtual-office";
import type { OfficeAgentState, OfficeState } from "@/lib/monitoring/view-model";
import styles from "./virtual-office.module.css";

type SceneProps = {
  floor: OfficeFloor;
  selectedRoomId: OfficeRoomId;
  selectedStation: number | null;
  agents: OfficeAgentState[];
  theme: "light" | "dark";
  reducedMotion: boolean;
  panMode: boolean;
  controlsRef: RefObject<OrbitControlsImpl | null>;
  onSelectRoom: (roomId: OfficeRoomId) => void;
  onSelectStation: (station: number) => void;
};

const OfficeSceneCanvas = dynamic<SceneProps>(
  () => import("./scene/office-scene").then((module) => module.OfficeScene),
  { ssr: false, loading: () => <div className={styles.sceneLoading} role="status"><span className={styles.loadingMark} />Preparing the 3D office</div> },
);

class SceneErrorBoundary extends Component<{ onError: () => void; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.hasError ? null : this.props.children; }
}

function detectWebGL() {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch { return false; }
}

let cachedWebglSnapshot: boolean | null = null;
const webglSubscribers = new Set<() => void>();
const noSubscription = () => () => {};
const OFFICE_VIEW_EVENT = "digi-jockeys-office-view-change";
function subscribeToWebGL(notify: () => void) { webglSubscribers.add(notify); return () => webglSubscribers.delete(notify); }
function getWebGLSnapshot() { cachedWebglSnapshot ??= detectWebGL(); return cachedWebglSnapshot; }
function subscribeToOfficeView(notify: () => void) {
  window.addEventListener(OFFICE_VIEW_EVENT, notify);
  window.addEventListener("storage", notify);
  return () => { window.removeEventListener(OFFICE_VIEW_EVENT, notify); window.removeEventListener("storage", notify); };
}
function getOfficeViewSnapshot(): "2d" | "3d" | null {
  try {
    const stored = window.localStorage.getItem("digi-jockeys-office-view");
    return stored === "3d" || stored === "2d" ? stored : null;
  } catch { return null; }
}
function storeOfficeView(view: "2d" | "3d") {
  try { window.localStorage.setItem("digi-jockeys-office-view", view); } catch { /* view still changes for this session */ }
  window.dispatchEvent(new Event(OFFICE_VIEW_EVENT));
}
function useMediaQuery(query: string) {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener("change", notify);
    return () => media.removeEventListener("change", notify);
  }, [query]);
  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query]);
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
function getLowPowerSnapshot() {
  return (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)
    || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
}
function subscribeToTheme(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
function getThemeSnapshot(): "light" | "dark" { return document.documentElement.dataset.theme === "dark" ? "dark" : "light"; }
function isEditable(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

type PanelTab = "Crew" | "Stats" | "Activity";

const STATUS_LABEL: Record<OfficeAgentState["status"], string> = {
  working: "Working",
  reviewing: "Reviewing",
  collaborating: "Collaborating",
  idle: "Idle",
  offline: "Offline",
  unknown: "Unknown",
};

const STATUS_TONE: Record<OfficeAgentState["status"], string> = {
  working: styles.toneActive,
  collaborating: styles.toneActive,
  reviewing: styles.toneActive,
  idle: styles.toneIdle,
  offline: styles.toneOffline,
  unknown: styles.toneUnknown,
};

function relativeTime(value: string | null): string | null {
  if (!value) return null;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return null;
  const seconds = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h ago`;
  return `${Math.round(seconds / 86400)}d ago`;
}

function formatScheduleTime(value: string | null): string | null {
  if (!value) return null;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
}

function EmptyValue({ label = "Not available" }: { label?: string }) {
  return <span className={styles.unavailableValue}>{label}</span>;
}

function AgentDetail({ agent, stationNumber }: { agent: OfficeAgentState; stationNumber: number | null }) {
  return <section className={styles.detailCard} aria-labelledby="selected-detail-title">
    <div className={styles.detailHeading}><Monitor aria-hidden="true" size={15} /><span>SELECTED DESK</span></div>
    <h3 id="selected-detail-title">{agent.name}</h3>
    <p className={styles.detailPurpose}>
      <span className={`${styles.statusBadge} ${STATUS_TONE[agent.status]}`}>{STATUS_LABEL[agent.status]}</span>
      {stationNumber !== null && <span className={styles.detailMeta}>Desk {String(stationNumber).padStart(2, "0")}</span>}
    </p>
    <dl className={styles.detailList}>
      <div><dt>Profile</dt><dd>{agent.profile}</dd></div>
      <div><dt>Registered</dt><dd>{agent.registered ? "Yes" : "No"}</dd></div>
      <div><dt>Model</dt><dd>{agent.model ?? <EmptyValue />}</dd></div>
      <div><dt>Current task</dt><dd>{agent.currentTask ?? <EmptyValue label="No task reported" />}</dd></div>
      <div><dt>Last activity</dt><dd>{relativeTime(agent.lastActivity) ?? <EmptyValue label="Never reported" />}</dd></div>
    </dl>
    <p className={styles.detailSource}><span className={styles.statusDot} /> Reported by the Hermes collector</p>
  </section>;
}

function RoomDetail({ room }: { room: OfficeRoom }) {
  return <section className={styles.detailCard} aria-labelledby="selected-detail-title">
    <div className={styles.detailHeading}><Building2 aria-hidden="true" size={15} /><span>SELECTED AREA</span></div>
    <h3 id="selected-detail-title">{room.name}</h3>
    <p className={styles.detailPurpose}>{room.purpose}</p>
    <p>{room.detail}</p>
  </section>;
}

function DeskDetail({ stationNumber, deskCount }: { stationNumber: number; deskCount: number }) {
  return <section className={styles.detailCard} aria-labelledby="selected-detail-title">
    <div className={styles.detailHeading}><Monitor aria-hidden="true" size={15} /><span>SELECTED DESK</span></div>
    <h3 id="selected-detail-title">Workstation {String(stationNumber).padStart(2, "0")}</h3>
    <p className={styles.detailPurpose}>Empty desk</p>
    <p>No agent is seated here. The collector reported {deskCount} desks and fewer agents than desks.</p>
  </section>;
}

function OfficePanel({ tab, onTab, floor, selectedRoomId, room, stationNumber, office, onSelectRoom, onSelectStation, onClose }: {
  tab: PanelTab; onTab: (tab: PanelTab) => void; floor: OfficeFloor; selectedRoomId: OfficeRoomId;
  room: OfficeRoom; stationNumber: number | null; office: OfficeState | null;
  onSelectRoom: (roomId: OfficeRoomId) => void; onSelectStation: (station: number) => void; onClose: () => void;
}) {
  const tabNames = ["Crew", "Stats", "Activity"] as const;
  const moveTab = (event: ReactKeyboardEvent<HTMLButtonElement>, current: PanelTab) => {
    const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const currentIndex = tabNames.indexOf(current);
    const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? tabNames.length - 1 : (currentIndex + direction + tabNames.length) % tabNames.length;
    if (event.key !== "Home" && event.key !== "End" && direction === 0) return;
    event.preventDefault();
    onTab(tabNames[nextIndex]);
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus();
  };

  const selectedAgent = stationNumber === null ? null : office?.agents.find((agent) => agent.station === stationNumber) ?? null;

  return <motion.aside className={styles.infoPanel} id="office-info-panel" aria-label="Office information panel" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 14 }} transition={{ duration: 0.18 }}>
    <header className={styles.panelHeader}>
      <div><span className={styles.panelEyebrow}>OFFICE PANEL</span><h2>Operations snapshot</h2></div>
      <button className={styles.iconButton} type="button" onClick={onClose} aria-label="Close office panel"><X aria-hidden="true" size={17} /></button>
    </header>
    <div className={styles.panelTabs} role="tablist" aria-label="Office information">
      {tabNames.map((item) => <button key={item} role="tab" id={`office-tab-${item.toLowerCase()}`} tabIndex={tab === item ? 0 : -1} aria-selected={tab === item} aria-controls="office-panel-content" onClick={() => onTab(item)} onKeyDown={(event) => moveTab(event, item)}>{item}</button>)}
    </div>
    <div className={styles.panelContent} id="office-panel-content" role="tabpanel" aria-labelledby={`office-tab-${tab.toLowerCase()}`}>
      {tab === "Crew" && <>
        <div className={styles.crewSummary}>
          <div><Users aria-hidden="true" size={16} /><span>Registered agents</span><strong>{office ? office.agents.length : <EmptyValue />}</strong></div>
          <div><Activity aria-hidden="true" size={16} /><span>Verified active</span><strong>{office ? office.activeCount : <EmptyValue />}</strong></div>
          <div><CircleHelp aria-hidden="true" size={16} /><span>Idle or offline</span><strong>{office ? office.idleCount + office.unknownCount : <EmptyValue />}</strong></div>
        </div>

        <div className={styles.panelSectionLabel}>CREW <span>{office ? `${office.agents.length} reported` : "unavailable"}</span></div>
        {office && office.agents.length > 0
          ? <div className={styles.stationRows}>{office.agents.map((agent) => <button type="button" key={agent.id} aria-pressed={stationNumber === agent.station && agent.station !== null} className={stationNumber === agent.station && agent.station !== null ? styles.stationRowSelected : ""} onClick={() => agent.station !== null && onSelectStation(agent.station)} disabled={agent.station === null}><span className={styles.stationGlyph}><Monitor aria-hidden="true" size={16} /></span><span><strong>{agent.name}</strong><small>{STATUS_LABEL[agent.status]} · {agent.station === null ? "no free desk" : `Desk ${String(agent.station).padStart(2, "0")}`}</small></span><ChevronRight aria-hidden="true" size={14} /></button>)}</div>
          : <p className={styles.panelNotice}><AlertCircle aria-hidden="true" size={15} /> {office ? "The collector reported no agents." : "The Hermes collector has not reported yet."}</p>}

        <div className={styles.panelSectionLabel}>ROOMS · FLOOR {floor}</div>
        <div className={styles.roomRows}>{roomsByFloor[floor].map((item) => <button type="button" key={item.id} aria-pressed={selectedRoomId === item.id && stationNumber === null} className={selectedRoomId === item.id && stationNumber === null ? styles.roomRowSelected : ""} onClick={() => onSelectRoom(item.id)}><Building2 aria-hidden="true" size={14} /><span>{item.name}</span><ChevronRight aria-hidden="true" size={13} /></button>)}</div>
      </>}

      {tab === "Stats" && <>
        <div className={styles.panelSectionLabel}>SOURCE SUMMARY</div>
        <div className={styles.statsRows}>
          <div><span>Agents reported<small>Hermes profiles</small></span><strong>{office ? office.agents.length : <EmptyValue />}</strong></div>
          <div><span>Active<small>Verified telemetry</small></span><strong>{office ? office.activeCount : <EmptyValue />}</strong></div>
          <div><span>Idle<small>Verified telemetry</small></span><strong>{office ? office.idleCount : <EmptyValue />}</strong></div>
          <div><span>Offline or unknown<small>Verified telemetry</small></span><strong>{office ? office.unknownCount : <EmptyValue />}</strong></div>
          <div><span>Gateway<small>Hermes gateway</small></span><strong>{office?.gateway ? office.gateway.health : <EmptyValue />}</strong></div>
          <div><span>Scheduled jobs<small>Schedule source</small></span><strong>{office?.schedules ? office.schedules.length : <EmptyValue />}</strong></div>
        </div>
        {!office && <p className={styles.panelNotice}><AlertCircle aria-hidden="true" size={15} /> Stats appear after the Hermes collector reports.</p>}
      </>}

      {tab === "Activity" && (office?.agents.some((agent) => agent.lastActivity)
        ? <div className={styles.activityRows}>{office.agents
            .filter((agent) => agent.lastActivity)
            .sort((a, b) => Date.parse(b.lastActivity as string) - Date.parse(a.lastActivity as string))
            .map((agent) => <div key={agent.id}><span className={`${styles.statusBadge} ${STATUS_TONE[agent.status]}`}>{STATUS_LABEL[agent.status]}</span><span><strong>{agent.name}</strong><small>{relativeTime(agent.lastActivity)}</small></span></div>)}</div>
        : <div className={styles.panelEmpty}>
            <span className={styles.emptyIcon}><Activity aria-hidden="true" size={20} /></span>
            <h3>No activity reported</h3>
            <p>{office ? "No agent has a reported activity timestamp." : "The collector has not reported yet."}</p>
            <Link href="/activity">Open Activity <ArrowRight aria-hidden="true" size={14} /></Link>
          </div>)}

      {selectedAgent ? <AgentDetail agent={selectedAgent} stationNumber={stationNumber} />
        : stationNumber !== null ? <DeskDetail stationNumber={stationNumber} deskCount={workstationPositions.length} />
        : <RoomDetail room={room} />}
    </div>
  </motion.aside>;
}

function NavDrawer({ onClose, drawerRef }: { onClose: () => void; drawerRef: RefObject<HTMLElement | null> }) {
  return <>
    <button type="button" className={styles.drawerBackdrop} aria-label="Close office menu" onClick={onClose} />
    <motion.aside className={styles.navDrawer} id="office-nav-drawer" role="dialog" aria-modal="true" aria-label="Office navigation" tabIndex={-1} ref={drawerRef} initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ duration: 0.2 }}>
      <div className={styles.drawerHeader}><span className={styles.drawerBrand}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mark.png" alt="" aria-hidden="true" />
            DigiJockeys
          </span><button className={styles.iconButton} type="button" onClick={onClose} aria-label="Close office menu"><X aria-hidden="true" size={17} /></button></div>
      <p className={styles.panelEyebrow}>AI OPERATIONS CENTER</p>
      <nav className={styles.drawerLinks} aria-label="Dashboard pages">{allNavigationItems().map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={onClose}><Icon aria-hidden="true" size={17} /><span>{label}</span>{href === "/virtual-office" && <Check aria-hidden="true" size={14} />}</Link>)}</nav>
      <div className={styles.drawerReadOnly}><AlertCircle aria-hidden="true" size={16} /><span>Read-only office view<br /><small>Monitored services cannot be changed here.</small></span></div>
    </motion.aside>
  </>;
}

function StatusChip({ label, value, href, icon: Icon, tone }: { label: string; value: string; href?: string; icon: LucideIcon; tone?: string }) {
  const body = <><Icon aria-hidden="true" size={14} /><span>{label}</span><strong className={tone}>{value}</strong></>;
  return href ? <Link className={styles.hudChip} href={href}>{body}</Link> : <div className={styles.hudChip}>{body}</div>;
}

export function VirtualOfficePage({ office, signedOut, dataUnavailable }: { office: OfficeState | null; signedOut: boolean; dataUnavailable: boolean }) {
  const prefersReducedMotion = useReducedMotion();
  const [floor, setFloor] = useState<OfficeFloor>(1);
  const [selectedByFloor, setSelectedByFloor] = useState<Record<OfficeFloor, OfficeRoomId>>({ 1: "workspace", 2: "dormitory" });
  const [selectedStation, setSelectedStation] = useState<number | null>(null);
  const [viewPreference, setViewPreference] = useState<"3d" | "2d" | null>(null);
  const storedView = useSyncExternalStore(subscribeToOfficeView, getOfficeViewSnapshot, () => null);
  const [panelTab, setPanelTab] = useState<PanelTab>("Crew");
  const [panelOpen, setPanelOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [panMode, setPanMode] = useState(false);
  const webglAvailable = useSyncExternalStore(subscribeToWebGL, getWebGLSnapshot, () => null);
  const lowPowerDevice = useSyncExternalStore(noSubscription, getLowPowerSnapshot, () => false);
  const compactScreen = useMediaQuery("(max-width: 640px)");
  const theme: "light" | "dark" = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, () => "light");
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const panelButtonRef = useRef<HTMLButtonElement>(null);
  const drawerWasOpen = useRef(false);
  const requestedView = viewPreference ?? storedView ?? (webglAvailable && !prefersReducedMotion && !lowPowerDevice && !compactScreen ? "3d" : "2d");
  const currentRoomId = selectedByFloor[floor];
  const room = officeRoomById[currentRoomId];
  const canUse3d = webglAvailable === true;
  const view = canUse3d ? requestedView : "2d";
  const agents = office?.agents ?? [];
  const seated = agents.filter((agent) => agent.station !== null);
  const fallbackReason = webglAvailable === false ? "WebGL is unavailable, so the accessible 2D plan is active." : prefersReducedMotion ? "Reduced motion is enabled; the 2D plan is selected by default. You can switch to 3D when needed." : lowPowerDevice || compactScreen ? "The 2D plan is selected by default for this device. The 3D view remains available." : "";

  const nextSchedule = office?.schedules?.find((job) => job.enabled) ?? null;

  const chooseView = useCallback((next: "2d" | "3d") => { setViewPreference(next); storeOfficeView(next); }, []);
  const selectRoom = useCallback((roomId: OfficeRoomId) => {
    setSelectedByFloor((previous) => ({ ...previous, [floor]: roomId }));
    setSelectedStation(null);
  }, [floor]);
  const selectStation = useCallback((station: number) => {
    setFloor(1);
    setSelectedByFloor((previous) => ({ ...previous, 1: "workspace" }));
    setSelectedStation(station);
    setPanelTab("Crew");
  }, []);
  const changeFloor = useCallback((next: OfficeFloor) => {
    setFloor(next);
    setSelectedStation(null);
  }, []);
  const use2dFallback = useCallback(() => {
    cachedWebglSnapshot = false;
    webglSubscribers.forEach((notify) => notify());
    chooseView("2d");
  }, [chooseView]);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  useEffect(() => {
    if (drawerOpen) {
      drawerWasOpen.current = true;
      drawerRef.current?.focus({ preventScroll: true });
    } else if (drawerWasOpen.current) {
      drawerWasOpen.current = false;
      menuButtonRef.current?.focus({ preventScroll: true });
    }
  }, [drawerOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditable(event.target)) return;
      if (event.key === "Escape") {
        if (drawerOpen) { closeDrawer(); return; }
        if (panelOpen) { setPanelOpen(false); window.requestAnimationFrame(() => panelButtonRef.current?.focus()); return; }
      }
      if (drawerOpen && event.key === "Tab") {
        const focusable = Array.from(drawerRef.current?.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)") ?? []);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!drawerRef.current?.contains(document.activeElement) || (event.shiftKey && document.activeElement === first)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
        return;
      }
      if (event.key.toLowerCase() === "m") { if (drawerOpen) closeDrawer(); else setDrawerOpen(true); return; }
      if (event.key === "PageUp") { event.preventDefault(); changeFloor(2); }
      if (event.key === "PageDown") { event.preventDefault(); changeFloor(1); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [changeFloor, closeDrawer, drawerOpen, panelOpen]);

  const resetView = () => {
    setFloor(1);
    setSelectedByFloor((previous) => ({ ...previous, 1: "workspace" }));
    setSelectedStation(null);
    controlsRef.current?.reset();
  };

  const gatewayTone = office?.gateway?.health === "healthy" ? styles.toneActive : office?.gateway?.health === "degraded" ? styles.toneIdle : office?.gateway ? styles.toneOffline : undefined;

  return <motion.section className={styles.page} aria-labelledby="virtual-office-title" initial={prefersReducedMotion ? false : { opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
    <header className={styles.pageHeader}>
      <div className={styles.titleBlock}>
        <div className={styles.eyebrow}><span className={styles.eyebrowMark} /> DIGITAL WORKSPACE</div>
        <h1 id="virtual-office-title">Virtual Office</h1>
        <p>A read-only spatial view of the operations center.</p>
      </div>
      <div className={styles.headerStatus}>
        <span className={`${styles.statusDot} ${office ? "" : styles.statusDotMuted}`} /> Monitoring sources <strong>{office ? "Connected" : signedOut ? "Sign-in required" : "Unavailable"}</strong>
      </div>
    </header>

    <div className={styles.hud} aria-label="Monitoring summary">
      <StatusChip label="Crew" value={office ? String(office.agents.length) : "—"} icon={Users} href="/agents" />
      <StatusChip label="Active" value={office ? String(office.activeCount) : "—"} icon={Activity} href="/agents" tone={office && office.activeCount > 0 ? styles.toneActive : undefined} />
      <StatusChip label="Hermes gateway" value={office?.gateway ? office.gateway.health : "—"} icon={AudioLines} href="/agents" tone={gatewayTone} />
      <StatusChip label="Seated" value={office ? `${seated.length}/${office.deskCount}` : "—"} icon={Monitor} />
      <StatusChip label="Next schedule" value={nextSchedule ? (formatScheduleTime(nextSchedule.nextRunAt) ?? nextSchedule.schedule) : office?.schedules ? "None" : "—"} icon={CalendarClock} href="/schedules" />
      {!office && <span className={styles.hudWarning}><AlertCircle aria-hidden="true" size={14} /> {signedOut ? "Sign in to load data" : dataUnavailable ? "Collector has not reported" : "Sources unavailable"}</span>}
    </div>

    <section className={styles.officeCard} aria-label="Interactive virtual office">
      <div className={styles.toolbar}>
        <div className={styles.toolbarPrimary}>
          <button className={styles.iconButton} ref={menuButtonRef} type="button" aria-label="Open office navigation" aria-expanded={drawerOpen} aria-controls="office-nav-drawer" onClick={() => setDrawerOpen(true)}><Menu aria-hidden="true" size={18} /></button>
          <div className={styles.floorControl} role="group" aria-label="Office floor">
            {([1, 2] as const).map((value) => <button type="button" key={value} aria-pressed={floor === value} className={floor === value ? styles.floorActive : ""} onClick={() => changeFloor(value)}>{value === 1 ? "Floor 1" : "Floor 2"}</button>)}
          </div>
          <span className={styles.floorHint}>PgUp / PgDn</span>
        </div>
        <div className={styles.toolbarActions}>
          <div className={styles.viewSwitch} role="group" aria-label="Office view">
            <button type="button" className={view === "3d" ? styles.viewActive : ""} aria-pressed={view === "3d"} disabled={!canUse3d} onClick={() => chooseView("3d")}><Box aria-hidden="true" size={15} />3D</button>
            <button type="button" className={view === "2d" ? styles.viewActive : ""} aria-pressed={view === "2d"} onClick={() => chooseView("2d")}><Layers2 aria-hidden="true" size={15} />2D</button>
          </div>
          {view === "3d" && canUse3d && <>
            <button className={`${styles.iconButton} ${panMode ? styles.controlActive : ""}`} type="button" aria-label={panMode ? "Turn pan mode off" : "Turn pan mode on"} aria-pressed={panMode} title="Pan mode" onClick={() => setPanMode((active) => !active)}><Move aria-hidden="true" size={16} /></button>
            <button className={styles.iconButton} type="button" title="Zoom in" aria-label="Zoom in" onClick={() => { controlsRef.current?.dollyIn(1.2); controlsRef.current?.update(); }}><Plus aria-hidden="true" size={16} /></button>
            <button className={styles.iconButton} type="button" title="Zoom out" aria-label="Zoom out" onClick={() => { controlsRef.current?.dollyOut(1.2); controlsRef.current?.update(); }}><Minus aria-hidden="true" size={16} /></button>
            <button className={styles.iconButton} type="button" title="Reset view" aria-label="Reset view" onClick={resetView}><RotateCcw aria-hidden="true" size={16} /></button>
          </>}
          <button className={`${styles.panelToggle} ${panelOpen ? styles.panelToggleActive : ""}`} ref={panelButtonRef} type="button" aria-expanded={panelOpen} aria-controls="office-info-panel" onClick={() => setPanelOpen((open) => !open)}><Users aria-hidden="true" size={15} /><span>Panel</span></button>
        </div>
      </div>

      <div className={styles.sceneWrap}>
        <div className={`${styles.sceneViewport} ${view === "2d" ? styles.sceneViewport2d : ""}`} role="group" aria-label={`Interactive floor ${floor} office, ${view} view`}>
          {view === "3d" && canUse3d ? <SceneErrorBoundary onError={use2dFallback}><OfficeSceneCanvas floor={floor} selectedRoomId={currentRoomId} selectedStation={selectedStation} agents={agents} theme={theme} reducedMotion={prefersReducedMotion ?? false} panMode={panMode} controlsRef={controlsRef} onSelectRoom={selectRoom} onSelectStation={selectStation} /></SceneErrorBoundary>
            : <OfficePlan2D floor={floor} selectedRoomId={currentRoomId} selectedStation={selectedStation} agents={agents} onSelectRoom={selectRoom} onSelectStation={selectStation} />}
          <div className={styles.sceneTopLabel}><span className={styles.floorMark} aria-hidden="true" />FLOOR {floor} <span>·</span> {floor === 1 ? "MAIN OFFICE" : "RESTING FLOOR"}</div>
          <div className={styles.sceneSelection} aria-live="polite">
            <span className={styles.selectionIcon}>{selectedStation === null ? <Building2 aria-hidden="true" size={17} /> : <Monitor aria-hidden="true" size={17} />}</span>
            <span><small>SELECTED</small><strong>{selectedStation === null ? room.name : (agents.find((agent) => agent.station === selectedStation)?.name ?? `Empty desk ${String(selectedStation).padStart(2, "0")}`)}</strong></span>
            <button type="button" onClick={() => setPanelOpen(true)}>Details <ChevronRight aria-hidden="true" size={13} /></button>
          </div>
          <div className={styles.floorArrows} aria-label="Change office floor">
            <button type="button" aria-label="Previous floor" disabled={floor === 1} onClick={() => changeFloor(1)}><ArrowDown aria-hidden="true" size={15} /></button>
            <span>{floor} / 2</span>
            <button type="button" aria-label="Next floor" disabled={floor === 2} onClick={() => changeFloor(2)}><ArrowUp aria-hidden="true" size={15} /></button>
          </div>
          {view === "3d" && canUse3d && <p className={styles.cameraHint}><Camera aria-hidden="true" size={13} /> Drag to orbit <span>·</span> right-drag or two fingers to pan <span>·</span> scroll to zoom</p>}
          {panelOpen && <OfficePanel tab={panelTab} onTab={setPanelTab} floor={floor} selectedRoomId={currentRoomId} room={room} stationNumber={selectedStation} office={office} onSelectRoom={selectRoom} onSelectStation={selectStation} onClose={() => { setPanelOpen(false); panelButtonRef.current?.focus(); }} />}
        </div>
      </div>
      {fallbackReason && <p className={styles.fallbackNote} role="status"><Monitor aria-hidden="true" size={14} />{fallbackReason}</p>}
    </section>

    <div className={styles.bottomLinks} aria-label="Office related pages">
      <span><Clock aria-hidden="true" size={14} /> {office ? `Last reported ${relativeTime(office.gateway?.observedAt ?? null) ?? "just now"}` : "Waiting for the collector"}</span>
      <Link href="/tasks"><ClipboardList aria-hidden="true" size={14} /> Tasks</Link>
      <Link href="/schedules"><CalendarClock aria-hidden="true" size={14} /> Schedules</Link>
      <Link href="/usage-costs"><Files aria-hidden="true" size={14} /> Usage &amp; costs</Link>
      <span className={styles.shortcutHint}><ArrowLeft aria-hidden="true" size={12} /><ArrowRight aria-hidden="true" size={12} /> M menu <span>·</span> Esc close</span>
    </div>

    {drawerOpen && <NavDrawer onClose={closeDrawer} drawerRef={drawerRef} />}
  </motion.section>;
}
