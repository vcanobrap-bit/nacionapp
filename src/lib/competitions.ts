type TournamentSeason = { name: string; year: number };

function normalizeCompetitionName(name: string) {
  return name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

export function isMunicipal(name: string) {
  return /\bmunicipal\b|\bcopa comunal\b/.test(normalizeCompetitionName(name));
}

export function isCaupolican(name: string) {
  return /\bcaupolican\b/.test(normalizeCompetitionName(name));
}

export function competitionKey(tournament: TournamentSeason & { id: string }) {
  if (isCaupolican(tournament.name)) return `caupolican-${tournament.year}`;
  return tournament.id;
}

export function competitionName(tournament: TournamentSeason) {
  if (isCaupolican(tournament.name)) return `⚽ Asociación Caupolicán ${tournament.year}`;
  const label = tournament.name.includes(String(tournament.year))
    ? tournament.name
    : `${tournament.name} ${tournament.year}`;
  return isMunicipal(tournament.name) ? `🏆 ${label}` : label;
}

export function leagueRound(name: string) {
  if (!isCaupolican(name)) return null;
  const normalized = normalizeCompetitionName(name);
  if (/\brueda\s+(?:1|i)\b|\b(?:primera|1(?:ra|a|[ª°º])?)\s+rueda\b/.test(normalized)) return 1;
  if (/\brueda\s+(?:2|ii)\b|\b(?:segunda|2(?:da|a|[ª°º])?)\s+rueda\b/.test(normalized)) return 2;
  return null;
}

export const municipalPhases = {
  1: "Primera fase",
  2: "Segunda fase",
  3: "Tercera fase",
  4: "Gran final",
  5: "Tercer lugar",
} as const;

export function municipalPhase(round: number | null, opponent: string, year: number) {
  if (round && Object.hasOwn(municipalPhases, round)) {
    return municipalPhases[round as keyof typeof municipalPhases];
  }
  if (year === 2026 && /\barturo prat\b/.test(normalizeCompetitionName(opponent))) {
    return municipalPhases[1];
  }
  return "Fase por confirmar";
}

export const municipal2026Opening = [
  ["Chiguayante Sur", "Magallanes"],
  ["Unión Angamos", "Maestranza"],
  ["Jackson", "El Tigre"],
  ["Nacional", "Arturo Prat"],
  ["San Pablo", "Ferrobádminton"],
] as const;
