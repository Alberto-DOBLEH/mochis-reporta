const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  ESTADOS,
  TRANSICIONES_PERMITIDAS,
  esTransicionValida,
  requiereFechaCierre,
} = require("../../src/constants/estados");

test("cada estado tiene su lista de transiciones", () => {
  assert.deepEqual(
    Object.keys(TRANSICIONES_PERMITIDAS).sort(),
    Object.values(ESTADOS).sort(),
  );
});

test("transiciones permitidas del flujo normal", () => {
  assert.ok(esTransicionValida("PENDIENTE", "EN_PROCESO"));
  assert.ok(esTransicionValida("EN_PROCESO", "COMPLETADO"));
  assert.ok(esTransicionValida("PENDIENTE", "RECHAZADO"));
  assert.ok(esTransicionValida("COMPLETADO", "ARCHIVADO"));
});

test("transiciones prohibidas", () => {
  assert.equal(esTransicionValida("PENDIENTE", "COMPLETADO"), false);
  assert.equal(esTransicionValida("COMPLETADO", "PENDIENTE"), false);
  assert.equal(esTransicionValida("EN_PROCESO", "EN_PROCESO"), false);
  assert.equal(esTransicionValida("RECHAZADO", "EN_PROCESO"), false);
});

for (const terminal of ["RECHAZADO", "ARCHIVADO"]) {
  test(`${terminal} es terminal`, () => {
    for (const estado of Object.values(ESTADOS)) {
      assert.equal(esTransicionValida(terminal, estado), false);
    }
  });
}

test("estados desconocidos nunca son válidos", () => {
  assert.equal(esTransicionValida("INVENTADO", "PENDIENTE"), false);
  assert.equal(esTransicionValida("PENDIENTE", "INVENTADO"), false);
  assert.equal(esTransicionValida(undefined, undefined), false);
});

test("solo los estados cerrados registran fecha de cierre", () => {
  assert.equal(requiereFechaCierre("PENDIENTE"), false);
  assert.equal(requiereFechaCierre("EN_PROCESO"), false);
  assert.equal(requiereFechaCierre("COMPLETADO"), true);
  assert.equal(requiereFechaCierre("RECHAZADO"), true);
  assert.equal(requiereFechaCierre("ARCHIVADO"), true);
});
