const { BASE_URL, hacerRequest, assert, assertEqual, seccion } = require("./helpers");

const RAIZ = BASE_URL.replace(/\/api$/, "");

async function testApp() {
  // ──────────────────────────────────────────────────────────────────────────
  seccion("SERVIDOR — Salud y rutas base");

  {
    const { status, cuerpo } = await hacerRequest(`${RAIZ}/health`);
    assertEqual(status, 200, "GET /health responde 200 con la base conectada");
    assertEqual(cuerpo.db, "connected", "El health check confirma la conexión a la BD");
  }

  {
    const { status, cuerpo } = await hacerRequest(`${RAIZ}/`);
    assertEqual(status, 200, "GET / responde 200");
    assertEqual(cuerpo.health, "/health", "La raíz indica dónde está el health check");
  }

  {
    const { status, cuerpo } = await hacerRequest("/no-existe");
    assertEqual(status, 404, "Una ruta inexistente responde 404");
    assertEqual(cuerpo.error, "Ruta no encontrada", "El 404 responde en JSON");
  }

  {
    const { status } = await hacerRequest("/auth/login", {
      method: "POST",
      body: "{ esto no es json",
    });
    assertEqual(status, 400, "Un JSON malformado responde 400, no 500");
  }

  {
    const { headers } = await hacerRequest(`${RAIZ}/health`);
    assert(
      headers.get("x-content-type-options") === "nosniff" && !headers.get("x-powered-by"),
      "Helmet agrega cabeceras de seguridad y oculta X-Powered-By",
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("CORS — Orígenes permitidos");

  {
    const { status, headers } = await hacerRequest("/geo", {
      headers: { Origin: "http://localhost:5173" },
    });
    assertEqual(status, 200, "El panel local (Vite) puede consultar la API");
    assertEqual(
      headers.get("access-control-allow-origin"),
      "http://localhost:5173",
      "La respuesta autoriza al origen del panel",
    );
  }

  {
    const { status, headers } = await hacerRequest("/geo", {
      headers: { Origin: "https://sitio-malicioso.example" },
    });
    assertEqual(status, 403, "Un origen no permitido responde 403");
    assert(
      !headers.get("access-control-allow-origin"),
      "Un origen no permitido no recibe Access-Control-Allow-Origin",
    );
  }

  {
    const { status } = await hacerRequest("/geo");
    assertEqual(status, 200, "Sin Origin (app móvil, curl) la API responde");
  }
}

module.exports = testApp;
