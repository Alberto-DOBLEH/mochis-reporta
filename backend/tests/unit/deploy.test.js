const { test, describe, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");

const { listaDeOrigenes, origenesPermitidos } = require("../../src/config/cors");
const { parsearCloudinaryUrl, firmar } = require("../../src/config/cloudinary");
const { opcionesSsl } = require("../../src/config/ssl");
const { guardarEvidencias, eliminarEvidencias } = require("../../src/config/uploads");
const errorHandler = require("../../src/middleware/errorHandler");

describe("CORS", () => {
  test("FRONTEND_URL admite varias URLs y quita la diagonal final", () => {
    assert.deepEqual(listaDeOrigenes(" https://a.app/ , https://b.app,"), [
      "https://a.app",
      "https://b.app",
    ]);
  });

  test("en producción solo se permiten los orígenes de FRONTEND_URL", () => {
    const permitidos = origenesPermitidos({
      NODE_ENV: "production",
      FRONTEND_URL: "https://mochis.vercel.app",
    });
    assert.ok(permitidos.has("https://mochis.vercel.app"));
    assert.equal(permitidos.has("http://localhost:5173"), false);
    assert.equal(permitidos.has("https://otro.vercel.app"), false);
  });

  test("en desarrollo se permiten los orígenes locales", () => {
    assert.ok(origenesPermitidos({ NODE_ENV: "development" }).has("http://localhost:5173"));
  });
});

describe("Cloudinary", () => {
  const original = { fetch: global.fetch, url: process.env.CLOUDINARY_URL };

  afterEach(() => {
    global.fetch = original.fetch;
    if (original.url === undefined) delete process.env.CLOUDINARY_URL;
    else process.env.CLOUDINARY_URL = original.url;
  });

  test("lee CLOUDINARY_URL", () => {
    assert.deepEqual(parsearCloudinaryUrl("cloudinary://123:s3cr3t@mi-nube"), {
      apiKey: "123",
      apiSecret: "s3cr3t",
      cloudName: "mi-nube",
    });
    assert.equal(parsearCloudinaryUrl("cloudinary://sin-secreto@nube"), null);
    assert.equal(parsearCloudinaryUrl(""), null);
  });

  test("firma con los parámetros ordenados y el secreto", () => {
    const esperado = crypto
      .createHash("sha1")
      .update("folder=f&timestamp=10secreto")
      .digest("hex");
    assert.equal(firmar({ timestamp: 10, folder: "f" }, "secreto"), esperado);
  });

  test("con CLOUDINARY_URL sube las fotos y devuelve url y public_id", async () => {
    process.env.CLOUDINARY_URL = "cloudinary://123:secreto@nube";
    const llamadas = [];
    global.fetch = async (url, opciones) => {
      llamadas.push({ url, cuerpo: opciones.body });
      const n = llamadas.length;
      return {
        ok: true,
        json: async () => ({ secure_url: `https://res.cloudinary.com/nube/${n}.jpg`, public_id: `p${n}` }),
      };
    };

    const evidencias = await guardarEvidencias([
      { mimetype: "image/jpeg", buffer: Buffer.from("a") },
      { mimetype: "image/png", buffer: Buffer.from("b") },
    ]);

    assert.equal(llamadas.length, 2);
    assert.equal(llamadas[0].url, "https://api.cloudinary.com/v1_1/nube/image/upload");
    assert.equal(llamadas[0].cuerpo.get("api_key"), "123");
    assert.equal(llamadas[0].cuerpo.has("api_secret"), false, "el secreto nunca se envía");
    assert.ok(llamadas[0].cuerpo.get("signature"));
    assert.deepEqual(evidencias.map((e) => e.public_id).sort(), ["p1", "p2"]);
    assert.match(evidencias[0].url, /^https:\/\/res\.cloudinary\.com\//);
  });

  test("si una subida falla, borra las que sí se subieron", async () => {
    process.env.CLOUDINARY_URL = "cloudinary://123:secreto@nube";
    const borradas = [];
    let subidas = 0;
    global.fetch = async (url, opciones) => {
      if (url.endsWith("/destroy")) {
        borradas.push(opciones.body.get("public_id"));
        return { ok: true, json: async () => ({ result: "ok" }) };
      }
      subidas += 1;
      if (subidas === 2) {
        return { ok: false, status: 400, json: async () => ({ error: { message: "Invalid image" } }) };
      }
      return { ok: true, json: async () => ({ secure_url: "https://x/1.jpg", public_id: "p1" }) };
    };

    await assert.rejects(
      guardarEvidencias([
        { mimetype: "image/jpeg", buffer: Buffer.from("a") },
        { mimetype: "image/jpeg", buffer: Buffer.from("b") },
      ]),
      /Invalid image/,
    );
    assert.deepEqual(borradas, ["p1"]);
  });

  test("eliminarEvidencias no lanza si Cloudinary falla", async () => {
    process.env.CLOUDINARY_URL = "cloudinary://123:secreto@nube";
    global.fetch = async () => {
      throw new Error("sin red");
    };
    const error = console.error;
    console.error = () => {};
    try {
      await eliminarEvidencias([{ url: "https://x/1.jpg", public_id: "p1" }]);
    } finally {
      console.error = error;
    }
  });
});

describe("SSL de la base de datos", () => {
  test("sin DB_SSL no usa TLS", () => {
    assert.equal(opcionesSsl({}), undefined);
  });

  test("DB_SSL sin CA cifra sin verificar el certificado", () => {
    assert.deepEqual(opcionesSsl({ DB_SSL: "true" }), { rejectUnauthorized: false });
  });

  test("DB_SSL_CA verifica el certificado y convierte \\n en saltos de línea", () => {
    assert.deepEqual(opcionesSsl({ DB_SSL: "true", DB_SSL_CA: "-----BEGIN-----\\nabc" }), {
      ca: "-----BEGIN-----\nabc",
      rejectUnauthorized: true,
    });
  });
});

describe("errorHandler en producción", () => {
  const responder = (error) => {
    const respuesta = {};
    const res = {
      status(codigo) {
        respuesta.status = codigo;
        return this;
      },
      json(cuerpo) {
        respuesta.cuerpo = cuerpo;
        return this;
      },
    };
    const entorno = process.env.NODE_ENV;
    const log = console.error;
    process.env.NODE_ENV = "production";
    console.error = () => {};
    try {
      errorHandler(error, { method: "GET", originalUrl: "/" }, res, () => {});
    } finally {
      process.env.NODE_ENV = entorno;
      console.error = log;
    }
    return respuesta;
  };

  test("los errores 4xx conservan su mensaje", () => {
    const error = Object.assign(new Error("Bloqueado por CORS: https://x"), { statusCode: 403 });
    assert.deepEqual(responder(error), {
      status: 403,
      cuerpo: { error: "Bloqueado por CORS: https://x" },
    });
  });

  test("los errores 5xx ocultan el detalle", () => {
    assert.deepEqual(responder(new Error("ECONNREFUSED 10.0.0.5:3306")), {
      status: 500,
      cuerpo: { error: "Error interno del servidor" },
    });
  });
});
