"use client";

import { FormEvent, PointerEvent, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  PLAYER_POSITIONS,
  clampPhotoFocus,
  playerNameTaken,
  playerPhotoUrl,
  type Player,
  type PlayerPosition,
} from "@/domain/player";
import { resolveCurrentRachaId } from "@/domain/currentRacha";
import { readApiError, userFacingError } from "@/domain/userFacingError";
import { CameraDialog } from "@/components/player/CameraDialog";
import { PlayerCard } from "@/components/player/PlayerCard";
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
  onPhotoReplaced,
}: {
  rachaId: string;
  player: Player;
  roster: Player[];
  onClose: () => void;
  onSaved: (player: Player) => void;
  onDeleted: () => void;
  onPhotoReplaced: (photoUrl: string) => void;
}) {
  const params = useParams<{ id: string }>();
  const currentRachaId = resolveCurrentRachaId(params.id, player.rachaId || rachaId);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{ x: number; y: number; photoX: number; photoY: number } | null>(null);
  const [name, setName] = useState(player.name);
  const [position, setPosition] = useState<PlayerPosition>(player.position);
  const [photoX, setPhotoX] = useState(player.photoX);
  const [photoY, setPhotoY] = useState(player.photoY);
  const [photoUrl, setPhotoUrl] = useState(player.photoUrl);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [replacingPhoto, setReplacingPhoto] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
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
    setPhotoX(clampPhotoFocus(drag.photoX - ((event.clientX - drag.x) / box.width) * 100));
    setPhotoY(clampPhotoFocus(drag.photoY - ((event.clientY - drag.y) / box.height) * 100));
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
      const profileResponse = await fetch(`/api/rachas/${currentRachaId}/players/${player.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), position }),
      });
      const profileData = (await profileResponse.json()) as { error?: string; player?: Player };
      if (!profileResponse.ok || !profileData.player) {
        setError(userFacingError(profileData.error, "Não foi possível salvar o jogador."));
        return;
      }

      let saved = { ...profileData.player, photoUrl, photoX, photoY };
      if (photoUrl) {
        const photoResponse = await fetch(`/api/rachas/${currentRachaId}/players/${player.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoX, photoY }),
        });
        const photoData = (await photoResponse.json()) as { error?: string; player?: Player };
        if (!photoResponse.ok || !photoData.player) {
          setError(userFacingError(photoData.error, "Não foi possível salvar a posição da foto."));
          return;
        }
        saved = { ...photoData.player, photoUrl };
      }

      onSaved(saved);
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

  const draft = { ...player, name, position, photoUrl, photoX, photoY };

  return (
    <>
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
          <form className={styles.detailGrid} onSubmit={saveProfile}>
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
              <button
                type="button"
                className={styles.smallBtn}
                onClick={() => setCameraOpen(true)}
                disabled={replacingPhoto || saving || deleting}
              >
                Tirar foto
              </button>
              <button
                type="button"
                className={styles.smallBtn}
                onClick={() => fileRef.current?.click()}
                disabled={replacingPhoto || saving || deleting}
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
              <button className={styles.primary} type="submit" disabled={saving || deleting || replacingPhoto}>
                {saving ? "Salvando..." : "Salvar jogador"}
              </button>
              {confirmDelete ? (
                <div className={styles.confirmBox}>
                  <p className={styles.hint}>
                    Excluir {player.name} deste racha? A foto e os votos deste jogador também saem.
                  </p>
                  <div className={styles.confirmActions}>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleting}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      className={styles.danger}
                      onClick={() => void deletePlayer()}
                      disabled={deleting}
                    >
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
            </div>
          </form>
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
