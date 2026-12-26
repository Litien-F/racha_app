import type { ReactNode } from "react";
import {
  PLAYER_ATTRS,
  POSITION_SHORT,
  cardTier,
  playerOverall,
  type Player,
  type PlayerAttributes,
  type PlayerPosition,
} from "@/domain/player";
import styles from "./PlayerCard.module.css";

type CardPlayer = {
  name: string;
  position: PlayerPosition;
  attributes: PlayerAttributes;
  photoUrl?: string | null;
};

const LEFT = ["attack", "defense", "strength"] as const;
const RIGHT = ["speed", "technique"] as const;
const ATTR_MAP = Object.fromEntries(PLAYER_ATTRS.map((item) => [item.key, item]));

export function PlayerCard({ player }: { player: CardPlayer }) {
  const overall = playerOverall(player.attributes);
  const tier = cardTier(overall);

  return (
    <div
      className={`${styles.card} ${styles[tier]}`}
      role="img"
      aria-label={`${player.name || "Novo jogador"}, ${player.position}, overall ${overall.toFixed(1)}`}
    >
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.ovr}>{overall.toFixed(1)}</div>
          <div className={styles.pos}>{POSITION_SHORT[player.position]}</div>
        </div>
        <div className={styles.photo}>
          {player.photoUrl ? (
            // Player photos are served by our API after sanitizing; next/image is unnecessary here.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={player.photoUrl} alt={`Foto de ${player.name}`} width={180} height={240} />
          ) : (
            <svg className={styles.placeholder} viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="20" r="11" />
              <path d="M14 56c3-13 11-19 18-19s15 6 18 19" />
            </svg>
          )}
          <div className={styles.name}>{player.name || "Novo jogador"}</div>
        </div>
        <div className={styles.attrs}>
          <div className={styles.col}>
            {LEFT.map((key) => (
              <div key={key}>
                <span>{ATTR_MAP[key].short}</span>
                <b>{player.attributes[key]}</b>
              </div>
            ))}
          </div>
          <div className={styles.col}>
            {RIGHT.map((key) => (
              <div key={key}>
                <span>{ATTR_MAP[key].short}</span>
                <b>{player.attributes[key]}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PlayerCardBox({
  player,
  dimmed,
  children,
}: {
  player: Player;
  dimmed?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={`${styles.box} ${dimmed ? styles.out : ""}`}>
      <PlayerCard player={player} />
      {children}
    </div>
  );
}
