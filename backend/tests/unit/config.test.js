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
  tipoPorContenido,
  subirImagenes,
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

describe("tipo de las fotos", () => {
  const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
  const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
  const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBPVP8 ")]);

  test("reconoce JPEG, PNG y WebP por su contenido", () => {
    assert.equal(tipoPorContenido(JPEG), "image/jpeg");
    assert.equal(tipoPorContenido(PNG), "image/png");
    assert.equal(tipoPorContenido(WEBP), "image/webp");
    assert.equal(tipoPorContenido(Buffer.from("<?php echo 1; ?>")), null);
    assert.equal(tipoPorContenido(Buffer.alloc(0)), null);
  });

  const enviar = (archivos) =>
    new Promise((resolve) => {
      const limite = "----mochis";
      const partes = archivos.map(({ tipo, datos }) =>
        Buffer.concat([
          Buffer.from(
            `--${limite}\r\nContent-Disposition: form-data; name="fotos"; filename="foto.jpg"\r\n` +
              `Content-Type: ${tipo}\r\n\r\n`,
          ),
          datos,
          Buffer.from("\r\n"),
        ]),
      );
      const cuerpo = Buffer.concat([...partes, Buffer.from(`--${limite}--\r\n`)]);
      const { Readable } = require("stream");
      const req = Readable.from([cuerpo]);
      req.headers = {
        "content-type": `multipart/form-data; boundary=${limite}`,
        "content-length": String(cuerpo.length),
      };
      subirImagenes(req, {}, (error) => resolve({ error, req }));
    });

  test("acepta una foto JPEG enviada como application/octet-stream", async () => {
    const { error, req } = await enviar([{ tipo: "application/octet-stream", datos: JPEG }]);
    assert.equal(error, undefined);
    assert.equal(req.files[0].mimetype, "image/jpeg");
  });

  test("corrige el MIME declarado según el contenido", async () => {
    const { error, req } = await enviar([{ tipo: "image/jpeg", datos: PNG }]);
    assert.equal(error, undefined);
    assert.equal(req.files[0].mimetype, "image/png");
  });

  test("rechaza un archivo que no es imagen aunque diga serlo", async () => {
    const { error } = await enviar([{ tipo: "image/jpeg", datos: Buffer.from("no soy una foto") }]);
    assert.equal(error?.statusCode, 400);
  });

  test("rechaza tipos declarados que no son imagen", async () => {
    const { error } = await enviar([{ tipo: "text/html", datos: JPEG }]);
    assert.equal(error?.statusCode, 400);
  });
});

describe("validateEnv", () => {
  const REQUERIDAS = ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME", "JWT_SECRET"];

  /** Ejecuta validateEnv con un entorno controlado y captura la salida. */
  const correr = (variables) => {
    const respaldo = { ...process.env };
    const { exit, error, warn } = { exit: process.exit, error: console.error, warn: console.warn };
    const salida = { codigo: null, avisos: [], errores: [] };

    REQUERIDAS.concat(["NODE_ENV", "FRONTEND_URL", "BACKEND_URL", "CLOUDINARY_URL"]).forEach((k) => delete process.env[k]);
    Object.assign(process.env, variables);
    process.exit = (codigo) => {
      salida.codigo = codigo;
    };
    console.error = (mensaje) => salida.errores.push(mensaje);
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

  const produccion = {
    ...completas,
    NODE_ENV: "production",
    JWT_SECRET: "x".repeat(48),
    FRONTEND_URL: "https://mochis-reporta.vercel.app",
    BACKEND_URL: "https://api.mochis-reporta.app",
    CLOUDINARY_URL: "cloudinary://123:abc@demo",
  };

  test("producción completa no detiene el proceso ni avisa", () => {
    const { codigo, avisos } = correr(produccion);
    assert.equal(codigo, null);
    assert.deepEqual(avisos, []);
  });

  for (const faltante of ["FRONTEND_URL", "BACKEND_URL"]) {
    test(`en producción sin ${faltante} detiene el proceso`, () => {
      const variables = { ...produccion };
      delete variables[faltante];
      const { codigo, errores } = correr(variables);
      assert.equal(codigo, 1);
      assert.match(errores.join(" "), new RegExp(faltante));
    });
  }

  test("en producción exige https", () => {
    assert.equal(correr({ ...produccion, BACKEND_URL: "http://api.x" }).codigo, 1);
    assert.equal(
      correr({ ...produccion, FRONTEND_URL: "https://a.app,http://b.app" }).codigo,
      1,
    );
  });

  test("en producción rechaza un JWT_SECRET corto o el de ejemplo", () => {
    assert.equal(correr({ ...produccion, JWT_SECRET: "corto" }).codigo, 1);
    assert.equal(
      correr({ ...produccion, JWT_SECRET: "cambia_este_secreto_en_produccion" }).codigo,
      1,
    );
  });

  test("en producción avisa si no hay CLOUDINARY_URL", () => {
    const variables = { ...produccion };
    delete variables.CLOUDINARY_URL;
    const { codigo, avisos } = correr(variables);
    assert.equal(codigo, null);
    assert.match(avisos.join(" "), /CLOUDINARY_URL/);
  });

  test("CLOUDINARY_URL mal formada detiene el proceso", () => {
    assert.equal(correr({ ...completas, CLOUDINARY_URL: "https://cloudinary.com" }).codigo, 1);
  });
});
