"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "@/components/theme/theme-provider";
import styles from "./theme-switcher.module.css";

const themeOptions: Array<{ mode: ThemeMode; label: string; icon: typeof Sun }> = [
  { mode: "light", label: "Light", icon: Sun },
  { mode: "dark", label: "Dark", icon: Moon },
  { mode: "system", label: "System", icon: Monitor },
];

export function ThemeSwitcher() {
  const { mode, setMode } = useTheme();
  const menuId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function closeOnOutsidePointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, []);

  function focusOption(index: number) {
    const options = rootRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]');
    if (!options?.length) return;
    options[(index + options.length) % options.length]?.focus();
  }

  function handleTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
      requestAnimationFrame(() => focusOption(event.key === "ArrowDown" ? 0 : themeOptions.length - 1));
    }
  }

  function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const options = Array.from(rootRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? []);
    const currentIndex = options.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusOption(currentIndex + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      focusOption(event.key === "Home" ? 0 : options.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  }

  const selected = themeOptions.find((option) => option.mode === mode) ?? themeOptions[2];
  const SelectedIcon = selected.icon;

  return (
    <div className={styles.switcher} ref={rootRef}>
      <button
        className={styles.trigger}
        ref={triggerRef}
        type="button"
        aria-label={`Color theme: ${selected.label}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((open) => !open)}
        onKeyDown={handleTriggerKeyDown}
      >
        <SelectedIcon aria-hidden="true" size={16} strokeWidth={1.8} />
        <span>{selected.label}</span>
        <ChevronDown className={styles.chevron} aria-hidden="true" size={14} />
      </button>
      {isOpen && (
        <div className={styles.menu} id={menuId} role="menu" aria-label="Color theme" onKeyDown={handleMenuKeyDown}>
          {themeOptions.map(({ mode: optionMode, label, icon: Icon }) => (
            <button
              className={styles.option}
              key={optionMode}
              type="button"
              role="menuitemradio"
              aria-checked={mode === optionMode}
              onClick={() => {
                setMode(optionMode);
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
            >
              <Icon aria-hidden="true" size={16} strokeWidth={1.8} />
              <span>{label}</span>
              {mode === optionMode && <Check className={styles.check} aria-hidden="true" size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
