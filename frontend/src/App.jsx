import React, { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import LoginAdmin from "./components/LoginAdmin";
import AdminDashboard from "./components/AdminDashboard";
import MapaPublico from "./components/MapaPublico";
import { ToastProvider } from "./components/Toast";
import Logo from "./components/Logo";

function usarRutaHash() {
  const [ruta, setRuta] = useState(() => window.location.hash);

  useEffect(() => {
    const actualizar = () => setRuta(window.location.hash);
    window.addEventListener("hashchange", actualizar);
    return () => window.removeEventListener("hashchange", actualizar);
  }, []);

  return ruta;
}

function Contenido() {
  const { usuario, cargando } = useAuth();
  const ruta = usarRutaHash();

  if (ruta === "#/mapa-publico") {
    return <MapaPublico />;
  }

  if (cargando) {
    return (
      <div className="splash">
        <Logo tamano="grande" />
        <div className="spinner" aria-label="Cargando" />
        <p>Verificando sesión...</p>
      </div>
    );
  }

  return usuario ? <AdminDashboard /> : <LoginAdmin />;
}

export default function App() {
  return (
    <ToastProvider>
      <a className="skip-link" href="#contenido-principal">
        Saltar al contenido principal
      </a>
      <AuthProvider>
        <Contenido />
      </AuthProvider>
    </ToastProvider>
  );
}
