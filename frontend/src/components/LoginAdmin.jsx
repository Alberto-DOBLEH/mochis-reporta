import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import BotonTema from "./BotonTema";
import { useToast } from "./Toast";

// Solo en desarrollo se precargan las credenciales de prueba.
const CORREO_INICIAL = import.meta.env.DEV ? "admin@servicios.test" : "";
const PASSWORD_INICIAL = import.meta.env.DEV ? "Admin123!" : "";

export default function LoginAdmin() {
  const { login } = useAuth();
  const [correo, setCorreo] = useState(CORREO_INICIAL);
  const [password, setPassword] = useState(PASSWORD_INICIAL);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const { notificar } = useToast();
  const [cargando, setCargando] = useState(false);

  const manejarEnvio = async (evento) => {
    evento.preventDefault();
    setCargando(true);

    try {
      await login(correo.trim(), password);
    } catch (err) {
      notificar(err.message || "No se pudo iniciar sesión", "error");
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="auth-page" id="contenido-principal" tabIndex={-1}>
      <section className="auth-brand">
        <div className="brand-mark brand-mark-large">MR</div>
        <p className="eyebrow">Los Mochis, Sinaloa</p>
        <h1>Mochis Reporta</h1>
        <p className="auth-brand-copy">
          Plataforma municipal para dar seguimiento a reportes ciudadanos de alumbrado,
          baches, drenaje, agua potable, basura y más.
        </p>

        <div className="brand-points">
          <div>
            <span className="point-dot" />
            <span>Panel administrativo con roles y permisos</span>
          </div>
          <div>
            <span className="point-dot" />
            <span>Seguimiento del ciclo de vida de cada reporte</span>
          </div>
          <div>
            <span className="point-dot" />
            <span>Reportes geolocalizados desde la app móvil</span>
          </div>
        </div>

        <div className="brand-footer">
          <span>Web + App</span>
          <span>Panel administrativo y app ciudadana para Android</span>
        </div>
      </section>

      <section className="auth-form-wrap">
        <div className="auth-form-card">
          <p className="eyebrow">Acceso administrativo</p>
          <h2>Iniciar sesión</h2>
          <p className="auth-form-subtitle">
            Ingresa con una cuenta con rol <strong>Administrador</strong>.
          </p>

          <form onSubmit={manejarEnvio} className="form">
            <label className="field">
              <span>Correo electrónico</span>
              <input
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="correo@municipio.gob.mx"
                autoComplete="username"
                required
              />
            </label>

            <label className="field">
              <span>Contraseña</span>
              <div className="password-row">
                <input
                  type={mostrarPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setMostrarPassword((v) => !v)}
                  aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {mostrarPassword ? "Ocultar" : "Ver"}
                </button>
              </div>
            </label>

            <button type="submit" className="btn btn-primary btn-block" disabled={cargando}>
              {cargando ? "Verificando..." : "Entrar al panel"}
            </button>
          </form>

          {import.meta.env.DEV && (
            <div className="demo-box">
              <div className="demo-box-title">Credenciales de prueba (solo desarrollo)</div>
              <div className="demo-row">
                <span>Administrador</span>
                <code>admin@servicios.test / Admin123!</code>
              </div>
              <p className="demo-note">
                Los ciudadanos no necesitan cuenta: reportan desde la app móvil.
              </p>
            </div>
          )}

          <a className="login-public-link" href="#/mapa-publico">
            Ver mapa público de reportes →
          </a>
        </div>

        <div className="login-footer-ux">
          <BotonTema />
          <p className="legal-note">
            Mochis Reporta · Sistema de Monitoreo de Servicios Públicos · Los Mochis, Sinaloa
          </p>
        </div>
      </section>
    </main>
  );
}
