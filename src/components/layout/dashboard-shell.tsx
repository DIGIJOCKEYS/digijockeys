"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { MotionConfig } from "motion/react";
import { ChevronRight, Menu, ShieldCheck, X } from "lucide-react";
import { navigationGroups, primaryNavigation, getNavigationItem } from "@/config/navigation";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { SignOutButton } from "@/components/layout/sign-out-button";
import styles from "./dashboard-shell.module.css";

function Sidebar({ onNavigate, userEmail }: { onNavigate: () => void; userEmail: string | null }) {
  const pathname = usePathname();

  return (
    <>
      <div className={styles.brandRow}>
        <Link className={styles.brand} href="/overview" onClick={onNavigate}>
          <span className={styles.brandMark}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mark.png" alt="" aria-hidden="true" />
          </span>
          <span className={styles.brandCopy}>
            <span className={styles.brandName}>DigiJockeys</span>
            <span className={styles.brandCaption}>AI Operations Center</span>
          </span>
        </Link>
        <button className={styles.closeSidebarButton} type="button" aria-label="Close navigation" onClick={onNavigate}>
          <X aria-hidden="true" size={18} />
        </button>
      </div>

      <nav className={styles.navigation} aria-label="Primary navigation">
        {navigationGroups.map((group) => {
          const items = primaryNavigation.filter((item) => item.group === group);
          return (
            <div className={styles.navigationGroup} key={group}>
              <p className={styles.groupLabel}>{group}</p>
              <ul className={styles.navigationList}>
                {items.map(({ href, label, icon: Icon }) => {
                  const active = pathname === href || (href !== "/overview" && pathname.startsWith(`${href}/`));
                  return (
                    <li key={href}>
                      <Link
                        className={`${styles.navigationLink} ${active ? styles.navigationLinkActive : ""}`}
                        href={href}
                        aria-current={active ? "page" : undefined}
                        onClick={onNavigate}
                      >
                        <Icon className={styles.navigationIcon} aria-hidden="true" size={18} strokeWidth={1.8} />
                        <span>{label}</span>
                        {active && <span className={styles.activeIndicator} aria-hidden="true" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className={styles.sidebarBottom}>
        <div className={styles.readOnlyNote}>
          <span className={styles.noteIcon}><ShieldCheck aria-hidden="true" size={17} /></span>
          <div>
            <p className={styles.noteTitle}>Read-only by design</p>
            <p className={styles.noteCopy}>Monitored services cannot be changed here.</p>
          </div>
        </div>
        <SignOutButton email={userEmail} />
        <p className={styles.sidebarFooter}>DIGI JOCKEYS OFFICE <span>·</span> 2026</p>
      </div>
    </>
  );
}

export type SourceStatusSummary = {
  label: string;
  ariaLabel: string;
  state: "connected" | "partial" | "disconnected";
};

const defaultSourceStatus: SourceStatusSummary = {
  label: "Sources not connected",
  ariaLabel: "Monitoring sources not connected",
  state: "disconnected",
};

export function DashboardShell({
  children,
  userEmail = null,
  sourceStatus = defaultSourceStatus,
}: Readonly<{
  children: ReactNode;
  userEmail?: string | null;
  sourceStatus?: SourceStatusSummary;
}>) {
  const pathname = usePathname();
  const page = getNavigationItem(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  const closeMenu = useCallback(() => {
    setMobileOpen(false);
    window.requestAnimationFrame(() => toggleRef.current?.focus());
  }, []);

  const toggleMenu = useCallback(() => {
    if (mobileOpen) {
      setMobileOpen(false);
      return;
    }
    setMobileOpen(true);
    window.setTimeout(() => sidebarRef.current?.focus({ preventScroll: true }), 40);
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        return;
      }
      if (event.key !== "Tab" || !sidebarRef.current) return;

      const focusable = Array.from(sidebarRef.current.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)"));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen, closeMenu]);

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <div className={styles.appShell}>
          <a className={styles.skipLink} href="#main-content">Skip to main content</a>

          {mobileOpen && <button className={styles.mobileBackdrop} type="button" aria-label="Close navigation" onClick={closeMenu} />}

          <aside
            className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ""}`}
            id="primary-sidebar"
            ref={sidebarRef}
            role={mobileOpen ? "dialog" : undefined}
            aria-modal={mobileOpen ? true : undefined}
            aria-label="Workspace navigation"
            tabIndex={mobileOpen ? -1 : undefined}
          >
            <Sidebar onNavigate={closeMenu} userEmail={userEmail} />
          </aside>

          <div className={styles.mainColumn}>
            <header className={styles.header}>
              <div className={styles.headerLeft}>
                <button
                  className={styles.menuButton}
                  type="button"
                  aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
                  aria-controls="primary-sidebar"
                  aria-expanded={mobileOpen}
                  ref={toggleRef}
                  onClick={toggleMenu}
                >
                  {mobileOpen ? <X aria-hidden="true" size={20} /> : <Menu aria-hidden="true" size={20} />}
                </button>
                <div className={styles.breadcrumbs} aria-label="Breadcrumb">
                  <span>Operations</span>
                  <ChevronRight aria-hidden="true" size={14} />
                  <span className={styles.currentBreadcrumb}>{page?.label ?? "Overview"}</span>
                </div>
              </div>

              <div className={styles.headerActions}>
                <div
                className={styles.connectionBadge}
                role="status"
                aria-label={sourceStatus.ariaLabel}
                data-state={sourceStatus.state}
              >
                <span className={styles.connectionDot} aria-hidden="true" />
                <span>{sourceStatus.label}</span>
              </div>
                <span className={styles.headerDivider} aria-hidden="true" />
                <ThemeSwitcher />
              </div>
            </header>

            <main className={styles.mainContent} id="main-content" tabIndex={-1}>
              {children}
            </main>
          </div>
        </div>
      </MotionConfig>
    </ThemeProvider>
  );
}
