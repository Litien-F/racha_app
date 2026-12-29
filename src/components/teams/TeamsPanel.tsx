"use client";

import { useCallback, useEffect, useState } from "react";
import { PlayerCardBox } from "@/components/player/PlayerCard";
import { formatTeamsSummary, minFieldPlayers } from "@/domain/draw";
import { playerCardOverall, type Player } from "@/domain/player";
import type { Racha } from "@/domain/racha";
import styles from "./TeamsPanel.module.css";

type DrawView = {
  id: string;
  seed: number;
  createdAt: string;
  teams: Player[][];
  bench: Player[];
  goalkeepers: Player[];
  diff: number;
};

export function TeamsPanel({ racha, players }: { racha: Racha; players: Player[] }) {
  const [excluded, setExcluded] = useState<string[]>([]);
  const [copied, setCopied] = useState("");
  const [draw, setDraw] = useState<DrawView | null>(null);
  const [reasons, setReasons] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawing, setDrawing] = useState(false);

  const confirmed = players.filter((player) => player.confirmed);
  const pool = confirmed.filter((player) => !excluded.includes(player.id));
  const field = pool.filter((player) => player.position !== "Goleiro");
  const goalkeepers = pool.filter((player) => player.position === "Goleiro");
  const need = minFieldPlayers(racha.format);

  const summary = draw
    ? formatTeamsSummary({
        rachaName: racha.name,
        teams: draw.teams,
        goalkeepers: draw.goalkeepers,
        bench: draw.bench,
        diff: draw.diff,
      })
    : "";

  const requestDraw = useCallback(
    async (excludedIds: string[]) => {
      setDrawing(true);
      setCopied("");
      try {
        const response = await fetch(`/api/rachas/${racha.id}/draws`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ excludedIds }),
        });
        const payload = (await response.json().catch(() => null)) as
          | { draw?: DrawView; error?: string; reasons?: string[] }
          | null;
        if (!response.ok || !payload?.draw) {
          setReasons(
            payload?.reasons?.length
              ? payload.reasons
              : [payload?.error || "Não foi possível confirmar o sorteio."],
          );
          return false;
        }
        setDraw(payload.draw);
        setReasons([]);
        return true;
      } catch {
        setReasons(["Não foi possível falar com o servidor para sortear os times."]);
        return false;
      } finally {
        setDrawing(false);
        setLoading(false);
      }
    },
    [racha.id],
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const query = excluded.map((id) => `excluded=${encodeURIComponent(id)}`).join("&");
        const response = await fetch(`/api/rachas/${racha.id}/draws${query ? `?${query}` : ""}`);
        const payload = (await response.json().catch(() => null)) as { draw?: DrawView | null; error?: string } | null;
        if (cancelled) return;
        if (!response.ok) {
          setReasons([payload?.error || "Não foi possível carregar o último sorteio."]);
          setLoading(false);
          return;
        }
        if (payload?.draw) {
          setDraw(payload.draw);
          setReasons([]);
          setLoading(false);
          return;
        }
        if (field.length >= need) {
          await requestDraw(excluded);
          return;
        }
        setDraw(null);
        setReasons([]);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setReasons(["Não foi possível carregar o último sorteio."]);
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
    // O carregamento inicial usa o elenco confirmado da abertura da aba.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [racha.id]);

  function toggleExcluded(id: string) {
    const next = excluded.includes(id) ? excluded.filter((item) => item !== id) : [...excluded, id];
    setExcluded(next);
    const nextField = confirmed.filter((player) => !next.includes(player.id) && player.position !== "Goleiro");
    if (nextField.length >= need) {
      void requestDraw(next);
    }
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied("Resumo copiado.");
    } catch {
      setCopied("Não foi possível copiar aqui. Selecione o texto do resumo.");
    }
  }

  const confirmedBlock = (
    <>
      <h3>Confirmados ({confirmed.length})</h3>
      <p className={styles.muted}>
        Retire quem não vai jogar e sorteie de novo. O goleiro fica de fora da linha. Cada time precisa de média 5, 4 e 3.
      </p>
      <div className={styles.grid}>
        {confirmed.map((player) => {
          const out = excluded.includes(player.id);
          return (
            <PlayerCardBox key={player.id} player={player} dimmed={out}>
              <button type="button" className={styles.presence} aria-pressed={!out} onClick={() => toggleExcluded(player.id)}>
                {out ? "Retirado" : "No sorteio"}
              </button>
            </PlayerCardBox>
          );
        })}
      </div>
    </>
  );

  const gkNote = goalkeepers.length ? (
    <div className={styles.notice}>Goleiros fora da linha: {goalkeepers.map((player) => player.name).join(", ")}</div>
  ) : (
    <div className={styles.notice}>Nenhum goleiro confirmado. A linha segue sem goleiro.</div>
  );

  const warning = reasons.length ? (
    <div className={styles.warning} role="alert">
      <b>O sorteio não foi confirmado.</b>
      <p>As regras não puderam ser cumpridas com o elenco atual. Nenhum time novo foi gravado.</p>
      <ul>
        {reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </div>
  ) : null;

  if (field.length < need) {
    return (
      <div className={styles.stack}>
        <h2>Times sorteados</h2>
        <div className={styles.notice} role="status">
          <b>Ainda não dá para sortear.</b>
          <br />
          São necessários {need} jogadores de linha e há {field.length}. Faltam {need - field.length}. O goleiro não entra
          nessa conta. Confirme jogadores na aba Jogadores.
        </div>
        {gkNote}
        {confirmedBlock}
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.stack}>
        <h2>Times sorteados</h2>
        <div className={styles.notice} role="status">
          Carregando o sorteio…
        </div>
        {confirmedBlock}
      </div>
    );
  }

  return (
    <div className={styles.stack}>
      <div className={styles.head}>
        <div>
          <h2>Times sorteados</h2>
          <p className={styles.muted}>
            {draw
              ? `Sorteio confirmado com ${field.length} na linha · ${draw.teams.length} times de ${racha.format} · equilíbrio ${draw.diff.toFixed(2)}`
              : `Pronto para sortear com ${field.length} na linha.`}
          </p>
        </div>
        <button
          type="button"
          className={styles.primary}
          disabled={drawing}
          onClick={() => {
            void requestDraw(excluded);
          }}
        >
          {drawing ? "Sorteando…" : draw ? "Sortear novamente" : "Sortear times"}
        </button>
      </div>
      {warning}
      {draw ? (
        <>
          <div className={styles.teams}>
            {draw.teams.map((team, index) => (
              <article key={index} className={styles.team}>
                <div className={styles.head}>
                  <h3>Time {index + 1}</h3>
                  <span className={styles.muted}>
                    {team.length} na linha · Média{" "}
                    {(team.reduce((sum, player) => sum + playerCardOverall(player), 0) / team.length).toFixed(2)}
                  </span>
                </div>
                <ul>
                  {[...team]
                    .sort((a, b) => playerCardOverall(b) - playerCardOverall(a))
                    .map((player) => (
                      <li key={player.id}>
                        <span>
                          {player.name} <span className={styles.muted}>{player.position}</span>
                        </span>
                        <b>{playerCardOverall(player).toFixed(1)}</b>
                      </li>
                    ))}
                </ul>
              </article>
            ))}
          </div>
          {gkNote}
          {draw.bench.length ? (
            <div className={styles.notice}>Aguardando: {draw.bench.map((player) => player.name).join(", ")}</div>
          ) : null}
        </>
      ) : (
        gkNote
      )}
      {confirmedBlock}
      {draw ? (
        <>
          <div className={styles.head}>
            <h3>Resumo</h3>
            <button type="button" className={styles.primary} onClick={copySummary}>
              Copiar texto
            </button>
          </div>
          {copied ? <p className={styles.muted}>{copied}</p> : null}
          <pre className={styles.summary}>{summary}</pre>
        </>
      ) : null}
    </div>
  );
}
