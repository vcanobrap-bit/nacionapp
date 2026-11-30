"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { MatchData, TournamentData } from "../page";
import { municipalPhase, municipalPhases } from "@/lib/competitions";
import { municipalBracket } from "@/lib/municipal";
import { saveMunicipalResult } from "@/lib/actions/municipal";

const statusLabels = {
  PENDING: "Por jugar",
  POSTPONED: "Reagendado",
  IN_PROGRESS: "En juego",
  FINISHED: "Finalizado",
};

export function MunicipalMatchSummary({ match, year, showPhase = true }: { match: MatchData; year: number; showPhase?: boolean }) {
  return (
    <>
      {showPhase && <p className="mb-1 text-xs text-slate-400">
        {municipalPhase(match.round, match.opponent, year)}
      </p>}
      <p className="text-base font-semibold leading-snug text-white">
        Nacional vs. {match.opponent}
        {match.status === "FINISHED" && match.homeScore !== null && match.awayScore !== null &&
          ` · ${match.homeScore}–${match.awayScore}`}
      </p>
      <p className="mt-1.5 text-xs text-slate-400">{statusLabels[match.status]}</p>
    </>
  );
}

export default function MunicipalBracket({ tournament, name, matches, isAdmin }: {
  tournament: TournamentData;
  name: string;
  matches: MatchData[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const year = tournament.year;
  const bracket = municipalBracket(tournament.municipalResults, matches, year);

  function save(key: string, value: string) {
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await saveMunicipalResult(tournament.id, tournament.municipalVersion, key, value);
        if (result.error) setMessage(result.error);
        else {
          setMessage("Cuadro actualizado.");
          router.refresh();
        }
      } catch {
        setMessage("No se pudo guardar. Vuelve a intentar.");
      }
    });
  }

  const selectClass = "w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white focus:ring-2 focus:ring-sky-500/40";

  return (
    <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <h2 className="text-sm font-semibold">{name}</h2>
      {message && <p role="status" className="text-xs text-slate-300">{message}</p>}
      {year === 2026 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[1, 2, 3, 5, 4].map((phase) => (
            <div key={phase} className="space-y-2 rounded-xl border border-white/10 p-3">
              <h3 className="text-sm font-medium">{municipalPhases[phase as keyof typeof municipalPhases]}</h3>
              {bracket.fixtures.filter((match) => match.phase === phase).map((fixture) => (
                <div key={fixture.id} className="space-y-2 rounded-lg bg-white/5 px-3 py-2">
                  <p className="text-sm text-slate-200">{fixture.home ?? "Por confirmar"} vs. {fixture.away ?? "Por confirmar"}</p>
                  {fixture.winner && (
                    <div className="text-xs">
                      <p className="text-emerald-300">Ganador · {fixture.winner}</p>
                      <p className="mt-1 text-slate-400">Perdedor · {fixture.loser}</p>
                    </div>
                  )}
                  {fixture.ownMatch && fixture.ownMatch.status === "FINISHED" &&
                    fixture.ownMatch.homeScore !== null && fixture.ownMatch.awayScore !== null && (
                      <p className="text-xs text-slate-300">
                        Nacional {fixture.ownMatch.homeScore}–{fixture.ownMatch.awayScore} {fixture.ownMatch.opponent}
                      </p>
                    )}
                  {fixture.fromMatch && !fixture.winner && (
                    <p className="text-xs text-slate-400">
                      {fixture.ownMatch?.status === "FINISHED" ? "Ganador pendiente de definir en Partidos." : "Resultado pendiente en Partidos."}
                    </p>
                  )}
                  {isAdmin && fixture.home && fixture.away && !fixture.fromMatch && (
                    <label className="block space-y-1 text-xs text-slate-400">
                      <span>Ganador</span>
                      <select aria-label={`Ganador de ${fixture.home} vs. ${fixture.away}`}
                        className={selectClass} disabled={pending}
                        value={fixture.winner ?? ""} onChange={(event) => save(fixture.id, event.target.value)}>
                        <option value="">Por definir</option>
                        <option value={fixture.home}>{fixture.home}</option>
                        <option value={fixture.away}>{fixture.away}</option>
                      </select>
                    </label>
                  )}
                </div>
              ))}
              {(phase === 1 || phase === 2) && (() => {
                const first = phase === 1;
                const selected = first ? bracket.bestFirst : bracket.bestSecond;
                const losers = first ? bracket.firstLosers : bracket.secondLosers;
                const complete = first ? bracket.firstComplete : bracket.secondComplete;
                return (
                  <div className="pt-1">
                    {isAdmin ? (
                      <label className="block space-y-1 text-xs text-slate-400">
                        <span>Mejor perdedor que clasifica</span>
                        <select className={selectClass} disabled={pending || !complete}
                          value={selected ?? ""} onChange={(event) => save(first ? "bestFirst" : "bestSecond", event.target.value)}>
                          <option value="">Por confirmar</option>
                          {losers.map((team) => <option key={team} value={team}>{team}</option>)}
                        </select>
                      </label>
                    ) : <p className="text-xs text-slate-400">Mejor perdedor · {selected ?? "Por confirmar"}</p>}
                  </div>
                );
              })()}
            </div>
          ))}
        </div>
      ) : <p className="text-xs text-slate-400">El cuadro de esta temporada aún no está configurado.</p>}
      {matches.filter((match) => municipalPhase(match.round, match.opponent, year) === "Fase por confirmar").map((match) => (
        <div key={match.id} className="rounded-lg bg-sky-400/10 px-3 py-2">
          <MunicipalMatchSummary match={match} year={year} />
        </div>
      ))}
    </section>
  );
}
