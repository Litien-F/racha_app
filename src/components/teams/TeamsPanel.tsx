"use client";

import { useMemo, useState } from "react";
import { PlayerCardBox } from "@/components/player/PlayerCard";
import { drawTeams, formatTeamsSummary, minFieldPlayers } from "@/domain/draw";
import { playerOverall, type Player } from "@/domain/player";
import type { Racha } from "@/domain/racha";
import styles from "./TeamsPanel.module.css";

export function TeamsPanel({ racha, players }: { racha: Racha; players: Player[] }) {
  const [excluded, setExcluded] = useState<string[]>([]);
  const [seed, setSeed] = useState(1);
  const [copied, setCopied] = useState("");

  const confirmed = players.filter((player) => player.confirmed);
  const pool = confirmed.filter((player) => !excluded.includes(player.id));
  const field = pool.filter((player) => player.position !== "Goleiro");
  const goalkeepers = pool.filter((player) => player.position === "Goleiro");
  const need = minFieldPlayers(racha.format);

  const draw = useMemo(() => {
    const available = players.filter(
      (player) => player.confirmed && !excluded.includes(player.id) && player.position !== "Goleiro",
    );
    if (available.length < minFieldPlayers(racha.format)) return null;
    return drawTeams(available, racha.format, seed);
  }, [players, excluded, racha.format, seed]);

  const summary = draw
    ? formatTeamsSummary({
        rachaName: racha.name,
        teams: draw.teams,
        goalkeepers,
        bench: draw.bench,
        diff: draw.diff,
      })
    : "";

  function toggleExcluded(id: string) {
    setExcluded((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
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
        Retire quem não vai jogar; o sorteio é refeito automaticamente e mantém o equilíbrio. O goleiro fica de fora da linha.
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

  if (!draw) {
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

  return (
    <div className={styles.stack}>
      <div className={styles.head}>
        <div>
          <h2>Times sorteados</h2>
          <p className={styles.muted}>
            Sorteio automático com {field.length} na linha · {draw.teams.length} times de {racha.format} · equilíbrio{" "}
            {draw.diff.toFixed(2)}
          </p>
        </div>
        <button type="button" className={styles.primary} onClick={() => setSeed((value) => value + 1)}>
          Sortear novamente
        </button>
      </div>
      <div className={styles.teams}>
        {draw.teams.map((team, index) => (
          <article key={index} className={styles.team}>
            <div className={styles.head}>
              <h3>Time {index + 1}</h3>
              <span className={styles.muted}>
                {team.length} na linha · Média {(team.reduce((sum, player) => sum + playerOverall(player.attributes), 0) / team.length).toFixed(2)}
              </span>
            </div>
            <ul>
              {[...team]
                .sort((a, b) => playerOverall(b.attributes) - playerOverall(a.attributes))
                .map((player) => (
                  <li key={player.id}>
                    <span>
                      {player.name} <span className={styles.muted}>{player.position}</span>
                    </span>
                    <b>{playerOverall(player.attributes).toFixed(1)}</b>
                  </li>
                ))}
            </ul>
          </article>
        ))}
      </div>
      {gkNote}
      {draw.bench.length ? <div className={styles.notice}>Aguardando: {draw.bench.map((player) => player.name).join(", ")}</div> : null}
      {confirmedBlock}
      <div className={styles.head}>
        <h3>Resumo</h3>
        <button type="button" className={styles.primary} onClick={copySummary}>
          Copiar texto
        </button>
      </div>
      {copied ? <p className={styles.muted}>{copied}</p> : null}
      <pre className={styles.summary}>{summary}</pre>
    </div>
  );
}
