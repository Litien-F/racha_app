"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import type { Player } from "@/domain/player";
import { RANKING_PERIODS, type RankingPeriod, type RankingRow } from "@/domain/ranking";
import styles from "./RankingPanel.module.css";

export function RankingPanel({
  rachaId,
  period,
  rows,
  players,
}: {
  rachaId: string;
  period: RankingPeriod;
  rows: RankingRow[];
  players: Player[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const periodLabel = RANKING_PERIODS.find((item) => item.id === period)?.label.toLowerCase() || "semanal";
  const today = new Date();
  const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const playedAt = String(form.get("playedAt") || "");
    const goals = players.map((player) => ({
      playerId: player.id,
      goals: Number(form.get(`g-${player.id}`) || 0),
    }));

    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/rachas/${rachaId}/matches`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playedAt, goals }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Não foi possível lançar os gols.");
        return;
      }
      event.currentTarget.reset();
      router.refresh();
    } catch {
      setError("Não foi possível lançar os gols.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.stack}>
      <div className={styles.head}>
        <h2>Artilheiros</h2>
        <div className={styles.pills} role="group" aria-label="Período">
          {RANKING_PERIODS.map((item) => (
            <a
              key={item.id}
              href={`/rachas/${rachaId}?tab=ranking&period=${item.id}`}
              className={styles.pill}
              aria-current={period === item.id ? "true" : undefined}
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>
      <table className={styles.table}>
        <caption>Jogadores com mais gols no período ({periodLabel}).</caption>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Jogador</th>
            <th scope="col">Posição</th>
            <th scope="col" className={styles.num}>
              Gols
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={4} className={styles.muted}>
                Nenhum gol lançado neste período.
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={row.playerId}>
                <td>
                  <span className={`${styles.medal} ${index === 0 ? styles.gold : ""}`}>{index + 1}</span>
                </td>
                <td>{row.name}</td>
                <td className={styles.muted}>{row.position}</td>
                <td className={styles.num}>
                  <b>{row.goals}</b>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <p className={styles.muted}>Os gols são lançados pelo administrador após cada partida.</p>

      <form className={styles.panel} onSubmit={onSubmit}>
        <h3>Lançar gols da partida</h3>
        <div>
          <label htmlFor="playedAt">Data da partida</label>
          <input id="playedAt" name="playedAt" type="date" required defaultValue={todayValue} />
        </div>
        <div className={styles.goals}>
          {players.map((player) => (
            <label key={player.id}>
              {player.name}
              <input name={`g-${player.id}`} type="number" min={0} max={20} defaultValue={0} />
            </label>
          ))}
        </div>
        <p className={styles.error} role="alert">
          {error}
        </p>
        <button className={styles.primary} type="submit" disabled={saving || players.length === 0}>
          {saving ? "Salvando..." : "Salvar gols"}
        </button>
      </form>
    </div>
  );
}
