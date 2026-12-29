"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./OptionList.module.css";

export type OptionListItem = {
  value: string;
  label: string;
};

type ListBox = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

export function OptionList({
  id,
  label,
  value,
  options,
  onChange,
  compact,
  ariaLabel,
}: {
  id?: string;
  label?: string;
  value: string;
  options: OptionListItem[];
  onChange: (value: string) => void;
  compact?: boolean;
  ariaLabel?: string;
}) {
  const generatedId = useId();
  const listId = `${id ?? generatedId}-list`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<ListBox | null>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const selected = options.find((option) => option.value === value) ?? options[0];

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setBox(null);
      setHost(null);
      return;
    }

    setHost(triggerRef.current.closest("dialog") ?? document.body);

    function place() {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const width = Math.max(rect.width, compact ? 72 : rect.width);
      const spaceBelow = window.innerHeight - rect.bottom - 8;
      const spaceAbove = rect.top - 8;
      const estimated = Math.min(240, options.length * 48 + 12);
      const openUp = spaceBelow < estimated && spaceAbove > spaceBelow;
      const maxHeight = Math.max(120, Math.min(240, openUp ? spaceAbove : spaceBelow));
      const viewportTop = openUp ? Math.max(8, rect.top - Math.min(estimated, maxHeight) - 4) : rect.bottom + 4;
      const viewportLeft = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
      const dialog = trigger.closest("dialog");
      if (dialog) {
        const dialogRect = dialog.getBoundingClientRect();
        setBox({
          top: viewportTop - dialogRect.top + dialog.scrollTop,
          left: viewportLeft - dialogRect.left + dialog.scrollLeft,
          width,
          maxHeight,
        });
        return;
      }
      setBox({ top: viewportTop, left: viewportLeft, width, maxHeight });
    }

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [compact, open, options.length]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || listRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`${styles.root} ${compact ? styles.compact : ""}`}>
      {label ? (
        <label className={styles.label} htmlFor={id ?? generatedId}>
          {label}
        </label>
      ) : null}
      <button
        ref={triggerRef}
        id={id ?? generatedId}
        type="button"
        className={styles.trigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel ?? label}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{selected?.label ?? value}</span>
        <span className={styles.caret} aria-hidden="true">
          ▾
        </span>
      </button>
      {open && box && host
        ? createPortal(
            <ul
              ref={listRef}
              id={listId}
              className={`${styles.list} ${compact ? styles.compactList : ""}`}
              role="listbox"
              aria-label={ariaLabel ?? label}
              style={{ top: box.top, left: box.left, width: box.width, maxHeight: box.maxHeight }}
            >
              {options.map((option) => {
                const active = option.value === value;
                return (
                  <li key={option.value} role="none">
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      className={`${styles.option} ${active ? styles.active : ""}`}
                      onClick={() => {
                        onChange(option.value);
                        setOpen(false);
                      }}
                    >
                      {option.label}
                    </button>
                  </li>
                );
              })}
            </ul>,
            host,
          )
        : null}
    </div>
  );
}
