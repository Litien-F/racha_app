"use client";

import { FormEvent, useMemo, useState } from "react";
import type { RankingRow } from "@/domain/ranking";
import {
  TTB_ANDROID_PKG,
  TTB_WEB,
  formatVideoDate,
  localDateValue,
  uniqueSortedDates,
  videoMatchesQuery,
  type Video,
} from "@/domain/video";
import styles from "./VideosPanel.module.css";

function openToTheBox() {
  const ua = navigator.userAgent || "";
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua);

  if (android) {
    const fallback = encodeURIComponent(TTB_WEB);
    window.location.href = `intent://#Intent;package=${TTB_ANDROID_PKG};action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=${fallback};end`;
    return;
  }

  if (ios) {
    let left = false;
    const onHide = () => {
      left = true;
    };
    document.addEventListener("visibilitychange", onHide, { once: true });
    window.addEventListener("pagehide", onHide, { once: true });
    window.location.href = "tothebox://";
    window.setTimeout(() => {
      if (!left && !document.hidden) {
        window.location.href = TTB_WEB;
      }
    }, 1400);
    return;
  }

  window.open(TTB_WEB, "_blank", "noopener,noreferrer");
}

function videosHref(rachaId: string, date: string) {
  return `/rachas/${rachaId}?tab=videos&date=${date}`;
}

export function VideosPanel({
  rachaId,
  videos,
  selectedDate,
  dayGoals,
  matchDates,
}: {
  rachaId: string;
  videos: Video[];
  selectedDate: string;
  dayGoals: RankingRow[];
  matchDates: string[];
}) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [query, setQuery] = useState("");
  const today = localDateValue();
  const searching = query.trim().length > 0;

  const dayChips = useMemo(
    () => uniqueSortedDates([today, selectedDate, ...matchDates, ...videos.map((video) => video.recordedAt)]).slice(0, 8),
    [matchDates, selectedDate, today, videos],
  );

  const visibleVideos = useMemo(() => {
    const byQuery = videos.filter((video) => videoMatchesQuery(video, query));
    if (searching) return byQuery;
    return byQuery.filter((video) => video.recordedAt === selectedDate);
  }, [query, searching, selectedDate, videos]);

  function goToDate(date: string) {
    if (!date) return;
    window.location.href = videosHref(rachaId, date);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") || "").trim();
    const url = String(form.get("url") || "").trim();
    const recordedAt = String(form.get("recordedAt") || "").trim();

    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/rachas/${rachaId}/videos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, url, recordedAt }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Não foi possível adicionar o vídeo.");
        return;
      }
      window.location.href = videosHref(rachaId, recordedAt || selectedDate);
    } catch {
      setError("Não foi possível adicionar o vídeo.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteVideo(video: Video) {
    if (!window.confirm(`Apagar o vídeo "${video.title}" deste racha?`)) return;
    setDeletingId(video.id);
    setError("");
    try {
      const response = await fetch(`/api/rachas/${rachaId}/videos/${video.id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Não foi possível apagar o vídeo.");
        return;
      }
      window.location.reload();
    } catch {
      setError("Não foi possível apagar o vídeo.");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <div className={styles.stack}>
      <h2>Vídeos</h2>
      <div className={styles.ttb}>
        <div>
          <b>To The Box</b>
          <p className={styles.muted}>Abre o app se estiver instalado. Senão, abre o login no navegador.</p>
        </div>
        <button type="button" className={styles.primary} onClick={openToTheBox}>
          Abrir To The Box
        </button>
      </div>

      <section className={styles.day} aria-labelledby="video-day-label">
        <div className={styles.dayHead}>
          <div>
            <label id="video-day-label" htmlFor="video-day">
              Dia
            </label>
            <input
              id="video-day"
              type="date"
              value={selectedDate}
              onChange={(event) => goToDate(event.target.value)}
            />
          </div>
          <p className={styles.muted}>Escolha o dia para ver os gols e os vídeos daquela data.</p>
        </div>
        <div className={styles.chips} role="group" aria-label="Dias com racha ou vídeo">
          {dayChips.map((date) => (
            <button
              key={date}
              type="button"
              className={styles.chip}
              aria-pressed={date === selectedDate}
              onClick={() => goToDate(date)}
            >
              {date === today ? "Hoje" : formatVideoDate(date)}
            </button>
          ))}
        </div>
        <div className={styles.goals}>
          <h3>Gols de {formatVideoDate(selectedDate)}</h3>
          {dayGoals.length === 0 ? (
            <p className={styles.muted}>Nenhum gol lançado neste dia.</p>
          ) : (
            <ul>
              {dayGoals.map((row) => (
                <li key={row.playerId}>
                  <span>{row.name}</span>
                  <b>
                    {row.goals} {row.goals === 1 ? "gol" : "gols"}
                  </b>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className={styles.searchBox}>
        <label htmlFor="video-search">Pesquisar vídeo</label>
        <input
          id="video-search"
          className={styles.search}
          type="search"
          placeholder="Título do vídeo"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoComplete="off"
        />
      </div>

      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <div className={styles.fieldTitle}>
          <label htmlFor="vt">Título</label>
          <input id="vt" name="title" maxLength={60} />
        </div>
        <div className={styles.fieldDate}>
          <label htmlFor="vd">Data do vídeo</label>
          <input id="vd" name="recordedAt" type="date" defaultValue={selectedDate} required />
        </div>
        <div className={styles.fieldUrl}>
          <label htmlFor="vu">Link (https)</label>
          <input id="vu" name="url" type="url" placeholder="https://..." />
        </div>
        <button className={styles.primary} type="submit" disabled={saving}>
          {saving ? "Salvando..." : "Adicionar"}
        </button>
      </form>
      <p className={styles.error} role="alert">
        {error}
      </p>
      {visibleVideos.length === 0 ? (
        <p className={styles.muted}>
          {searching
            ? "Nenhum vídeo encontrado."
            : videos.length === 0
              ? "Nenhum vídeo cadastrado ainda."
              : "Nenhum vídeo neste dia."}
        </p>
      ) : (
        <div className={styles.grid}>
          {visibleVideos.map((video) => (
            <article key={video.id} className={styles.video}>
              <a
                className={styles.thumb}
                href={video.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Reproduzir ${video.title}`}
              >
                ▶
              </a>
              <div className={styles.meta}>
                <a className={styles.title} href={video.url} target="_blank" rel="noopener noreferrer">
                  {video.title}
                </a>
                <div className={styles.muted}>{formatVideoDate(video.recordedAt)}</div>
                <div className={styles.actions}>
                  <a href={video.url} target="_blank" rel="noopener noreferrer">
                    Abrir link
                  </a>
                  <button
                    type="button"
                    className={styles.danger}
                    onClick={() => deleteVideo(video)}
                    disabled={deletingId === video.id}
                  >
                    {deletingId === video.id ? "Apagando..." : "Apagar"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
