const { test, describe, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

// Carpeta temporal para que guardarEvidencias no escriba en uploads/.
const DIRECTORIO = fs.mkdtempSync(path.join(os.tmpdir(), "mochis-unit-"));
process.env.UPLOADS_DIR = DIRECTORIO;

const {
  DIRECTORIO_UPLOADS,
  URL_PUBLICA,
  guardarEvidencias,
  eliminarEvidencias,
  urlAbsoluta,
} = require("../../src/config/uploads");
const validateEnv = require("../../src/config/validateEnv");

describe("uploads", () => {
  test("UPLOADS_DIR mueve la carpeta de evidencias", () => {
    assert.equal(DIRECTORIO_UPLOADS, path.resolve(DIRECTORIO));
  });

  test("guarda con nombre aleatorio y extensión según el MIME, y elimina", async () => {
    const [evidencia] = await guardarEvidencias([
      { mimetype: "image/png", buffer: Buffer.from("png") },
    ]);
    assert.match(evidencia.url, new RegExp(`^${URL_PUBLICA}/[0-9a-f-]{36}\\.png$`));
    const ruta = path.join(DIRECTORIO, path.basename(evidencia.url));
    assert.ok(fs.existsSync(ruta));

    await eliminarEvidencias([evidencia]);
    assert.equal(fs.existsSync(ruta), false);
  });

  test("sin archivos no hace nada", async () => {
    assert.deepEqual(await guardarEvidencias([]), []);
  });

  test("eliminarEvidencias ignora URLs externas y rutas manipuladas", async () => {
    const ajeno = path.join(DIRECTORIO, "..", `ajeno-${Date.now()}.txt`);
    fs.writeFileSync(ajeno, "no borrar");
    try {
      await eliminarEvidencias([
        { url: "https://res.cloudinary.com/demo/foto.jpg" },
        { url: `${URL_PUBLICA}/../../${path.basename(ajeno)}` },
        null,
      ]);
      assert.ok(fs.existsSync(ajeno), "no debe salir de la carpeta de uploads");
    } finally {
      fs.rmSync(ajeno, { force: true });
    }
  });

  describe("urlAbsoluta", () => {
    const req = { protocol: "http", get: () => "api.ejemplo:3000" };
    const original = process.env.BACKEND_URL;

    test("las URLs absolutas no se tocan", () => {
      assert.equal(urlAbsoluta(req, "https://cdn.x/foto.jpg"), "https://cdn.x/foto.jpg");
    });

    test("sin valor devuelve null", () => {
      assert.equal(urlAbsoluta(req, null), null);
    });

    test("usa BACKEND_URL sin la diagonal final", () => {
      process.env.BACKEND_URL = "https://api.mochis.mx/ ";
      try {
        assert.equal(
          urlAbsoluta(req, "/uploads/reportes/a.png"),
          "https://api.mochis.mx/uploads/reportes/a.png",
        );
      } finally {
        process.env.BACKEND_URL = original;
      }
    });

    test("sin BACKEND_URL usa el host de la petición", () => {
      delete process.env.BACKEND_URL;
      try {
        assert.equal(
          urlAbsoluta(req, "/uploads/reportes/a.png"),
          "http://api.ejemplo:3000/uploads/reportes/a.png",
        );
      } finally {
        if (original !== undefined) process.env.BACKEND_URL = original;
      }
    });
  });

  after(() => fs.rmSync(DIRECTORIO, { recursive: true, force: true }));
});

describe("validateEnv", () => {
  const REQUERIDAS = ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME", "JWT_SECRET"];

  /** Ejecuta validateEnv con un entorno controlado y captura la salida. */
  const correr = (variables) => {
    const respaldo = { ...process.env };
    const { exit, error, warn } = { exit: process.exit, error: console.error, warn: console.warn };
    const salida = { codigo: null, avisos: [] };

    REQUERIDAS.concat(["NODE_ENV", "FRONTEND_URL", "BACKEND_URL"]).forEach((k) => delete process.env[k]);
    Object.assign(process.env, variables);
    process.exit = (codigo) => {
      salida.codigo = codigo;
    };
    console.error = () => {};
    console.warn = (mensaje) => salida.avisos.push(mensaje);

    try {
      validateEnv();
    } finally {
      process.exit = exit;
      console.error = error;
      console.warn = warn;
      process.env = respaldo;
    }
    return salida;
  };

  const completas = Object.fromEntries(REQUERIDAS.map((k) => [k, "valor"]));

  test("con todas las variables no detiene el proceso", () => {
    assert.equal(correr(completas).codigo, null);
  });

  for (const faltante of REQUERIDAS) {
    test(`sin ${faltante} detiene el proceso`, () => {
      const variables = { ...completas };
      delete variables[faltante];
      assert.equal(correr(variables).codigo, 1);
    });
  }

  test("en producción avisa si faltan FRONTEND_URL o BACKEND_URL", () => {
    const { codigo, avisos } = correr({ ...completas, NODE_ENV: "production" });
    assert.equal(codigo, null);
    assert.match(avisos.join(" "), /FRONTEND_URL, BACKEND_URL/);
  });
});
