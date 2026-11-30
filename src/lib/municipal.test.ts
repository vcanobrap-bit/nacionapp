import assert from "node:assert/strict";
import { test } from "node:test";
import { municipalBracket, updateMunicipalState } from "./municipal";

const matches = [{
  round: 1, opponent: "CD Arturo Prat", status: "FINISHED", result: "WIN",
  homeScore: 2, awayScore: 1,
}];
function seed(values: Record<string, string>, ownMatches = matches) {
  return Object.entries(values).reduce((state, [key, value]) =>
    updateMunicipalState(state, key, value, ownMatches, 2026), {});
}
const first = {
  "first-0": "Chiguayante Sur",
  "first-1": "Unión Angamos",
  "first-2": "Jackson",
  "first-4": "San Pablo",
  bestFirst: "Magallanes",
};

test("Nacional se toma del partido y los ganadores y mejor perdedor forman la segunda fase", () => {
  const bracket = municipalBracket(seed({ ...first, "first-3": "Arturo Prat" }), matches, 2026);
  assert.equal(bracket.fixtures[3].winner, "Nacional");
  assert.equal(bracket.fixtures[3].loser, "Arturo Prat");
  assert.equal(bracket.fixtures.find((match) => match.id === "second-1")?.away, "Nacional");
  assert.equal(bracket.fixtures.find((match) => match.id === "second-2")?.away, "Magallanes");
});

test("corregir un ganador borra los resultados posteriores y el cupo inválido", () => {
  const state = {
    ...first, "second-0": "Chiguayante Sur", "second-1": "Nacional",
    "second-2": "San Pablo", bestSecond: "Jackson", "third-0": "Nacional",
  };
  const next = updateMunicipalState(seed(state), "first-0", "Magallanes", matches, 2026);
  assert.equal(next["second-0"], undefined);
  assert.equal(next.bestFirst, undefined);
  assert.equal(next.bestSecond, undefined);
  assert.equal(next["third-0"], undefined);
});

test("un resultado corregido de Nacional prevalece sobre el cuadro guardado", () => {
  const corrected = matches.map((match) => ({ ...match, result: "LOSS" }));
  const bracket = municipalBracket(seed(first), corrected, 2026);
  assert.equal(bracket.fixtures[3].winner, "Arturo Prat");
  assert.equal(bracket.fixtures.find((match) => match.id === "second-1")?.away, "Arturo Prat");
});

test("la derrota en semifinales lleva al tercer lugar", () => {
  const values = {
    ...first, "second-0": "Chiguayante Sur", "second-1": "Nacional",
    "second-2": "San Pablo", bestSecond: "Jackson",
    "third-0": "Chiguayante Sur", "third-1": "Jackson",
  };
  const ownMatches = [
    ...matches,
    { ...matches[0], round: 2, opponent: "Jackson", result: "WIN" },
    { ...matches[0], round: 3, opponent: "Chiguayante Sur", result: "LOSS" },
  ];
  const bracket = municipalBracket(seed(values, ownMatches), ownMatches, 2026);
  assert.equal(bracket.fixtures.find((match) => match.id === "third-place")?.home, "Nacional");
});


test("cambiar el resultado de Nacional invalida un ganador guardado con otro rival", () => {
  const ownMatches = [
    ...matches,
    { ...matches[0], round: 2, opponent: "Jackson", result: "LOSS" },
  ];
  const saved = seed({ ...first, "second-0": "Chiguayante Sur", "second-1": "Jackson" }, ownMatches);
  const corrected = ownMatches.map((match) => match.round === 1 ? { ...match, result: "LOSS" } : match);
  const bracket = municipalBracket(saved, corrected, 2026);
  assert.equal(bracket.fixtures.find((match) => match.id === "second-1")?.winner, null);
});
