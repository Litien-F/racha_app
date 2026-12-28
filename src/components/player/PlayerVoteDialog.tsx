"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { PLAYER_ATTRS, type Player, type PlayerVoteAverage } from "@/domain/player";
import { resolveCurrentRachaId } from "@/domain/currentRacha";
import { userFacingError } from "@/domain/userFacingError";
import { defaultVoteAttributes, voteBlockReason } from "@/domain/vote";
import { VoteAttrStepper } from "@/components/player/VoteAttrStepper";
import styles from "./PlayersPanel.module.css";

export function PlayerVoteDialog({
  rachaId,
  player,
  roster,
  onClose,
  onVoted,
}: {
  rachaId: string;
  player: Player;
  roster: Player[];
  onClose: () => void;
  onVoted: (average: PlayerVoteAverage) => void;
}) {
  const params = useParams<{ id: string }>();
  const currentRachaId = resolveCurrentRachaId(params.id, player.rachaId || rachaId);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [voterPlayerId, setVoterPlayerId] = useState("");
  const [vote, setVote] = useState(defaultVoteAttributes);
  const [voteCheck, setVoteCheck] = useState<{ voterId: string; alreadyVoted: boolean } | null>(null);
  const [savingVote, setSavingVote] = useState(false);
  const [error, setError] = useState("");
  const [average, setAverage] = useState<PlayerVoteAverage | null>(player.voteAverage);

  const voterOptions = useMemo(
    () => roster.map((item) => ({ id: item.id, name: item.name })),
    [roster],
  );

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const alreadyVoted = voteCheck?.voterId === voterPlayerId ? voteCheck.alreadyVoted : false;
  const checkingVote = Boolean(voterPlayerId && voterPlayerId !== player.id && voteCheck?.voterId !== voterPlayerId);

  useEffect(() => {
    if (!voterPlayerId || voterPlayerId === player.id) {
      return;
    }

    let cancelled = false;
    void fetch(`/api/rachas/${currentRachaId}/players/${player.id}/votes?voterPlayerId=${voterPlayerId}`)
      .then(async (response) => {
        const data = (await response.json()) as { error?: string; alreadyVoted?: boolean };
        if (cancelled) return;
        if (!response.ok) {
          setError(userFacingError(data.error, "Não foi possível conferir o voto."));
          setVoteCheck({ voterId: voterPlayerId, alreadyVoted: false });
          return;
        }
        setVoteCheck({ voterId: voterPlayerId, alreadyVoted: Boolean(data.alreadyVoted) });
        setError("");
      })
      .catch(() => {
        if (!cancelled) {
          setError("Não foi possível conferir o voto.");
          setVoteCheck({ voterId: voterPlayerId, alreadyVoted: false });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [player.id, currentRachaId, voterPlayerId]);

  function close() {
    const active = document.activeElement;
    if (active instanceof HTMLElement) {
      active.blur();
    }
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    onClose();
  }

  const blocked = voteBlockReason(voterPlayerId, player.id, alreadyVoted);

  async function submitVote(event: FormEvent) {
    event.preventDefault();
    if (blocked) {
      setError(blocked);
      return;
    }
    setSavingVote(true);
    setError("");
    let voted = false;
    try {
      const response = await fetch(`/api/rachas/${currentRachaId}/players/${player.id}/votes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voterPlayerId,
          ...vote,
        }),
      });
      const data = (await response.json()) as { error?: string; average?: PlayerVoteAverage };
      if (!response.ok) {
        setError(userFacingError(data.error, "Não foi possível registrar o voto."));
        if (response.status === 409) {
          setVoteCheck({ voterId: voterPlayerId, alreadyVoted: true });
        }
        return;
      }
      if (data.average) {
        setAverage(data.average);
        onVoted(data.average);
      }
      voted = true;
    } catch {
      setError("Não foi possível registrar o voto.");
    } finally {
      setSavingVote(false);
    }
    if (voted) {
      close();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} ${styles.detailDialog}`}
      aria-label={`Votar em ${player.name}`}
      onClose={onClose}
    >
      <div className={styles.detailHead}>
        <h2>Votar em {player.name}</h2>
        <button type="button" className={`${styles.smallBtn} ${styles.closeBtn}`} onClick={close}>
          Fechar
        </button>
      </div>
      <div className={styles.detailScroll}>
        <form className={styles.voteForm} onSubmit={submitVote}>
          <p className={styles.hint}>
            {average
              ? `Média atual: ${average.overall.toFixed(1)} (${average.voteCount} ${average.voteCount === 1 ? "voto" : "votos"}).`
              : "Ainda não há votos. O card mostra as notas iniciais até o primeiro voto."}{" "}
            Notas inteiras de 1 a 5. Use só os botões − e +.
          </p>
          <div>
            <label htmlFor="voter-player">Seu nome</label>
            <select
              id="voter-player"
              className={styles.voterSelect}
              value={voterPlayerId}
              onChange={(event) => setVoterPlayerId(event.target.value)}
            >
              <option value="">Selecione o seu nome</option>
              {voterOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          {blocked && voterPlayerId ? (
            <p className={styles.error} role="status">
              {blocked}
            </p>
          ) : null}
          <div className={styles.attrs}>
            {PLAYER_ATTRS.map((item) => (
              <VoteAttrStepper
                key={item.key}
                id={`vote-${item.key}`}
                label={item.short}
                value={vote[item.key]}
                onChange={(value) =>
                  setVote((current) => ({
                    ...current,
                    [item.key]: value,
                  }))
                }
              />
            ))}
          </div>
          <button className={styles.primary} type="submit" disabled={savingVote || checkingVote || Boolean(blocked)}>
            {savingVote ? "Enviando..." : "Enviar voto"}
          </button>
          <p className={styles.error} role="alert">
            {error && error !== blocked ? error : ""}
          </p>
        </form>
      </div>
    </dialog>
  );
}
