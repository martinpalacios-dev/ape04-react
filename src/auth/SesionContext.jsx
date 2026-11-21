import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { sesion } from './sesion.js';
import { alExpirarSesion } from '../api/http.js';

const Ctx = createContext(null);

export function SesionProvider({ children }) {
  const estado = useSyncExternalStore(sesion.suscribir, sesion.obtener);
  const navegar = useNavigate();
  const ubicacion = useLocation();

  // No hay refresh: ante un 401 se vuelve al login con un mensaje y se recuerda la vista actual.
  useEffect(() => alExpirarSesion(() => {
    if (!sesion.obtener().usuario) return;
    sesion.cerrar();
    navegar('/login', { replace: true, state: { aviso: 'Su sesión venció o no es válida. Inicie sesión de nuevo.', volver: ubicacion.pathname + ubicacion.search } });
  }), [navegar, ubicacion]);

  // Al cumplirse el tiempo del token, igual que un 401.
  const [, tic] = useState(0);
  useEffect(() => {
    const t = setInterval(() => {
      tic((n) => n + 1);
      if (estado.usuario && estado.expiraEn && Date.now() >= estado.expiraEn) {
        sesion.cerrar();
        navegar('/login', { replace: true, state: { aviso: 'Su sesión terminó. Inicie sesión de nuevo para continuar.', volver: ubicacion.pathname + ubicacion.search } });
      }
    }, 1000);
    return () => clearInterval(t);
  }, [estado, navegar, ubicacion]);

  return <Ctx.Provider value={{ ...estado, rol: sesion.rol(), restanteMs: sesion.restanteMs(), activa: sesion.activa(), cerrar: sesion.cerrar }}>{children}</Ctx.Provider>;
}

export const useSesion = () => useContext(Ctx);

/** Ruta protegida: sin sesión, al login recordando a dónde se quería ir. */
export function RutaProtegida({ children }) {
  const s = useSesion();
  const ubicacion = useLocation();
  if (!s.activa || !s.usuario) return <Navigate to="/login" replace state={{ volver: ubicacion.pathname + ubicacion.search }} />;
  return children;
}
