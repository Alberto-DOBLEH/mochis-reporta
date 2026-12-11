const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
require("dotenv").config();

const validateEnv = require("./src/config/validateEnv");
validateEnv();

const authRoutes = require("./src/routes/authRoutes");
const adminRoutes = require("./src/routes/adminRoutes");
const publicRoutes = require("./src/routes/publicRoutes");
const categoriasRoutes = require("./src/routes/categoriasRoutes");
const reportesRoutes = require("./src/routes/reportesRoutes");
const {
  DIRECTORIO_UPLOADS,
  URL_PUBLICA,
} = require("./src/config/uploads");
const { limiteGlobal } = require("./src/middleware/rateLimiter");
const errorHandler = require("./src/middleware/errorHandler");
const { origenesPermitidos } = require("./src/config/cors");
const pool = require("./src/config/db");

const app = express();

// Detrás del proxy del hosting (Render, Railway, etc.) req.ip debe salir de
// X-Forwarded-For; si no, el límite por IP agruparía a todos los usuarios.
// TRUST_PROXY = número de proxies de confianza (por defecto 1 en producción).
const trustProxy =
  process.env.TRUST_PROXY || (process.env.NODE_ENV === "production" ? "1" : "");
if (trustProxy !== "" && trustProxy !== "false") {
  app.set("trust proxy", /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

const permitidos = origenesPermitidos();

app.use(
  cors({
    origin: (origin, callback) => {
      // Flutter, curl y health checks no envían Origin.
      if (!origin || permitidos.has(origin)) return callback(null, true);

      const error = new Error(`Bloqueado por CORS: ${origin}`);
      error.statusCode = 403;
      return callback(error);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    credentials: true,
  }),
);

app.use(compression());
app.use(express.json({ limit: "1mb" }));

// Evidencias fotográficas almacenadas localmente en desarrollo.
app.use(
  URL_PUBLICA,
  express.static(DIRECTORIO_UPLOADS, {
    fallthrough: true,
    maxAge: "7d",
    index: false,
    dotfiles: "deny",
  }),
);

// APK de la app ciudadana, disponible desde el mapa público.
app.use(
  "/downloads",
  express.static(path.join(__dirname, "downloads"), {
    fallthrough: true,
    index: false,
    dotfiles: "deny",
  }),
);

app.use(limiteGlobal);

app.get("/", (req, res) => {
  res.json({
    mensaje: "API de Mochis Reporta - Los Mochis",
    version: "1.0.0",
    health: "/health",
  });
});

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({
      status: "ok",
      db: "connected",
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({ status: "error", db: "disconnected" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/categorias", categoriasRoutes);
app.use("/api/reportes", reportesRoutes);
app.use("/api", publicRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

app.use(errorHandler);

if (process.env.VERCEL !== "1") {
  const PORT = process.env.PORT || 3000;
  const servidor = app.listen(PORT, () => {
    console.log(`API de Mochis Reporta escuchando en el puerto ${PORT}`);
  });

  // El hosting manda SIGTERM al redeployar: terminar peticiones y cerrar la DB.
  const apagar = (senal) => {
    console.log(`${senal} recibido, cerrando la API...`);
    servidor.close(() => {
      pool.end().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGTERM", () => apagar("SIGTERM"));
  process.on("SIGINT", () => apagar("SIGINT"));
}

module.exports = app;
