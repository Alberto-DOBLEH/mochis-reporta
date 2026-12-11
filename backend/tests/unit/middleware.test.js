const { test, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "secreto_de_pruebas_unitarias";

const {
  hashDispositivo,
  requiereDispositivo,
} = require("../../src/middleware/dispositivo");
const { verificarToken, requiereRol } = require("../../src/middleware/auth");
const errorHandler = require("../../src/middleware/errorHandler");
const { validarCampos } = require("../../src/middleware/validar");

/** Respuesta falsa de Express que guarda el status y el JSON enviados. */
const respuestaFalsa = () => {
  const res = { statusCode: 200, cuerpo: undefined };
  res.status = (codigo) => {
    res.statusCode = codigo;
    return res;
  };
  res.json = (cuerpo) => {
    res.cuerpo = cuerpo;
    return res;
  };
  return res;
};

/** Ejecuta un middleware y devuelve si llamó a next(). */
const ejecutar = async (middleware, req) => {
  const res = respuestaFalsa();
  let siguio = false;
  await middleware(req, res, () => {
    siguio = true;
  });
  return { res, siguio };
};

describe("requiereDispositivo", () => {
  const VALIDO = "dispositivo-demo-0000000000000001";

  test("guarda el SHA-256, nunca el identificador original", async () => {
    const req = { headers: { "x-dispositivo": VALIDO } };
    const { siguio } = await ejecutar(requiereDispositivo, req);
    assert.ok(siguio);
    assert.equal(req.dispositivo, hashDispositivo(VALIDO));
    assert.match(req.dispositivo, /^[0-9a-f]{64}$/);
    assert.notEqual(req.dispositivo, VALIDO);
  });

  test("recorta espacios alrededor del encabezado", async () => {
    const req = { headers: { "x-dispositivo": `  ${VALIDO}  ` } };
    await ejecutar(requiereDispositivo, req);
    assert.equal(req.dispositivo, hashDispositivo(VALIDO));
  });

  for (const [caso, valor] of [
    ["ausente", undefined],
    ["muy corto", "corto"],
    ["muy largo", "a".repeat(129)],
    ["caracteres no permitidos", `${"a".repeat(32)};DROP`],
  ]) {
    test(`rechaza un identificador ${caso} con 400`, async () => {
      const { res, siguio } = await ejecutar(requiereDispositivo, {
        headers: valor === undefined ? {} : { "x-dispositivo": valor },
      });
      assert.equal(siguio, false);
      assert.equal(res.statusCode, 400);
    });
  }

  test("el hash es determinista", () => {
    assert.equal(hashDispositivo("abc"), hashDispositivo("abc"));
    assert.notEqual(hashDispositivo("abc"), hashDispositivo("abd"));
  });
});

describe("verificarToken (casos que no tocan la base de datos)", () => {
  test("sin encabezado Authorization responde 401", async () => {
    const { res, siguio } = await ejecutar(verificarToken, { headers: {} });
    assert.equal(siguio, false);
    assert.equal(res.statusCode, 401);
  });

  test("un esquema distinto de Bearer responde 401", async () => {
    const { res } = await ejecutar(verificarToken, {
      headers: { authorization: "Basic dXNlcjpwYXNz" },
    });
    assert.equal(res.statusCode, 401);
  });

  test("un token mal formado responde 403", async () => {
    const { res } = await ejecutar(verificarToken, {
      headers: { authorization: "Bearer no.es.jwt" },
    });
    assert.equal(res.statusCode, 403);
    assert.equal(res.cuerpo.error, "Token inválido");
  });

  test("un token firmado con otro secreto responde 403", async () => {
    const token = jwt.sign({ id_usuario: 1, rol: "ADMIN" }, "otro_secreto");
    const { res } = await ejecutar(verificarToken, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(res.statusCode, 403);
  });

  test("un token expirado responde 403 con mensaje de expiración", async () => {
    const token = jwt.sign(
      { id_usuario: 1, rol: "ADMIN", exp: Math.floor(Date.now() / 1000) - 60 },
      process.env.JWT_SECRET,
    );
    const { res } = await ejecutar(verificarToken, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(res.statusCode, 403);
    assert.match(res.cuerpo.error, /expirado/);
  });
});

describe("requiereRol", () => {
  test("deja pasar el rol permitido", async () => {
    const { siguio } = await ejecutar(requiereRol("ADMIN"), {
      usuario: { rol: "ADMIN" },
    });
    assert.ok(siguio);
  });

  test("bloquea otro rol con 403", async () => {
    const { res, siguio } = await ejecutar(requiereRol("ADMIN"), {
      usuario: { rol: "CIUDADANO" },
    });
    assert.equal(siguio, false);
    assert.equal(res.statusCode, 403);
  });

  test("sin usuario autenticado responde 401", async () => {
    const { res } = await ejecutar(requiereRol("ADMIN"), {});
    assert.equal(res.statusCode, 401);
  });
});

describe("errorHandler", () => {
  const req = { method: "GET", originalUrl: "/prueba" };
  const original = { env: process.env.NODE_ENV, error: console.error };

  const manejar = (error, nodeEnv = "test") => {
    process.env.NODE_ENV = nodeEnv;
    console.error = () => {};
    try {
      const res = respuestaFalsa();
      errorHandler(error, req, res, () => {});
      return res;
    } finally {
      process.env.NODE_ENV = original.env;
      console.error = original.error;
    }
  };

  test("JSON malformado → 400", () => {
    assert.equal(manejar({ type: "entity.parse.failed" }).statusCode, 400);
  });

  test("cuerpo demasiado grande → 413", () => {
    assert.equal(manejar({ type: "entity.too.large" }).statusCode, 413);
  });

  test("imagen demasiado pesada → 400", () => {
    const res = manejar({ name: "MulterError", code: "LIMIT_FILE_SIZE" });
    assert.equal(res.statusCode, 400);
    assert.match(res.cuerpo.error, /5 MB/);
  });

  test("demasiadas imágenes → 400", () => {
    for (const code of ["LIMIT_FILE_COUNT", "LIMIT_UNEXPECTED_FILE"]) {
      const res = manejar({ name: "MulterError", code });
      assert.equal(res.statusCode, 400);
      assert.match(res.cuerpo.error, /máximo 3/);
    }
  });

  test("respeta el statusCode del error", () => {
    const error = Object.assign(new Error("Formato no permitido"), { statusCode: 400 });
    const res = manejar(error);
    assert.equal(res.statusCode, 400);
    assert.equal(res.cuerpo.error, "Formato no permitido");
  });

  test("en producción no filtra el mensaje interno", () => {
    const res = manejar(new Error("ECONNREFUSED 10.0.0.5:3306"), "production");
    assert.equal(res.statusCode, 500);
    assert.equal(res.cuerpo.error, "Error interno del servidor");
  });

  test("fuera de producción muestra el mensaje para depurar", () => {
    const res = manejar(new Error("detalle útil"), "development");
    assert.equal(res.cuerpo.error, "detalle útil");
  });
});

describe("validarCampos", () => {
  const { body } = require("express-validator");

  test("devuelve 400 con el primer error y la lista de campos", async () => {
    const req = { body: { titulo: "abc" } };
    await body("titulo").isLength({ min: 5 }).withMessage("Título corto").run(req);
    const { res, siguio } = await ejecutar(validarCampos, req);
    assert.equal(siguio, false);
    assert.equal(res.statusCode, 400);
    assert.equal(res.cuerpo.error, "Título corto");
    assert.deepEqual(res.cuerpo.errores, [{ campo: "titulo", mensaje: "Título corto" }]);
  });

  test("sin errores continúa", async () => {
    const req = { body: { titulo: "Título válido" } };
    await body("titulo").isLength({ min: 5 }).run(req);
    const { siguio } = await ejecutar(validarCampos, req);
    assert.ok(siguio);
  });
});

// mysql2 deja el pool vivo aunque no se use: se cierra para que el proceso termine.
after(() => require("../../src/config/db").end());
