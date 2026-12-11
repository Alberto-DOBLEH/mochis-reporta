/** Orígenes locales de desarrollo (Vite y la propia API). */
const ORIGENES_LOCALES = ["http://localhost:5173", "http://localhost:3000"];

const normalizar = (origen) => origen.trim().replace(/\/+$/, "");

/** FRONTEND_URL admite varias URLs separadas por comas. */
const listaDeOrigenes = (valor = "") =>
  String(valor)
    .split(",")
    .map(normalizar)
    .filter(Boolean);

/**
 * Orígenes con permiso para llamar a la API desde un navegador.
 * En producción solo se aceptan los de FRONTEND_URL.
 */
const origenesPermitidos = (env = process.env) => {
  const origenes = listaDeOrigenes(env.FRONTEND_URL);
  if (env.NODE_ENV !== "production") origenes.push(...ORIGENES_LOCALES);
  return new Set(origenes);
};

module.exports = { listaDeOrigenes, origenesPermitidos };
