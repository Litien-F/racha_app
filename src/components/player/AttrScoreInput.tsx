"use client";

import { INITIAL_ATTR_MAX, INITIAL_ATTR_MIN, stepInitialPlayerAttr } from "@/domain/player";
import styles from "./PlayersPanel.module.css";

export function AttrScoreInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const atMin = value <= INITIAL_ATTR_MIN;
  const atMax = value >= INITIAL_ATTR_MAX;

  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className={styles.attrBox}>
        <button
          type="button"
          className={styles.attrStep}
          aria-label={`Diminuir ${label}`}
          disabled={atMin}
          onClick={() => onChange(stepInitialPlayerAttr(value, -1))}
        >
          −
        </button>
        <output id={id} className={styles.voteValue} aria-label={label}>
          {value}
        </output>
        <button
          type="button"
          className={styles.attrStep}
          aria-label={`Aumentar ${label}`}
          disabled={atMax}
          onClick={() => onChange(stepInitialPlayerAttr(value, 1))}
        >
          +
        </button>
      </div>
    </div>
  );
}
