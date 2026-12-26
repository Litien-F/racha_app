"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import { PlayerCard, PlayerCardBox } from "@/components/player/PlayerCard";
import {
  emptyFriendly,
  friendlyNamesError,
  friendlyRoster,
  friendlySummary,
  pickTeamFromPool,
  playersByIds,
  type FriendlyState,
} from "@/domain/friendly";
import { playerOverall, type Player } from "@/domain/player";
import type { Racha } from "@/domain/racha";
import styles from "./FriendlyPanel.module.css";

function byOverall(a: Player, b: Player) {
  return playerOverall(b.attributes) - playerOverall(a.attributes) || a.name.localeCompare(b.name);
}

export function FriendlyPanel({ racha, players }: { racha: Racha; players: Player[] }) {
  const confirmed = players.filter((player) => player.confirmed);
  const [state, setState] = useState<FriendlyState>(() => emptyFriendly(racha.format));
  const [copied, setCopied] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const roster1 = friendlyRoster(players, state.team1, state.bench1, state.mode, state.line);
  const roster2 = friendlyRoster(players, state.team2, state.bench2, state.mode, state.line);
  const summary = useMemo(
    () =>
      friendlySummary({
        name1: state.name1,
        name2: state.name2,
        internal: Boolean(state.internal),
        roster1,
        roster2,
      }),
    [state.name1, state.name2, state.internal, roster1, roster2],
  );

  function update(patch: Partial<FriendlyState> | ((current: FriendlyState) => Partial<FriendlyState>)) {
    setState((current) => ({ ...current, ...(typeof patch === "function" ? patch(current) : patch) }));
  }

  function reset() {
    setState(emptyFriendly(racha.format));
    setCopied("");
    setPendingId(null);
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied("Resumo copiado.");
    } catch {
      setCopied("Não foi possível copiar aqui. Selecione o texto do resumo.");
    }
  }

  function toggleApt(playerId: string, side: 1 | 2) {
    update((current) => {
      if (side === 2 && current.apt1.includes(playerId)) return {};
      const key = side === 1 ? "apt1" : "apt2";
      const list = current[key];
      return {
        [key]: list.includes(playerId) ? list.filter((id) => id !== playerId) : [...list, playerId],
        error: "",
      };
    });
  }

  function formAuto() {
    if (!state.apt1.length) {
      update({ error: `Marque ao menos um jogador apto para ${state.name1}.` });
      return;
    }
    if (state.internal && !state.apt2.length) {
      update({ error: `Marque ao menos um jogador apto para ${state.name2}.` });
      return;
    }
    const first = pickTeamFromPool(playersByIds(players, state.apt1), state.line, state.name1);
    if ("error" in first) {
      update({ error: first.error });
      return;
    }
    let team2: string[] = [];
    let bench2: string[] = [];
    if (state.internal) {
      const second = pickTeamFromPool(playersByIds(players, state.apt2), state.line, state.name2);
      if ("error" in second) {
        update({ error: second.error });
        return;
      }
      team2 = second.team.map((player) => player.id);
      bench2 = second.bench.map((player) => player.id);
    }
    update({
      team1: first.team.map((player) => player.id),
      bench1: first.bench.map((player) => player.id),
      team2,
      bench2,
      step: "result",
      error: "",
    });
  }

  function pickManual(playerId: string) {
    if (!state.internal) {
      update((current) => ({
        team1: current.team1.includes(playerId)
          ? current.team1.filter((id) => id !== playerId)
          : [...current.team1, playerId],
      }));
      return;
    }
    setPendingId(playerId);
    dialogRef.current?.showModal();
  }

  function assignTeam(side: 1 | 2) {
    if (!pendingId) return;
    const team1 = state.team1.filter((id) => id !== pendingId);
    const team2 = state.team2.filter((id) => id !== pendingId);
    (side === 1 ? team1 : team2).push(pendingId);
    update({ team1, team2 });
    setPendingId(null);
    dialogRef.current?.close();
  }

  function unassignTeam() {
    if (!pendingId) return;
    update({
      team1: state.team1.filter((id) => id !== pendingId),
      team2: state.team2.filter((id) => id !== pendingId),
    });
    setPendingId(null);
    dialogRef.current?.close();
  }

  function onLineSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(new FormData(event.currentTarget).get("line"));
    if (!Number.isInteger(value) || value < 3 || value > 10) {
      update({ error: "Informe de 3 a 10 jogadores na linha." });
      return;
    }
    update({ line: value, step: "apt1", error: "" });
  }

  const pendingPlayer = pendingId ? players.find((player) => player.id === pendingId) : null;
  const showManualSummary = state.internal ? state.team1.length > 0 && state.team2.length > 0 : state.team1.length > 0;

  return (
    <div className={styles.stack}>
      {state.step === "kind" ? (
        <>
          <h2>Amistosos</h2>
          <p className={styles.muted}>Monte o amistoso. O sorteio do racha continua na aba Times.</p>
          <p>
            <b>O amistoso é entre os próprios jogadores do racha?</b>
          </p>
          <div className={styles.choice}>
            <button type="button" className={styles.primary} onClick={() => update({ internal: true, step: "setup", error: "" })}>
              Sim, entre nós
            </button>
            <button type="button" className={styles.btn} onClick={() => update({ internal: false, step: "setup", error: "" })}>
              Não, contra outro time
            </button>
          </div>
        </>
      ) : null}

      {state.step === "setup" ? (
        <>
          <h2>Amistosos</h2>
          <p className={styles.muted}>
            {state.internal ? "Os dois times saem dos jogadores deste racha." : "Informe o nome do time do racha e do adversário."}
          </p>
          <div className={styles.names}>
            <div>
              <label htmlFor="fn1">{state.internal ? "Nome do time 1" : "Nome do time do racha"}</label>
              <input id="fn1" maxLength={24} value={state.name1} onChange={(event) => update({ name1: event.target.value })} />
            </div>
            <div>
              <label htmlFor="fn2">{state.internal ? "Nome do time 2" : "Nome do adversário"}</label>
              <input id="fn2" maxLength={24} value={state.name2} onChange={(event) => update({ name2: event.target.value })} />
            </div>
          </div>
          <p className={styles.error} role="alert">
            {state.error}
          </p>
          <p>
            <b>Deixar a máquina escolher o time com base nos dados ou você quer escolher?</b>
          </p>
          <div className={styles.choice}>
            <button
              type="button"
              className={styles.primary}
              onClick={() => {
                const error = friendlyNamesError(state.name1, state.name2);
                if (error) {
                  update({ error });
                  return;
                }
                update({
                  name1: state.name1.trim(),
                  name2: state.name2.trim(),
                  mode: "auto",
                  step: "line",
                  line: racha.format,
                  apt1: [],
                  apt2: [],
                  error: "",
                });
              }}
            >
              A máquina escolhe
            </button>
            <button
              type="button"
              className={styles.btn}
              onClick={() => {
                const error = friendlyNamesError(state.name1, state.name2);
                if (error) {
                  update({ error });
                  return;
                }
                update({
                  name1: state.name1.trim(),
                  name2: state.name2.trim(),
                  mode: "manual",
                  step: "manual",
                  line: racha.format,
                  team1: [],
                  team2: [],
                  bench1: [],
                  bench2: [],
                  error: "",
                });
              }}
            >
              Eu escolho
            </button>
          </div>
          <button type="button" className={styles.btn} onClick={() => update({ step: "kind", error: "" })}>
            Voltar
          </button>
        </>
      ) : null}

      {state.step === "line" ? (
        <>
          <h2>Amistosos</h2>
          <p className={styles.muted}>
            {state.name1} x {state.name2}
          </p>
          <form className={styles.panel} onSubmit={onLineSubmit} noValidate>
            <div>
              <label htmlFor="fline">Quantos jogadores na linha?</label>
              <input id="fline" name="line" type="number" min={3} max={10} step={1} defaultValue={state.line} />
              <p className={styles.muted}>
                Não inclui o goleiro. Depois você marca quem está apto para cada time. A máquina escolhe os melhores overalls, com
                no mínimo 1 jogador de cada posição. A média de um time pode ficar mais forte que a do outro.
              </p>
            </div>
            <p className={styles.error} role="alert">
              {state.error}
            </p>
            <div className={styles.head}>
              <button type="button" className={styles.btn} onClick={() => update({ step: "setup", error: "" })}>
                Voltar
              </button>
              <button className={styles.primary} type="submit">
                Continuar
              </button>
            </div>
          </form>
        </>
      ) : null}

      {state.step === "apt1" || state.step === "apt2" ? (
        <AptStep
          state={state}
          confirmed={confirmed}
          onReset={reset}
          onToggle={toggleApt}
          onBack={() => update({ step: state.step === "apt1" ? "line" : "apt1", error: "" })}
          onNext={() => {
            if (state.step === "apt1" && state.internal) {
              if (!state.apt1.length) {
                update({ error: `Marque ao menos um jogador apto para ${state.name1}.` });
                return;
              }
              update({ step: "apt2", error: "" });
              return;
            }
            formAuto();
          }}
        />
      ) : null}

      {state.step === "manual" ? (
        <>
          <div className={styles.head}>
            <div>
              <h2>Amistosos</h2>
              <p className={styles.muted}>
                {state.internal
                  ? `Clique no card e escolha o time de ${state.name1} ou ${state.name2}. `
                  : `Clique no card para colocar ou tirar o jogador de ${state.name1}. `}
                A linha comporta {state.line}; o goleiro fica à parte. Quem passar do limite entra nas reservas.
              </p>
            </div>
            <button type="button" className={styles.btn} onClick={reset}>
              Recomeçar
            </button>
          </div>
          <div className={styles.teams}>
            <TeamCard name={state.name1} roster={roster1} limit={state.line} />
            {state.internal ? (
              <TeamCard name={state.name2} roster={roster2} limit={state.line} />
            ) : (
              <article className={styles.team}>
                <div className={styles.head}>
                  <h3>{state.name2}</h3>
                  <span className={styles.muted}>Adversário</span>
                </div>
                <p className={styles.muted}>Time de fora do racha.</p>
              </article>
            )}
          </div>
          <div className={styles.grid}>
            {confirmed.map((player) => {
              const side = state.team1.includes(player.id) ? 1 : state.team2.includes(player.id) ? 2 : 0;
              const label = side === 1 ? state.name1 : side === 2 ? state.name2 : state.internal ? "Escolher time" : "Colocar no time";
              return (
                <button
                  key={player.id}
                  type="button"
                  className={`${styles.pick} ${side === 1 ? styles.t1 : ""} ${side === 2 ? styles.t2 : ""}`}
                  onClick={() => pickManual(player.id)}
                >
                  <PlayerCard player={player} />
                  <span className={styles.presence} aria-pressed={Boolean(side)}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
          {showManualSummary ? (
            <SummaryBlock summary={summary} copied={copied} onCopy={copySummary} />
          ) : (
            <p className={styles.muted}>O resumo aparece quando {state.internal ? "os dois times tiverem" : "o time tiver"} jogadores.</p>
          )}
        </>
      ) : null}

      {state.step === "result" ? (
        <>
          <div className={styles.head}>
            <div>
              <h2>Amistosos</h2>
              <p className={styles.muted}>
                {state.name1} x {state.name2} · {state.mode === "auto" ? "escolha da máquina" : "escolha manual"}
              </p>
            </div>
            <button type="button" className={styles.btn} onClick={reset}>
              Recomeçar
            </button>
          </div>
          <div className={styles.teams}>
            <TeamCard name={state.name1} roster={roster1} limit={state.line} />
            {state.internal ? (
              <TeamCard name={state.name2} roster={roster2} limit={state.line} />
            ) : (
              <article className={styles.team}>
                <div className={styles.head}>
                  <h3>{state.name2}</h3>
                  <span className={styles.muted}>Adversário</span>
                </div>
                <p className={styles.muted}>Time de fora do racha.</p>
              </article>
            )}
          </div>
          <SummaryBlock summary={summary} copied={copied} onCopy={copySummary} />
        </>
      ) : null}

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="teamPickTitle">
        <h2 id="teamPickTitle">De qual time?</h2>
        <p className={styles.muted}>{pendingPlayer?.name}</p>
        <div className={styles.stack}>
          <button type="button" className={styles.primary} onClick={() => assignTeam(1)}>
            {state.name1}
          </button>
          <button type="button" className={styles.primary} onClick={() => assignTeam(2)}>
            {state.name2}
          </button>
          <button type="button" className={styles.btn} onClick={unassignTeam}>
            Tirar do time
          </button>
          <button
            type="button"
            className={styles.btn}
            onClick={() => {
              setPendingId(null);
              dialogRef.current?.close();
            }}
          >
            Cancelar
          </button>
        </div>
      </dialog>
    </div>
  );
}

function AptStep({
  state,
  confirmed,
  onReset,
  onToggle,
  onBack,
  onNext,
}: {
  state: FriendlyState;
  confirmed: Player[];
  onReset: () => void;
  onToggle: (id: string, side: 1 | 2) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const side = state.step === "apt1" ? 1 : 2;
  const name = side === 1 ? state.name1 : state.name2;
  const apt = side === 1 ? state.apt1 : state.apt2;

  return (
    <>
      <div className={styles.head}>
        <div>
          <h2>Amistosos</h2>
          <p className={styles.muted}>Quais jogadores estão aptos para {name}?</p>
        </div>
        <button type="button" className={styles.btn} onClick={onReset}>
          Recomeçar
        </button>
      </div>
      <p className={styles.muted}>
        Marque os aptos. A máquina escolhe entre eles.
        {state.internal ? ` Um jogador apto para ${state.name1} não entra na lista de ${state.name2}.` : ""}
      </p>
      <p className={styles.error} role="alert">
        {state.error}
      </p>
      <div className={styles.grid}>
        {confirmed.map((player) => {
          const on = apt.includes(player.id);
          const taken = side === 2 && state.apt1.includes(player.id);
          if (taken) {
            return (
              <PlayerCardBox key={player.id} player={player} dimmed>
                <span className={styles.presence} aria-pressed={false}>
                  Já apto para {state.name1}
                </span>
              </PlayerCardBox>
            );
          }
          return (
            <button
              key={player.id}
              type="button"
              className={`${styles.pick} ${on ? (side === 1 ? styles.t1 : styles.t2) : ""}`}
              onClick={() => onToggle(player.id, side)}
            >
              <PlayerCard player={player} />
              <span className={styles.presence} aria-pressed={on}>
                {on ? name : "Não apto"}
              </span>
            </button>
          );
        })}
      </div>
      <div className={styles.head}>
        <button type="button" className={styles.btn} onClick={onBack}>
          Voltar
        </button>
        <button type="button" className={styles.primary} onClick={onNext}>
          {state.step === "apt1" && state.internal ? "Continuar" : "Formar times"}
        </button>
      </div>
      <p className={styles.muted}>
        {apt.length} apto{apt.length === 1 ? "" : "s"} para {name}. A linha comporta {state.line}; o que passar disso fica como
        reserva.
      </p>
    </>
  );
}

function TeamCard({
  name,
  roster,
  limit,
}: {
  name: string;
  roster: { gk: Player | null; line: Player[]; bench: Player[] };
  limit: number;
}) {
  const average = roster.line.length
    ? (roster.line.reduce((sum, player) => sum + playerOverall(player.attributes), 0) / roster.line.length).toFixed(2)
    : "—";

  return (
    <article className={styles.team}>
      <div className={styles.head}>
        <h3>{name}</h3>
        <span className={styles.muted}>
          {roster.line.length}/{limit} na linha · Média {average}
        </span>
      </div>
      <h4>Goleiro</h4>
      <RosterList players={roster.gk ? [roster.gk] : []} empty="Nenhum goleiro ainda." />
      <h4 className={styles.lineTitle}>Linha</h4>
      <RosterList players={[...roster.line].sort(byOverall)} empty="Nenhum jogador ainda." />
      {roster.bench.length ? (
        <>
          <h4 className={styles.benchTitle}>Reservas</h4>
          <RosterList players={roster.bench} empty="" bench />
        </>
      ) : null}
    </article>
  );
}

function RosterList({ players, empty, bench }: { players: Player[]; empty: string; bench?: boolean }) {
  if (!players.length) {
    return (
      <ul>
        <li className={styles.muted}>{empty}</li>
      </ul>
    );
  }
  return (
    <ul className={bench ? styles.bench : undefined}>
      {players.map((player) => (
        <li key={player.id}>
          <span>
            {player.name} <span className={styles.muted}>{player.position}</span>
          </span>
          <b>{playerOverall(player.attributes).toFixed(1)}</b>
        </li>
      ))}
    </ul>
  );
}

function SummaryBlock({ summary, copied, onCopy }: { summary: string; copied: string; onCopy: () => void }) {
  return (
    <>
      <div className={styles.head}>
        <h3>Resumo</h3>
        <button type="button" className={styles.primary} onClick={onCopy}>
          Copiar texto
        </button>
      </div>
      {copied ? <p className={styles.muted}>{copied}</p> : null}
      <pre className={styles.summary}>{summary}</pre>
    </>
  );
}
