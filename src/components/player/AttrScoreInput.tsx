"use client";

import { parsePlayerAttr } from "@/domain/player";
import styles from "./PlayersPanel.module.css";

export function AttrScoreInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className={styles.attrInput}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        enterKeyHint="next"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={() => {
          const parsed = parsePlayerAttr(value);
          if (parsed !== null) {
            onChange(String(parsed).replace(".", ","));
          }
        }}
      />
    </div>
  );
}
