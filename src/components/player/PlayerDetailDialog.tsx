"use client";

import { PointerEvent, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  clampPhotoFocus,
  playerPhotoUrl,
  type Player,
  type PlayerVoteAverage,
} from "@/domain/player";
import { resolveCurrentRachaId } from "@/domain/currentRacha";
import { userFacingError } from "@/domain/userFacingError";
import { CameraDialog } from "@/components/player/CameraDialog";
import { PlayerCard } from "@/components/player/PlayerCard";
import styles from "./PlayersPanel.module.css";

export function PlayerDetailDialog({
  rachaId,
  player,
  onClose,
  onSaved,
  onPhotoReplaced,
}: {
  rachaId: string;
  player: Player;
  onClose: () => void;
  onSaved: () => void;
  onPhotoReplaced: (photoUrl: string) => void;
}) {
  const params = useParams<{ id: string }>();
  const currentRachaId = resolveCurrentRachaId(params.id, player.rachaId || rachaId);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{ x: number; y: number; photoX: number; photoY: number } | null>(null);
  const [photoX, setPhotoX] = useState(player.photoX);
  const [photoY, setPhotoY] = useState(player.photoY);
  const [average] = useState<PlayerVoteAverage | null>(player.voteAverage);
  const [error, setError] = useState("");
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [replacingPhoto, setReplacingPhoto] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(player.photoUrl);
  const [deleting, setDeleting] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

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

  function onPhotoPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!photoUrl) return;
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

  async function replacePhoto(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Use uma imagem JPEG, PNG ou WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("A imagem deve ter no máximo 5 MB.");
      return;
    }

    setReplacingPhoto(true);
    setError("");
    const form = new FormData();
    form.set("photo", file);
    try {
      const response = await fetch(`/api/rachas/${currentRachaId}/players/${player.id}/photo`, {
        method: "POST",
        body: form,
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(userFacingError(data.error, "Não foi possível salvar a foto."));
        return;
      }
      const nextUrl = `${playerPhotoUrl(currentRachaId, player.id)}?v=${Date.now()}`;
      setPhotoUrl(nextUrl);
      onPhotoReplaced(nextUrl);
    } catch {
      setError("Não foi possível salvar a foto.");
    } finally {
      setReplacingPhoto(false);
    }
  }

  async function savePhoto() {
    setSavingPhoto(true);
    setError("");
    try {
      const response = await fetch(`/api/rachas/${currentRachaId}/players/${player.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoX, photoY }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(userFacingError(data.error, "Não foi possível salvar a posição da foto."));
        return;
      }
      onSaved();
    } catch {
      setError("Não foi possível salvar a posição da foto.");
    } finally {
      setSavingPhoto(false);
    }
  }

  async function deletePlayer() {
    if (!window.confirm(`Excluir ${player.name} deste racha?`)) return;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/rachas/${currentRachaId}/players/${player.id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(userFacingError(data.error, "Não foi possível excluir o jogador."));
        return;
      }
      onSaved();
    } catch {
      setError("Não foi possível excluir o jogador.");
    } finally {
      setDeleting(false);
    }
  }

  const draft = { ...player, photoUrl, photoX, photoY, voteAverage: average };

  return (
    <>
      <dialog
        ref={dialogRef}
        className={`${styles.dialog} ${styles.detailDialog}`}
        aria-label={`Card de ${player.name}`}
        onClose={onClose}
      >
        <div className={styles.detailHead}>
          <h2>{player.name}</h2>
          <button type="button" className={`${styles.smallBtn} ${styles.closeBtn}`} onClick={close}>
            Fechar
          </button>
        </div>
        <div className={styles.detailScroll}>
          <div className={styles.detailGrid}>
            <div className={styles.preview}>
              <PlayerCard
                player={draft}
                interactivePhoto={Boolean(photoUrl)}
                onPhotoPointerDown={onPhotoPointerDown}
                onPhotoPointerMove={onPhotoPointerMove}
                onPhotoPointerUp={onPhotoPointerUp}
              />
            </div>
            <div className={styles.detailBody}>
              <p className={styles.hint}>
                {photoUrl
                  ? "Envie a foto com o rosto centralizado. Se precisar, arraste a foto no card para enquadrar o rosto."
                  : "Este jogador ainda não tem foto. Adicione uma imagem para ela aparecer no card."}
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
              <button
                type="button"
                className={styles.smallBtn}
                onClick={() => setCameraOpen(true)}
                disabled={replacingPhoto}
              >
                Tirar foto
              </button>
              <button
                type="button"
                className={styles.smallBtn}
                onClick={() => fileRef.current?.click()}
                disabled={replacingPhoto}
              >
                {replacingPhoto ? "Enviando foto..." : photoUrl ? "Trocar foto" : "Adicionar foto"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void replacePhoto(file);
                  event.target.value = "";
                }}
              />

              <button type="button" className={styles.danger} onClick={deletePlayer} disabled={deleting}>
                {deleting ? "Excluindo..." : "Excluir jogador"}
              </button>
              <p className={styles.error} role="alert">
                {error}
              </p>
            </div>
          </div>
        </div>
      </dialog>
      <CameraDialog
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => void replacePhoto(file)}
      />
    </>
  );
}
