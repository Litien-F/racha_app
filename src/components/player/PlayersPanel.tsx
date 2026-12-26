"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  PLAYER_ATTRS,
  PLAYER_POSITIONS,
  type Player,
  type PlayerAttrKey,
  type PlayerAttributes,
  type PlayerPosition,
} from "@/domain/player";
import { PlayerCard, PlayerCardBox } from "@/components/player/PlayerCard";
import styles from "./PlayersPanel.module.css";

const DEFAULT_ATTRS: PlayerAttributes = {
  attack: 3,
  speed: 3,
  defense: 3,
  technique: 3,
  strength: 3,
};

export function PlayersPanel({ rachaId, players }: { rachaId: string; players: Player[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [position, setPosition] = useState<PlayerPosition>("Meia");
  const [attributes, setAttributes] = useState<PlayerAttributes>(DEFAULT_ATTRS);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [cameraError, setCameraError] = useState("");
  const [saving, setSaving] = useState(false);

  const draft = useMemo(
    () => ({ name, position, attributes, photoUrl: photoPreview }),
    [name, position, attributes, photoPreview],
  );

  function setAttr(key: PlayerAttrKey, value: string) {
    const parsed = Number(value);
    setAttributes((current) => ({
      ...current,
      [key]: Number.isFinite(parsed) ? parsed : current[key],
    }));
  }

  function applyPhoto(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Use uma imagem JPEG, PNG ou WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("A imagem deve ter no máximo 5 MB.");
      return;
    }
    setPhotoFile(file);
    setPhotoPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
    setError("");
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  async function openCamera() {
    setCameraError("");
    dialogRef.current?.showModal();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError("Não foi possível acessar a câmera. Use 'Escolher arquivo'.");
    }
  }

  function closeCamera() {
    stopCamera();
    dialogRef.current?.close();
  }

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) {
      setCameraError("Não foi possível capturar a foto.");
      return;
    }
    applyPhoto(new File([blob], "camera.jpg", { type: "image/jpeg" }));
    closeCamera();
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("Informe o nome do jogador.");
      return;
    }
    if (!photoFile) {
      setError("A foto é obrigatória: tire uma foto ou escolha um arquivo.");
      return;
    }

    setSaving(true);
    setError("");
    const form = new FormData();
    form.set("name", name.trim());
    form.set("position", position);
    form.set("attack", String(attributes.attack));
    form.set("speed", String(attributes.speed));
    form.set("defense", String(attributes.defense));
    form.set("technique", String(attributes.technique));
    form.set("strength", String(attributes.strength));
    form.set("photo", photoFile);

    try {
      const response = await fetch(`/api/rachas/${rachaId}/players`, { method: "POST", body: form });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Não foi possível cadastrar o jogador.");
        return;
      }
      setName("");
      setPosition("Meia");
      setAttributes(DEFAULT_ATTRS);
      setPhotoFile(null);
      setPhotoPreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
      router.refresh();
    } catch {
      setError("Não foi possível cadastrar o jogador.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePresence(player: Player) {
    const response = await fetch(`/api/rachas/${rachaId}/players/${player.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmed: !player.confirmed }),
    });
    if (response.ok) {
      router.refresh();
    }
  }

  return (
    <div className={styles.split}>
      <form className={styles.panel} onSubmit={onSubmit} noValidate>
        <h2>Novo jogador</h2>
        <div>
          <label htmlFor="pn">Nome / apelido</label>
          <input id="pn" maxLength={30} autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div>
          <label htmlFor="pp">Posição</label>
          <select id="pp" value={position} onChange={(event) => setPosition(event.target.value as PlayerPosition)}>
            {PLAYER_POSITIONS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div>
          <label>Valências (1 a 5)</label>
          <div className={styles.attrs}>
            {PLAYER_ATTRS.map((item) => (
              <div key={item.key}>
                <label htmlFor={`a-${item.key}`} title={item.label}>
                  {item.short}
                </label>
                <input
                  id={`a-${item.key}`}
                  type="number"
                  min={1}
                  max={5}
                  step={0.5}
                  value={attributes[item.key]}
                  aria-label={item.label}
                  onChange={(event) => setAttr(item.key, event.target.value)}
                />
              </div>
            ))}
          </div>
        </div>
        <div>
          <label>Foto do card (obrigatória)</label>
          <div className={styles.photoActions}>
            <button type="button" className={styles.smallBtn} onClick={openCamera}>
              Tirar foto
            </button>
            <button type="button" className={styles.smallBtn} onClick={() => fileRef.current?.click()}>
              Escolher arquivo
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) applyPhoto(file);
              event.target.value = "";
            }}
          />
        </div>
        <div className={styles.error} role="alert">
          {error}
        </div>
        <button className={styles.primary} type="submit" disabled={saving}>
          {saving ? "Salvando..." : "Salvar jogador"}
        </button>
        <div>
          <p className={styles.previewLabel}>Prévia do card</p>
          <div className={styles.preview}>
            <PlayerCard player={draft} />
          </div>
        </div>
      </form>

      <div className={styles.roster}>
        <div className={styles.rosterHead}>
          <h2>Elenco</h2>
          <div className={styles.legend}>
            <span>
              <i className={styles.dotSpecial} />
              Especial (destaque)
            </span>
            <span>
              <i className={styles.dotGold} />
              Ouro
            </span>
          </div>
        </div>
        {players.length === 0 ? (
          <p className={styles.muted}>Nenhum jogador cadastrado ainda.</p>
        ) : (
          <div className={styles.grid}>
            {players.map((player) => (
              <PlayerCardBox key={player.id} player={player} dimmed={!player.confirmed}>
                <button
                  type="button"
                  className={styles.presence}
                  aria-pressed={player.confirmed}
                  onClick={() => togglePresence(player)}
                >
                  {player.confirmed ? "Confirmado" : "Ausente"}
                </button>
              </PlayerCardBox>
            ))}
          </div>
        )}
      </div>

      <dialog ref={dialogRef} className={styles.dialog} aria-label="Tirar foto do jogador" onClose={stopCamera}>
        <h2>Tirar foto</h2>
        <video ref={videoRef} autoPlay playsInline muted />
        <p className={styles.error} role="alert">
          {cameraError}
        </p>
        <div className={styles.photoActions}>
          <button type="button" className={styles.primary} onClick={capturePhoto}>
            Capturar
          </button>
          <button type="button" className={styles.smallBtn} onClick={closeCamera}>
            Cancelar
          </button>
        </div>
      </dialog>
    </div>
  );
}
