const sinDiagonalFinal = (valor = "") => valor.trim().replace(/\/+$/, "");

// URL pública de la API. Vacía en desarrollo: Vite redirige /api al backend local.
export const API_BASE_URL = sinDiagonalFinal(import.meta.env.VITE_API_URL || "");

// Descarga del APK. VITE_APK_URL permite servirlo desde fuera de la API
// (p. ej. un Release de GitHub), ya que el disco del hosting no es permanente.
export const APK_URL =
  sinDiagonalFinal(import.meta.env.VITE_APK_URL || "") ||
  `${API_BASE_URL}/downloads/mochis-reporta.apk`;
