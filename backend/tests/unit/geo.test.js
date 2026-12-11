const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const { LOS_MOCHIS, dentroDeLosMochis } = require("../../src/constants/geo");
const { sectorDe } = require("../../src/controllers/reportesController");

const { latMin, latMax, lngMin, lngMax } = LOS_MOCHIS.bounds;

test("el centro de Los Mochis está dentro de la cobertura", () => {
  assert.ok(dentroDeLosMochis(LOS_MOCHIS.center.lat, LOS_MOCHIS.center.lng));
});

test("los límites son inclusivos", () => {
  assert.ok(dentroDeLosMochis(latMin, lngMin));
  assert.ok(dentroDeLosMochis(latMax, lngMax));
});

test("coordenadas fuera de la ciudad se rechazan", () => {
  assert.equal(dentroDeLosMochis(19.4326, -99.1332), false); // CDMX
  assert.equal(dentroDeLosMochis(latMax + 0.001, LOS_MOCHIS.center.lng), false);
  assert.equal(dentroDeLosMochis(LOS_MOCHIS.center.lat, lngMin - 0.001), false);
});

test("acepta coordenadas como texto (multipart)", () => {
  assert.ok(dentroDeLosMochis("25.7915", "-108.9875"));
});

test("valores no numéricos se rechazan", () => {
  assert.equal(dentroDeLosMochis("abc", "-108.98"), false);
  assert.equal(dentroDeLosMochis(undefined, undefined), false);
  assert.equal(dentroDeLosMochis(NaN, -108.98), false);
  assert.equal(dentroDeLosMochis(Infinity, -108.98), false);
});

test("sectorDe clasifica por cuadrante respecto al centro", () => {
  const { lat, lng } = LOS_MOCHIS.center;
  assert.equal(sectorDe(lat, lng), "Centro");
  assert.equal(sectorDe(lat + 0.02, lng + 0.02), "Centro"); // umbral inclusivo
  assert.equal(sectorDe(lat + 0.05, lng), "Norte");
  assert.equal(sectorDe(lat - 0.05, lng), "Sur");
  assert.equal(sectorDe(lat, lng + 0.05), "Oriente");
  assert.equal(sectorDe(lat, lng - 0.05), "Poniente");
  assert.equal(sectorDe(String(lat), String(lng)), "Centro");
});

// mysql2 deja el pool vivo aunque no se use: se cierra para que el proceso termine.
after(() => require("../../src/config/db").end());
