"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { isMunicipal } from "@/lib/competitions";
import { municipalBracket, readMunicipalState, updateMunicipalState } from "@/lib/municipal";

export async function saveMunicipalResult(
  tournamentId: string, version: number, key: string, value: string
): Promise<{ error?: string }> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { error: "No autorizado." };

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId }, include: { matches: true },
  });
  if (!tournament || !isMunicipal(tournament.name) || tournament.year !== 2026) {
    return { error: "Campeonato no disponible." };
  }
  if (tournament.municipalVersion !== version) {
    return { error: "Otra administradora actualizó el cuadro. Recarga para ver los cambios." };
  }
  const state = readMunicipalState(tournament.municipalResults);
  const bracket = municipalBracket(state, tournament.matches, tournament.year);
  const fixture = bracket.fixtures.find((match) => match.id === key);
  const bestLoser = key === "bestFirst" || key === "bestSecond";
  const candidates = key === "bestFirst" ? bracket.firstLosers : bracket.secondLosers;
  const complete = key === "bestFirst" ? bracket.firstComplete : bracket.secondComplete;
  if (bestLoser) {
    if (value && (!complete || !candidates.includes(value))) return { error: "Selecciona un equipo habilitado." };
  } else if (!fixture || fixture.fromMatch || (value && (
    !fixture.home || !fixture.away || ![fixture.home, fixture.away].includes(value)
  ))) {
    return { error: "El cruce no está disponible. El resultado de Nacional se edita en Partidos." };
  }

  const next = updateMunicipalState(state, key, value, tournament.matches, tournament.year);
  const updated = await prisma.tournament.updateMany({
    where: { id: tournamentId, municipalVersion: version },
    data: { municipalResults: next, municipalVersion: { increment: 1 } },
  });
  if (!updated.count) return { error: "El cuadro cambió mientras guardabas. Recarga y vuelve a intentar." };
  revalidatePath("/");
  return {};
}
