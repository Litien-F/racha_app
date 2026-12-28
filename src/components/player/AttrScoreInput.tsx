"use client";

import {
  PLAYER_ATTR_MAX,
  PLAYER_ATTR_MIN,
  formatAttrInput,
  isAllowedAttrDraft,
  parsePlayerAttr,
  stepPlayerAttr,
} from "@/domain/player";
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
  const parsed = parsePlayerAttr(value);
  const current = parsed ?? 3;
  const atMin = parsed !== null && current <= PLAYER_ATTR_MIN;
  const atMax = parsed !== null && current >= PLAYER_ATTR_MAX;

  function commit(next: string) {
    onChange(next);
  }

  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className={styles.attrBox}>
        <button
          type="button"
          className={styles.attrStep}
          aria-label={`Diminuir ${label}`}
          disabled={atMin}
          onClick={() => commit(stepPlayerAttr(value, -1))}
        >
          −
        </button>
        <input
          id={id}
          className={styles.attrInput}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="next"
          aria-label={label}
          value={value}
          onChange={(event) => {
            const next = event.target.value;
            if (isAllowedAttrDraft(next)) {
              commit(next);
            }
          }}
          onBlur={() => {
            const next = parsePlayerAttr(value);
            if (next !== null) {
              commit(formatAttrInput(next));
              return;
            }
            commit(formatAttrInput(current));
          }}
        />
        <button
          type="button"
          className={styles.attrStep}
          aria-label={`Aumentar ${label}`}
          disabled={atMax}
          onClick={() => commit(stepPlayerAttr(value, 1))}
        >
          +
        </button>
      </div>
    </div>
  );
}
