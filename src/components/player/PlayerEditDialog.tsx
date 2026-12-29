"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  PLAYER_POSITIONS,
  playerNameTaken,
  type Player,
  type PlayerPosition,
} from "@/domain/player";
import { resolveCurrentRachaId } from "@/domain/currentRacha";
import { readApiError, userFacingError } from "@/domain/userFacingError";
import { OptionList } from "@/components/ui/OptionList";
import styles from "./PlayersPanel.module.css";

const POSITION_OPTIONS = PLAYER_POSITIONS.map((item) => ({ value: item, label: item }));

export function PlayerEditDialog({
  rachaId,
  player,
  roster,
  onClose,
  onSaved,
  onDeleted,
}: {
  rachaId: string;
  player: Player;
  roster: Player[];
  onClose: () => void;
  onSaved: (player: Player) => void;
  onDeleted: () => void;
}) {
  const params = useParams<{ id: string }>();
  const currentRachaId = resolveCurrentRachaId(params.id, player.rachaId || rachaId);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(player.name);
  const [position, setPosition] = useState<PlayerPosition>(player.position);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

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

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("Informe o nome do jogador.");
      return;
    }
    if (playerNameTaken(roster, name, player.id)) {
      setError("Já existe um jogador com esse nome neste racha.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/rachas/${currentRachaId}/players/${player.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), position }),
      });
      const data = (await response.json()) as { error?: string; player?: Player };
      if (!response.ok || !data.player) {
        setError(userFacingError(data.error, "Não foi possível salvar o jogador."));
        return;
      }
      onSaved(data.player);
    } catch {
      setError("Não foi possível salvar o jogador.");
    } finally {
      setSaving(false);
    }
  }

  async function deletePlayer() {
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/rachas/${currentRachaId}/players/${player.id}`, { method: "DELETE" });
      if (!response.ok) {
        setError(await readApiError(response, "Não foi possível excluir o jogador."));
        return;
      }
      onDeleted();
    } catch {
      setError("Não foi possível excluir o jogador.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} ${styles.detailDialog}`}
      aria-label={`Editar ${player.name}`}
      onClose={onClose}
    >
      <div className={styles.detailHead}>
        <h2>Editar {player.name}</h2>
        <button type="button" className={`${styles.smallBtn} ${styles.closeBtn}`} onClick={close}>
          Fechar
        </button>
      </div>
      <div className={styles.detailScroll}>
        <form className={styles.detailBody} onSubmit={saveProfile}>
          <div>
            <label htmlFor="edit-player-name">Nome / apelido</label>
            <input
              id="edit-player-name"
              maxLength={30}
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <OptionList
            id="edit-player-position"
            label="Posição"
            value={position}
            options={POSITION_OPTIONS}
            onChange={(value) => setPosition(value as PlayerPosition)}
          />
          <button className={styles.primary} type="submit" disabled={saving || deleting}>
            {saving ? "Salvando..." : "Salvar jogador"}
          </button>
          {confirmDelete ? (
            <div className={styles.confirmBox}>
              <p className={styles.hint}>Excluir {player.name} deste racha? A foto e os votos deste jogador também saem.</p>
              <div className={styles.confirmActions}>
                <button
                  type="button"
                  className={styles.smallBtn}
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                >
                  Cancelar
                </button>
                <button type="button" className={styles.danger} onClick={() => void deletePlayer()} disabled={deleting}>
                  {deleting ? "Excluindo..." : "Confirmar exclusão"}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className={styles.danger}
              onClick={() => setConfirmDelete(true)}
              disabled={saving || deleting}
            >
              Excluir jogador
            </button>
          )}
          <p className={styles.error} role="alert">
            {error}
          </p>
        </form>
      </div>
    </dialog>
  );
}
