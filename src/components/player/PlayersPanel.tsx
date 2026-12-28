"use client";

import { FormEvent, PointerEvent, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  DEFAULT_PHOTO_X,
  DEFAULT_PHOTO_Y,
  PLAYER_ATTRS,
  PLAYER_POSITIONS,
  attrInputDefaults,
  clampPhotoFocus,
  parseAttrInputs,
  playerMatchesQuery,
  playerNameTaken,
  previewAttrInputs,
  type Player,
  type PlayerAttrKey,
  type PlayerAttributes,
  type PlayerPosition,
} from "@/domain/player";
import { resolveCurrentRachaId } from "@/domain/currentRacha";
import { readApiError, userFacingError } from "@/domain/userFacingError";
import { AttrScoreInput } from "@/components/player/AttrScoreInput";
import { CameraDialog } from "@/components/player/CameraDialog";
import { PlayerCard, PlayerCardBox } from "@/components/player/PlayerCard";
import { PlayerDetailDialog } from "@/components/player/PlayerDetailDialog";
import { PlayerVoteDialog } from "@/components/player/PlayerVoteDialog";
import { OptionList } from "@/components/ui/OptionList";
import styles from "./PlayersPanel.module.css";

const DEFAULT_ATTRS: PlayerAttributes = {
  attack: 3,
  speed: 3,
  defense: 3,
  technique: 3,
  strength: 3,
};

const POSITION_OPTIONS = PLAYER_POSITIONS.map((item) => ({ value: item, label: item }));

