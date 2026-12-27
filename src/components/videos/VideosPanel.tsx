"use client";

import { FormEvent, useState } from "react";
import type { Video } from "@/domain/video";
import { openToTheBox } from "./openToTheBox";
import styles from "./VideosPanel.module.css";

export function VideosPanel({ rachaId, videos }: { rachaId: string; videos: Video[] }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") || "").trim();
    const url = String(form.get("url") || "").trim();

    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/rachas/${rachaId}/videos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, url }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Não foi possível adicionar o vídeo.");
        return;
      }
      window.location.reload();
    } catch {
      setError("Não foi possível adicionar o vídeo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.stack}>
      <h2>Vídeos</h2>
      <div className={styles.ttb}>
        <div>
          <b>To The Box</b>
          <p className={styles.muted}>
            No iPhone, o Safari, o Chrome e o Edge abrem a App Store. No Android, o Chrome e o Edge tentam abrir o app e,
            se não abrir, vão para a Play Store. Se a loja também não abrir, abre o login no navegador.
          </p>
        </div>
        <button type="button" className={styles.primary} onClick={openToTheBox}>
          Abrir To The Box
        </button>
      </div>
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <div>
          <label htmlFor="vt">Título</label>
          <input id="vt" name="title" maxLength={60} />
        </div>
        <div>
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
      {videos.length === 0 ? (
        <p className={styles.muted}>Nenhum vídeo cadastrado ainda.</p>
      ) : (
        <div className={styles.grid}>
          {videos.map((video) => (
            <article key={video.id} className={styles.video}>
              <div className={styles.thumb} aria-hidden="true">
                ▶
              </div>
              <div className={styles.meta}>
                <b>{video.title}</b>
                <div className={styles.muted}>Link</div>
                <a href={video.url} target="_blank" rel="noopener noreferrer">
                  Abrir link
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
