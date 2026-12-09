const crypto = require("crypto");
const { verificarToken } = require("./auth");

/**
 * Identificación anónima del ciudadano.
 *
 * La app genera un identificador aleatorio (128 bits o más) la primera vez que
 * se abre y lo envía en el encabezado `X-Dispositivo`. La API nunca guarda el
 * valor original: solo su SHA-256, que es lo que se compara después.
 */
const ENCABEZADO = "x-dispositivo";
const FORMATO = /^[A-Za-z0-9_-]{32,128}$/;

const hashDispositivo = (valor) =>
  crypto.createHash("sha256").update(valor).digest("hex");

const leerDispositivo = (req) => {
  const valor = String(req.headers[ENCABEZADO] || "").trim();
  return FORMATO.test(valor) ? hashDispositivo(valor) : null;
};

/** Exige el encabezado X-Dispositivo y deja el hash en req.dispositivo. */
const requiereDispositivo = (req, res, next) => {
  const dispositivo = leerDispositivo(req);

  if (!dispositivo) {
    return res.status(400).json({
      error: "Falta el identificador del dispositivo. Actualiza la app e intenta de nuevo.",
    });
  }

  req.dispositivo = dispositivo;
  return next();
};

/**
 * Para rutas que comparten el administrador (con token) y el ciudadano (con
 * dispositivo). Si llega un token se valida como sesión; si no, se exige el
 * dispositivo.
 */
const adminODispositivo = (req, res, next) => {
  if (req.headers.authorization) return verificarToken(req, res, next);
  return requiereDispositivo(req, res, next);
};

module.exports = {
  ENCABEZADO,
  hashDispositivo,
  requiereDispositivo,
  adminODispositivo,
};
