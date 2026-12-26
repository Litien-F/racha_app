"use client";

import { FormEvent, PointerEvent, useMemo, useRef, useState } from "react";
import {
  DEFAULT_PHOTO_X,
  DEFAULT_PHOTO_Y,
  PLAYER_ATTRS,
  PLAYER_POSITIONS,
  clampPhotoFocus,
  playerMatchesQuery,
  playerNameTaken,
  type Player,
  type PlayerAttrKey,
  type PlayerAttributes,
  type PlayerPosition,
} from "@/domain/player";
import { PlayerCard, PlayerCardBox } from "@/components/player/PlayerCard";
import { PlayerDetailDialog } from "@/components/player/PlayerDetailDialog";
import { OptionList } from "@/components/ui/OptionList";
import styles from "./PlayersPanel.module.css";

const DEFAULT_ATTRS: PlayerAttributes = {
  attack: 3,
  speed: 3,
  defense: 3,
  technique: 3,
  strength: 3,
};

const ATTR_OPTIONS = [1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: String(value) }));
const POSITION_OPTIONS = PLAYER_POSITIONS.map((item) => ({ value: item, label: item }));

export function PlayersPanel({ rachaId, players }: { rachaId: string; players: Player[] }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragRef = useRef<{ x: number; y: number; photoX: number; photoY: number } | null>(null);
  const [name, setName] = useState("");
  const [position, setPosition] = useState<PlayerPosition>("Meia");
  const [attributes, setAttributes] = useState<PlayerAttributes>(DEFAULT_ATTRS);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoX, setPhotoX] = useState(DEFAULT_PHOTO_X);
  const [photoY, setPhotoY] = useState(DEFAULT_PHOTO_Y);
  const [query, setQuery] = useState("");
  const [roster, setRoster] = useState(players);
  const [selected, setSelected] = useState<Player | null>(null);
  const [error, setError] = useState("");
  const [cameraError, setCameraError] = useState("");
  const [saving, setSaving] = useState(false);

  const visiblePlayers = useMemo(
    () => roster.filter((player) => playerMatchesQuery(player, query)),
    [roster, query],
  );

  const draft = useMemo(
    () => ({ name, position, attributes, photoUrl: photoPreview, photoX, photoY }),
    [name, position, attributes, photoPreview, photoX, photoY],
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
    setPhotoX(DEFAULT_PHOTO_X);
    setPhotoY(DEFAULT_PHOTO_Y);
    setPhotoPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
    setError("");
  }

  function onPhotoPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!photoPreview) return;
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
    if (playerNameTaken(roster, name)) {
      setError("Já existe um jogador com esse nome neste racha.");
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
    form.set("photoX", String(photoX));
    form.set("photoY", String(photoY));
    if (photoFile) {
      form.set("photo", photoFile);
    }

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
      setPhotoX(DEFAULT_PHOTO_X);
      setPhotoY(DEFAULT_PHOTO_Y);
      setPhotoPreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
      window.location.reload();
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
      window.location.reload();
    }
  }

  async function deleteFromRoster(player: Player) {
    if (!window.confirm(`Excluir ${player.name} deste racha?`)) return;
    try {
      const response = await fetch(`/api/rachas/${rachaId}/players/${player.id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Não foi possível excluir o jogador.");
        return;
      }
      window.location.reload();
    } catch {
      setError("Não foi possível excluir o jogador.");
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
        <OptionList
          id="pp"
          label="Posição"
          value={position}
          options={POSITION_OPTIONS}
          onChange={(value) => setPosition(value as PlayerPosition)}
        />
        <div>
          <label>Valências (1 a 5)</label>
          <div className={styles.attrs}>
            {PLAYER_ATTRS.map((item) => (
              <OptionList
                key={item.key}
                id={`a-${item.key}`}
                label={item.short}
                ariaLabel={item.label}
                compact
                value={String(attributes[item.key])}
                options={ATTR_OPTIONS}
                onChange={(value) => setAttr(item.key, value)}
              />
            ))}
          </div>
        </div>
        <div>
          <label>Foto do card (opcional)</label>
          <p className={styles.hint}>
            A foto pode ficar para depois. Ao clicar no card, dá para adicionar ou trocar a imagem e ajustar o
            enquadramento.
          </p>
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
            <PlayerCard
              player={draft}
              interactivePhoto={Boolean(photoPreview)}
              onPhotoPointerDown={onPhotoPointerDown}
              onPhotoPointerMove={onPhotoPointerMove}
              onPhotoPointerUp={onPhotoPointerUp}
            />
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
        <div>
          <label htmlFor="player-search">Pesquisar jogadores</label>
          <input
            id="player-search"
            className={styles.search}
            type="search"
            placeholder="Nome ou posição"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        {roster.length === 0 ? (
          <p className={styles.muted}>Nenhum jogador cadastrado ainda.</p>
        ) : visiblePlayers.length === 0 ? (
          <p className={styles.muted}>Nenhum jogador encontrado para essa busca.</p>
        ) : (
          <div className={styles.grid}>
            {visiblePlayers.map((player) => (
              <PlayerCardBox
                key={player.id}
                player={player}
                dimmed={!player.confirmed}
                onOpen={() => setSelected(player)}
              >
                <button
                  type="button"
                  className={styles.presence}
                  aria-pressed={player.confirmed}
                  onClick={() => togglePresence(player)}
                >
                  {player.confirmed ? "Confirmado" : "Ausente"}
                </button>
                <button type="button" className={styles.danger} onClick={() => deleteFromRoster(player)}>
                  Excluir
                </button>
              </PlayerCardBox>
            ))}
          </div>
        )}
      </div>

      {selected ? (
        <PlayerDetailDialog
          rachaId={rachaId}
          player={selected}
          onClose={() => setSelected(null)}
          onSaved={() => window.location.reload()}
          onVoted={(average) => {
            setRoster((current) =>
              current.map((player) => (player.id === selected.id ? { ...player, voteAverage: average } : player)),
            );
            setSelected((current) => (current ? { ...current, voteAverage: average } : current));
          }}
          onPhotoReplaced={(photoUrl) => {
            setRoster((current) =>
              current.map((player) => (player.id === selected.id ? { ...player, photoUrl } : player)),
            );
            setSelected((current) => (current ? { ...current, photoUrl } : current));
          }}
        />
      ) : null}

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
