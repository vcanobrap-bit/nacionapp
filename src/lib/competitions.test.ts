import assert from "node:assert/strict";
import { test } from "node:test";
import { competitionKey, isMunicipal, leagueRound, municipalPhase } from "./competitions";

test("las dos ruedas de Caupolicán comparten tabla solo dentro de su temporada", () => {
  const first = { id: "primera", name: "Asociación Caupolicán · Primera rueda", year: 2026 };
  const second = { id: "segunda", name: "Caupolican Rueda II", year: 2026 };
  assert.equal(competitionKey(first), competitionKey(second));
  assert.notEqual(competitionKey(first), competitionKey({ ...second, year: 2025 }));
  assert.equal(leagueRound(first.name), 1);
  assert.equal(leagueRound(second.name), 2);
});

test("la copa comunal tiene fases propias y reconoce el cruce inaugural de 2026", () => {
  assert.equal(isMunicipal("Copa Comunal de Fútbol Femenino"), true);
  assert.equal(isMunicipal("Asociación Caupolicán"), false);
  assert.equal(municipalPhase(null, "Arturo Prat", 2026), "Primera fase");
  assert.equal(municipalPhase(null, "Arturo Prat", 2027), "Fase por confirmar");
  assert.equal(municipalPhase(5, "Arturo Prat", 2026), "Tercer lugar");
});
