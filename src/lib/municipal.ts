import { municipal2026Opening, municipalPhase, municipalPhases } from "./competitions";

export type MunicipalState = Record<string, string>;
type OwnMatch = {
  round: number | null;
  opponent: string;
  status: string;
  result: string | null;
  homeScore: number | null;
  awayScore: number | null;
};

export type MunicipalFixture = {
  id: string;
  phase: number;
  home: string | null;
  away: string | null;
  winner: string | null;
  loser: string | null;
  ownMatch: OwnMatch | null;
  fromMatch: boolean;
};

export function readMunicipalState(value: unknown): MunicipalState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string"
  ));
}

function teamKey(name: string) {
  return name.normalize("NFD").replace(/\p{Diacritic}/gu, "")
    .toLowerCase().replace(/\b(?:c\.?d\.?|club|deportivo)\b/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/** El afiche define los cruces por posición, con un cupo de mejor perdedor
 * después de cada una de las dos primeras fases. Los resultados de Nacional
 * siempre se leen desde Match, incluso cuando se corrigen posteriormente.
 */
export function municipalBracket(state: MunicipalState, matches: OwnMatch[], year: number) {
  const fixtures: MunicipalFixture[] = [];

  function fixture(id: string, phase: number, home: string | null, away: string | null) {
    const opponent = home === "Nacional" ? away : away === "Nacional" ? home : null;
    const ownMatch = opponent ? matches.find((match) =>
      teamKey(match.opponent) === teamKey(opponent) &&
      municipalPhase(match.round, match.opponent, year) === municipalPhases[phase as keyof typeof municipalPhases]
    ) ?? null : null;
    const fromMatch = Boolean(opponent);
    let winner = home && away && [home, away].includes(state[id]) &&
      state[`${id}:teams`] === JSON.stringify([home, away]) ? state[id] : null;
    if (fromMatch) {
      winner = ownMatch?.status === "FINISHED"
        ? ownMatch.result === "WIN" ? "Nacional" : ownMatch.result === "LOSS" ? opponent : null
        : null;
    }
    const loser = winner ? (winner === home ? away : home) : null;
    const result = { id, phase, home, away, winner, loser, ownMatch, fromMatch };
    fixtures.push(result);
    return result;
  }

  const first = municipal2026Opening.map(([home, away], i) => fixture(`first-${i}`, 1, home, away));
  const firstLosers = first.flatMap((match) => match.loser ? [match.loser] : []);
  const bestFirst = first.every((match) => match.winner) && firstLosers.includes(state.bestFirst)
    ? state.bestFirst : null;
  const second = [
    fixture("second-0", 2, first[0].winner, first[1].winner),
    fixture("second-1", 2, first[2].winner, first[3].winner),
    fixture("second-2", 2, first[4].winner, bestFirst),
  ];
  const secondLosers = second.flatMap((match) => match.loser ? [match.loser] : []);
  const bestSecond = second.every((match) => match.winner) && secondLosers.includes(state.bestSecond)
    ? state.bestSecond : null;
  const third = [
    fixture("third-0", 3, second[0].winner, second[1].winner),
    fixture("third-1", 3, second[2].winner, bestSecond),
  ];
  fixture("final", 4, third[0].winner, third[1].winner);
  fixture("third-place", 5, third[0].loser, third[1].loser);

  return { fixtures, firstLosers, secondLosers, bestFirst, bestSecond,
    firstComplete: first.every((match) => match.winner),
    secondComplete: second.every((match) => match.winner) };
}

/** Se invalidan los resultados posteriores cuando cambia cualquier antecedente,
 * aunque un mismo equipo todavía pudiera ganar el nuevo cruce.
 */
export function updateMunicipalState(
  previous: MunicipalState, key: string, value: string, matches: OwnMatch[], year: number
) {
  const next = { ...previous, [key]: value };
  const selectedFixture = municipalBracket(previous, matches, year).fixtures.find((match) => match.id === key);
  if (selectedFixture) {
    next[`${key}:teams`] = JSON.stringify([selectedFixture.home, selectedFixture.away]);
  }
  if (!value) delete next[key];
  const before = municipalBracket(previous, matches, year);
  for (const old of before.fixtures) {
    const current = municipalBracket(next, matches, year).fixtures.find((match) => match.id === old.id)!;
    if (current.home !== old.home || current.away !== old.away) {
      delete next[old.id];
      delete next[`${old.id}:teams`];
    }
  }
  const bracket = municipalBracket(next, matches, year);
  if (!bracket.bestFirst) delete next.bestFirst;
  if (!bracket.bestSecond) delete next.bestSecond;
  return next;
}
