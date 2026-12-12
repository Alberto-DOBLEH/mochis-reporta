import React from "react";

// Logo oficial de Mochis Reporta sin fondo (generado desde app_icon.jpeg).
// Hay dos versiones: letras "MR" negras para superficies claras y en porcelain
// para fondos oscuros. El CSS muestra la adecuada según el tema y la zona.
export default function Logo({ tamano = "chico", decorativo = false }) {
  const alt = decorativo ? "" : "Mochis Reporta";
  return (
    <span className={`logo logo-${tamano}`}>
      <img
        className="logo-sobre-claro"
        src="/logo.webp"
        alt={alt}
        width="512"
        height="512"
        decoding="async"
      />
      <img
        className="logo-sobre-oscuro"
        src="/logo-claro.webp"
        alt=""
        aria-hidden="true"
        width="512"
        height="512"
        decoding="async"
      />
    </span>
  );
}
