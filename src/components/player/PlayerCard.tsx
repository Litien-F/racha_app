"use client";

import { useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import {
  DEFAULT_PHOTO_X,
  DEFAULT_PHOTO_Y,
  PLAYER_ATTRS,
  POSITION_SHORT,
  cardTier,
  formatCardStat,
  playerCardAttributes,
  playerCardOverall,
  type Player,
  type PlayerAttributes,
  type PlayerPosition,
  type PlayerVoteAverage,
} from "@/domain/player";
import { SkillRadar } from "@/components/player/SkillRadar";
import styles from "./PlayerCard.module.css";

type CardPlayer = {
  name: string;
  position: PlayerPosition;
  attributes: PlayerAttributes;
  photoUrl?: string | null;
  photoX?: number;
  photoY?: number;
  voteAverage?: PlayerVoteAverage | null;
};

const LEFT = ["attack", "defense", "strength"] as const;
const RIGHT = ["speed", "technique"] as const;
const ATTR_MAP = Object.fromEntries(PLAYER_ATTRS.map((item) => [item.key, item]));

export function PlayerCard({
  player,
  interactivePhoto,
  onPhotoPointerDown,
  onPhotoPointerMove,
  onPhotoPointerUp,
}: {
  player: CardPlayer;
  interactivePhoto?: boolean;
  onPhotoPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
  onPhotoPointerMove?: (event: PointerEvent<HTMLDivElement>) => void;
  onPhotoPointerUp?: (event: PointerEvent<HTMLDivElement>) => void;
}) {
  const attributes = playerCardAttributes(player);
  const overall = playerCardOverall(player);
  const tier = cardTier(overall);
  const photoX = player.photoX ?? DEFAULT_PHOTO_X;
  const photoY = player.photoY ?? DEFAULT_PHOTO_Y;
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const photoFailed = Boolean(player.photoUrl) && failedPhotoUrl === player.photoUrl;
  const photoStyle = {
    objectFit: "cover",
    objectPosition: `${photoX}% ${photoY}%`,
  } as CSSProperties;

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
        <div
          className={`${styles.photo} ${interactivePhoto ? styles.photoAdjust : ""}`}
          onPointerDown={interactivePhoto ? onPhotoPointerDown : undefined}
          onPointerMove={interactivePhoto ? onPhotoPointerMove : undefined}
          onPointerUp={interactivePhoto ? onPhotoPointerUp : undefined}
          onPointerCancel={interactivePhoto ? onPhotoPointerUp : undefined}
        >
          {player.photoUrl && !photoFailed ? (
            // Player photos are served by our API after sanitizing; next/image is unnecessary here.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={player.photoUrl}
              alt={`Foto de ${player.name}`}
              width={180}
              height={240}
              style={photoStyle}
              onError={() => setFailedPhotoUrl(player.photoUrl ?? null)}
            />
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
                <b>{formatCardStat(attributes[key])}</b>
              </div>
            ))}
          </div>
          <div className={styles.col}>
            {RIGHT.map((key) => (
              <div key={key}>
                <span>{ATTR_MAP[key].short}</span>
                <b>{formatCardStat(attributes[key])}</b>
              </div>
            ))}
          </div>
        </div>
        {player.voteAverage ? (
          <div className={styles.votes}>
            Média {player.voteAverage.overall.toFixed(1)} · {player.voteAverage.voteCount}{" "}
            {player.voteAverage.voteCount === 1 ? "voto" : "votos"}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PlayerCardBack({
  player,
  onVote,
  onFlipBack,
  onPhoto,
  onEdit,
}: {
  player: Player;
  onVote: () => void;
  onFlipBack: () => void;
  onPhoto: () => void;
  onEdit: () => void;
}) {
  const overall = playerCardOverall(player);
  const tier = cardTier(overall);

  return (
    <div className={`${styles.card} ${styles.backCard} ${styles[tier]}`}>
      <div className={styles.inner}>
        <button
          type="button"
          className={styles.backFlip}
          onClick={onFlipBack}
          aria-label={`Voltar a frente do card de ${player.name}`}
        >
          <span className={styles.backName}>{player.name}</span>
          <SkillRadar player={player} />
        </button>
        <button type="button" className={styles.voteBtn} onClick={onVote}>
          Votar em jogador
        </button>
        <div className={styles.backActions}>
          <button type="button" className={styles.backAction} onClick={onPhoto}>
            Foto
          </button>
          <button type="button" className={styles.backAction} onClick={onEdit}>
            Editar
          </button>
        </div>
      </div>
    </div>
  );
}

export function PlayerCardBox({
  player,
  dimmed,
  children,
  flipped,
  onToggleFlip,
  onVote,
  onPhoto,
  onEdit,
  onOpen,
}: {
  player: Player;
  dimmed?: boolean;
  children?: ReactNode;
  flipped?: boolean;
  onToggleFlip?: () => void;
  onVote?: () => void;
  onPhoto?: () => void;
  onEdit?: () => void;
  onOpen?: () => void;
}) {
  const canFlip = Boolean(onToggleFlip && onVote && onPhoto && onEdit);

  return (
    <div className={`${styles.box} ${dimmed ? styles.out : ""}`}>
      {canFlip ? (
        <div className={`${styles.flip} ${flipped ? styles.flipped : ""}`}>
          <div className={styles.flipInner}>
            <div className={styles.flipFront} aria-hidden={Boolean(flipped)}>
              <button
                type="button"
                className={styles.open}
                onClick={onToggleFlip}
                aria-pressed={Boolean(flipped)}
                aria-label={`Abrir gráfico de ${player.name}`}
                tabIndex={flipped ? -1 : 0}
              >
                <PlayerCard player={player} />
              </button>
            </div>
            <div className={styles.flipBack} aria-hidden={!flipped}>
              <PlayerCardBack
                player={player}
                onVote={onVote!}
                onFlipBack={onToggleFlip!}
                onPhoto={onPhoto!}
                onEdit={onEdit!}
              />
            </div>
          </div>
        </div>
      ) : onOpen ? (
        <button type="button" className={styles.open} onClick={onOpen} aria-label={`Abrir card de ${player.name}`}>
          <PlayerCard player={player} />
        </button>
      ) : (
        <PlayerCard player={player} />
      )}
      {children}
    </div>
  );
}
