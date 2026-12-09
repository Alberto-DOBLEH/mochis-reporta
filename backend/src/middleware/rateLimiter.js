const { rateLimit, ipKeyGenerator } = require("express-rate-limit");

const omitirEnTests = () => process.env.NODE_ENV === "test";

const limiteGlobal = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: omitirEnTests,
  message: { error: "Demasiadas peticiones, intenta de nuevo en un minuto" },
});

const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: omitirEnTests,
  message: { error: "Demasiados intentos de inicio de sesión, intenta de nuevo en 15 minutos" },
});

/**
 * Evita spam de reportes. Como no hay cuentas, se limita por dispositivo
 * (5 por minuto) y por IP (10 por minuto, holgado para redes compartidas).
 * Requiere que requiereDispositivo haya corrido antes.
 */
const mensajeReportes = {
  error: "Demasiados reportes enviados. Espera un momento antes de intentar de nuevo.",
};

const limiteReportesDispositivo = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skip: omitirEnTests,
  keyGenerator: (req) => `dispositivo:${req.dispositivo}`,
  message: mensajeReportes,
});

const limiteReportesIp = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: omitirEnTests,
  keyGenerator: (req) => `ip:${ipKeyGenerator(req.ip)}`,
  message: mensajeReportes,
});

const limiteReportes = [limiteReportesIp, limiteReportesDispositivo];

/** Consulta pública por folio: evita que se recorran todos los folios. */
const limiteConsultaFolio = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: omitirEnTests,
  message: { error: "Demasiadas consultas, intenta de nuevo en un minuto" },
});

module.exports = {
  limiteGlobal,
  limiteLogin,
  limiteReportes,
  limiteConsultaFolio,
};
