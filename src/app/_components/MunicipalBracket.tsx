import type { MatchData } from "../page";
import { municipal2026Opening, municipalPhase, municipalPhases } from "@/lib/competitions";

const qualifyingRounds = [
  { title: municipalPhases[2], text: "5 ganadores de la primera fase y el mejor perdedor", fixtures: 3 },
  { title: municipalPhases[3], text: "3 ganadores de la segunda fase y el mejor perdedor", fixtures: 2 },
];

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

export default function MunicipalBracket({ name, year, matches }: {
  name: string;
  year: number;
  matches: MatchData[];
}) {
  const sortedMatches = [...matches].sort((a, b) => a.date.localeCompare(b.date));
  const matchesIn = (phase: string) => sortedMatches.filter(
    (match) => municipalPhase(match.round, match.opponent, year) === phase
  );
  const openingMatches = matchesIn(municipalPhases[1]);
  const otherMatches = year === 2026 ? matchesIn("Fase por confirmar") : sortedMatches;

  return (
    <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <h2 className="font-bold">{name}</h2>
      {year === 2026 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-white/10 p-3">
            <h3 className="text-sm font-bold">Primera fase</h3>
            <ul className="space-y-1.5">
              {municipal2026Opening.map(([home, away]) => (
                <li key={home} className={home === "Nacional"
                  ? "rounded-lg bg-sky-400/10 px-2.5 py-2 text-sm font-semibold text-sky-200"
                  : "rounded-lg bg-white/5 px-2.5 py-2 text-sm text-slate-300"}>
                  {home === "Nacional" && openingMatches.length > 0
                    ? <NationalFixtures matches={openingMatches} year={year} showPhase={false} />
                    : `${home} vs. ${away}`}
                </li>
              ))}
            </ul>
          </div>
          {qualifyingRounds.map(({ title, text, fixtures }) => {
            const nationalMatches = matchesIn(title);
            const unknownFixtures = Math.max(0, fixtures - nationalMatches.length);
            return (
              <div key={title} className="space-y-2 rounded-xl border border-white/10 p-3">
                <h3 className="text-sm font-bold">{title}</h3>
                <p className="text-xs text-slate-300">{text}</p>
                <NationalFixtures matches={nationalMatches} year={year} showPhase={false} />
                {Array.from({ length: unknownFixtures }, (_, index) => (
                  <p key={index} className="rounded-lg bg-white/5 px-2.5 py-2 text-sm text-slate-300">
                    Equipos por confirmar
                  </p>
                ))}
              </div>
            );
          })}
          <div className="space-y-2 rounded-xl border border-white/10 p-3">
            <h3 className="text-sm font-bold">Cuarta fase</h3>
            {[municipalPhases[5], municipalPhases[4]].map((phase) => {
              const nationalMatches = matchesIn(phase);
              return nationalMatches.length > 0 ? (
                <NationalFixtures key={phase} matches={nationalMatches} year={year} />
              ) : (
                <p key={phase} className="rounded-lg bg-white/5 px-2.5 py-2 text-sm text-slate-300">
                  {phase} · Equipos por confirmar
                </p>
              );
            })}
          </div>
        </div>
      )}
      {(otherMatches.length > 0 || year !== 2026) && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold">Partidos de Nacional</h3>
          {otherMatches.length > 0 ? <NationalFixtures matches={otherMatches} year={year} /> : (
            <p className="text-sm text-slate-300">Aún no hay partidos registrados.</p>
          )}
        </div>
      )}
    </section>
  );
}


function NationalFixtures({ matches, year, showPhase = true }: { matches: MatchData[]; year: number; showPhase?: boolean }) {
  return matches.map((match) => (
    <div key={match.id} className="rounded-lg bg-sky-400/10 px-2.5 py-2">
      <MunicipalMatchSummary match={match} year={year} showPhase={showPhase} />
    </div>
  ));
}