export function PlayersPanel({ rachaId, players }: { rachaId: string; players: Player[] }) {
  const params = useParams<{ id: string }>();
  const currentRachaId = resolveCurrentRachaId(params.id, rachaId);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{ x: number; y: number; photoX: number; photoY: number } | null>(null);
  const [name, setName] = useState("");
  const [position, setPosition] = useState<PlayerPosition>("Meia");
  const [attrInputs, setAttrInputs] = useState(attrInputDefaults(DEFAULT_ATTRS));
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoX, setPhotoX] = useState(DEFAULT_PHOTO_X);
  const [photoY, setPhotoY] = useState(DEFAULT_PHOTO_Y);
  const [query, setQuery] = useState("");
  const [roster, setRoster] = useState(players);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [voting, setVoting] = useState<Player | null>(null);
  const [editing, setEditing] = useState<Player | null>(null);
  const [error, setError] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const visiblePlayers = useMemo(
    () => roster.filter((player) => playerMatchesQuery(player, query)),
    [roster, query],
  );

  const attributes = useMemo(() => previewAttrInputs(attrInputs, DEFAULT_ATTRS), [attrInputs]);

  const draft = useMemo(
    () => ({ name, position, attributes, photoUrl: photoPreview, photoX, photoY }),
    [name, position, attributes, photoPreview, photoX, photoY],
  );

  function setAttr(key: PlayerAttrKey, value: string) {
    setAttrInputs((current) => ({
      ...current,
      [key]: value,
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
    const parsedAttrs = parseAttrInputs(attrInputs);
    if (!parsedAttrs) {
      setError("As valências vão de 1 a 5, com passo de 0,5. Use vírgula ou ponto.");
      return;
    }

    setSaving(true);
    setError("");
    const form = new FormData();
    form.set("name", name.trim());
    form.set("position", position);
    form.set("attack", String(parsedAttrs.attack));
    form.set("speed", String(parsedAttrs.speed));
    form.set("defense", String(parsedAttrs.defense));
    form.set("technique", String(parsedAttrs.technique));
    form.set("strength", String(parsedAttrs.strength));
    form.set("photoX", String(photoX));
    form.set("photoY", String(photoY));
    if (photoFile) {
      form.set("photo", photoFile);
    }

    try {
      const response = await fetch(`/api/rachas/${currentRachaId}/players`, { method: "POST", body: form });
      if (!response.ok) {
        setError(await readApiError(response, "Não foi possível cadastrar o jogador."));
        return;
      }
      await response.json().catch(() => null);
      setName("");
      setPosition("Meia");
      setAttrInputs(attrInputDefaults(DEFAULT_ATTRS));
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

  async function markEveryoneAbsent() {
    if (!window.confirm("Marcar todos os jogadores como ausentes? Use isso no fim do racha, para a próxima lista começar sem confirmações antigas.")) {
      return;
    }
    try {
      const response = await fetch(`/api/rachas/${currentRachaId}/players`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmed: false }),
      });
      const data = (await response.json()) as { error?: string; players?: Player[] };
      if (!response.ok) {
        setError(userFacingError(data.error, "Não foi possível ausentar os jogadores."));
        return;
      }
      if (data.players) {
        setRoster(data.players);
        setVoting((current) =>
          current ? data.players?.find((player) => player.id === current.id) ?? current : current,
        );
        setEditing((current) =>
          current ? data.players?.find((player) => player.id === current.id) ?? current : current,
        );
      }
      setError("");
    } catch {
      setError("Não foi possível ausentar os jogadores.");
    }
  }

  async function togglePresence(player: Player) {
    const response = await fetch(`/api/rachas/${currentRachaId}/players/${player.id}`, {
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
      const response = await fetch(`/api/rachas/${currentRachaId}/players/${player.id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(userFacingError(data.error, "Não foi possível excluir o jogador."));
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
          <label>Valências (1 a 5). Use − e + de 0,5 em 0,5, ou digite 1, 1,5, 2 ou 3,5.</label>
          <div className={styles.attrs}>
            {PLAYER_ATTRS.map((item) => (
              <AttrScoreInput
                key={item.key}
                id={`a-${item.key}`}
                label={item.short}
                value={attrInputs[item.key]}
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
            <button type="button" className={styles.smallBtn} onClick={() => setCameraOpen(true)}>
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
          {roster.length > 0 ? (
            <button
              type="button"
              className={styles.smallBtn}
              onClick={() => void markEveryoneAbsent()}
              disabled={roster.every((player) => !player.confirmed)}
            >
              Ausentar todos
            </button>
          ) : null}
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
                flipped={flippedId === player.id}
                onToggleFlip={() => setFlippedId((current) => (current === player.id ? null : player.id))}
                onVote={() => setVoting(player)}
              >
                <button
                  type="button"
                  className={styles.presence}
                  aria-pressed={player.confirmed}
                  onClick={() => togglePresence(player)}
                >
                  {player.confirmed ? "Confirmado" : "Ausente"}
                </button>
                <button type="button" className={styles.smallBtn} onClick={() => setEditing(player)}>
                  Foto
                </button>
                <button type="button" className={styles.danger} onClick={() => deleteFromRoster(player)}>
                  Excluir
                </button>
              </PlayerCardBox>
            ))}
          </div>
        )}
      </div>

      {voting ? (
        <PlayerVoteDialog
          rachaId={currentRachaId}
          player={voting}
          roster={roster}
          onClose={() => setVoting(null)}
          onVoted={(average) => {
            setRoster((current) =>
              current.map((player) => (player.id === voting.id ? { ...player, voteAverage: average } : player)),
            );
            setVoting((current) => (current ? { ...current, voteAverage: average } : current));
            setFlippedId(voting.id);
          }}
        />
      ) : null}

      {editing ? (
        <PlayerDetailDialog
          rachaId={currentRachaId}
          player={editing}
          onClose={() => setEditing(null)}
          onSaved={() => window.location.reload()}
          onPhotoReplaced={(photoUrl) => {
            setRoster((current) =>
              current.map((player) => (player.id === editing.id ? { ...player, photoUrl } : player)),
            );
            setEditing((current) => (current ? { ...current, photoUrl } : current));
          }}
        />
      ) : null}

      <CameraDialog
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={applyPhoto}
      />
    </div>
  );
}
