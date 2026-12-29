"use client";

import { VOTE_ATTR_MAX, VOTE_ATTR_MIN, stepVoteAttr } from "@/domain/vote";
import styles from "./PlayersPanel.module.css";

export function VoteAttrStepper({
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
  const atMin = value <= VOTE_ATTR_MIN;
  const atMax = value >= VOTE_ATTR_MAX;

  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className={styles.attrBox}>
        <button
          type="button"
          className={styles.attrStep}
          aria-label={`Diminuir ${label}`}
          disabled={atMin}
          onClick={() => onChange(stepVoteAttr(value, -1))}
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
          onClick={() => onChange(stepVoteAttr(value, 1))}
        >
          +
        </button>
      </div>
    </div>
  );
}
