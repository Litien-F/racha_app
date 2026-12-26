"use client";

import { FormEvent, PointerEvent, useEffect, useRef, useState } from "react";
import {
  PLAYER_ATTRS,
  clampPhotoFocus,
  type Player,
  type PlayerAttrKey,
  type PlayerAttributes,
  type PlayerVoteAverage,
} from "@/domain/player";
import { PlayerCard } from "@/components/player/PlayerCard";
import styles from "./PlayersPanel.module.css";

const DEFAULT_VOTE: PlayerAttributes = {
  attack: 3,
  speed: 3,
  defense: 3,
  technique: 3,
  strength: 3,
};

export function PlayerDetailDialog({
  rachaId,
  player,
  onClose,
  onSaved,
  onVoted,
}: {
  rachaId: string;
  player: Player;
  onClose: () => void;
  onSaved: () => void;
  onVoted: (average: PlayerVoteAverage) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragRef = useRef<{ x: number; y: number; photoX: number; photoY: number } | null>(null);
  const [photoX, setPhotoX] = useState(player.photoX);
  const [photoY, setPhotoY] = useState(player.photoY);
  const [voteAttrs, setVoteAttrs] = useState<PlayerAttributes>(DEFAULT_VOTE);
  const [anonymous, setAnonymous] = useState(false);
  const [voterName, setVoterName] = useState("");
  const [average, setAverage] = useState<PlayerVoteAverage | null>(player.voteAverage);
  const [error, setError] = useState("");
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [savingVote, setSavingVote] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  function close() {
    dialogRef.current?.close();
    onClose();
  }

  function onPhotoPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, photoX, photoY };
  }

  function onPhotoPointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const box = event.currentTarget.getBoundingClientRect();
    const nextX = clampPhotoFocus(drag.photoX - ((event.clientX - drag.x) / box.width) * 100);
    const nextY = clampPhotoFocus(drag.photoY - ((event.clientY - drag.y) / box.height) * 100);
    setPhotoX(nextX);
    setPhotoY(nextY);
  }

  function onPhotoPointerUp() {
    dragRef.current = null;
  }

  async function savePhoto() {
    setSavingPhoto(true);
    setError("");
    try {
      const response = await fetch(`/api/rachas/${rachaId}/players/${player.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoX, photoY }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Não foi possível salvar a posição da foto.");
        return;
      }
      onSaved();
    } catch {
      setError("Não foi possível salvar a posição da foto.");
    } finally {
      setSavingPhoto(false);
    }
  }

  async function submitVote(event: FormEvent) {
    event.preventDefault();
    if (!anonymous && voterName.trim().length < 2) {
      setError("Informe o nome do votante ou escolha voto anônimo.");
      return;
    }
    setSavingVote(true);
    setError("");
    try {
      const response = await fetch(`/api/rachas/${rachaId}/players/${player.id}/votes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          anonymous,
          voterName: anonymous ? null : voterName,
          ...voteAttrs,
        }),
      });
      const data = (await response.json()) as { error?: string; average?: PlayerVoteAverage };
      if (!response.ok) {
        setError(data.error || "Não foi possível registrar o voto.");
        return;
      }
      if (data.average) {
        setAverage(data.average);
        onVoted(data.average);
      }
      setVoterName("");
      setAnonymous(false);
      setVoteAttrs(DEFAULT_VOTE);
    } catch {
      setError("Não foi possível registrar o voto.");
    } finally {
      setSavingVote(false);
    }
  }

  async function deletePlayer() {
    if (!window.confirm(`Excluir ${player.name} deste racha?`)) return;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/rachas/${rachaId}/players/${player.id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Não foi possível excluir o jogador.");
        return;
      }
      onSaved();
    } catch {
      setError("Não foi possível excluir o jogador.");
    } finally {
      setDeleting(false);
    }
  }

  const draft = { ...player, photoX, photoY, voteAverage: average };

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-label={`Card de ${player.name}`} onClose={onClose}>
      <div className={styles.detailHead}>
        <h2>{player.name}</h2>
        <button type="button" className={styles.smallBtn} onClick={close}>
          Fechar
        </button>
      </div>
      <div className={styles.detailGrid}>
        <div className={styles.preview}>
          <PlayerCard
            player={draft}
            interactivePhoto
            onPhotoPointerDown={onPhotoPointerDown}
            onPhotoPointerMove={onPhotoPointerMove}
            onPhotoPointerUp={onPhotoPointerUp}
          />
        </div>
        <div className={styles.detailBody}>
          <p className={styles.hint}>
            Envie a foto com o rosto centralizado. Se precisar, arraste a foto no card para enquadrar o rosto.
          </p>
          <label className={styles.rangeLabel}>
            Horizontal
            <input
              type="range"
              min={0}
              max={100}
              value={photoX}
              onChange={(event) => setPhotoX(Number(event.target.value))}
            />
          </label>
          <label className={styles.rangeLabel}>
            Vertical
            <input
              type="range"
              min={0}
              max={100}
              value={photoY}
              onChange={(event) => setPhotoY(Number(event.target.value))}
            />
          </label>
          <button type="button" className={styles.primary} onClick={savePhoto} disabled={savingPhoto}>
            {savingPhoto ? "Salvando..." : "Salvar jogador"}
          </button>

          <form className={styles.voteForm} onSubmit={submitVote}>
            <h3>Votar neste jogador</h3>
            <p className={styles.hint}>
              {average
                ? `Média atual: ${average.overall.toFixed(1)} (${average.voteCount} ${average.voteCount === 1 ? "voto" : "votos"}).`
                : "Ainda não há votos. A média aparece depois do primeiro voto."}
            </p>
            <label className={styles.checkLabel}>
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(event) => setAnonymous(event.target.checked)}
              />
              Voto anônimo
            </label>
            {!anonymous ? (
              <div>
                <label htmlFor="voter-name">Nome do votante</label>
                <input
                  id="voter-name"
                  maxLength={30}
                  autoComplete="name"
                  value={voterName}
                  onChange={(event) => setVoterName(event.target.value)}
                />
              </div>
            ) : null}
            <div className={styles.attrs}>
              {PLAYER_ATTRS.map((item) => (
                <div key={item.key}>
                  <label htmlFor={`vote-${item.key}`}>{item.short}</label>
                  <select
                    id={`vote-${item.key}`}
                    value={voteAttrs[item.key]}
                    aria-label={item.label}
                    onChange={(event) =>
                      setVoteAttrs((current) => ({
                        ...current,
                        [item.key]: Number(event.target.value) as PlayerAttributes[PlayerAttrKey],
                      }))
                    }
                  >
                    {[1, 2, 3, 4, 5].map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <button className={styles.primary} type="submit" disabled={savingVote}>
              {savingVote ? "Enviando..." : "Enviar voto"}
            </button>
          </form>

          <button type="button" className={styles.danger} onClick={deletePlayer} disabled={deleting}>
            {deleting ? "Excluindo..." : "Excluir jogador"}
          </button>
          <p className={styles.error} role="alert">
            {error}
          </p>
        </div>
      </div>
    </dialog>
  );
}
