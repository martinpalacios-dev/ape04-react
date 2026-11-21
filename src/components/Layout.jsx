import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Car, ReceiptText, LayoutDashboard, LogOut, User, Clock, WifiOff, Info } from 'lucide-react';
import { useSesion } from '../auth/SesionContext.jsx';
import { useEnLinea } from '../hooks/useActualizacion.js';
import { duracion } from '../lib/formato.js';

const SECCIONES = [
  { a: '/resumen', texto: 'Resumen', Icono: LayoutDashboard },
  { a: '/vehiculos', texto: 'Vehículos', Icono: Car },
  { a: '/ventas', texto: 'Ventas', Icono: ReceiptText }
];

export function Layout() {
  const s = useSesion();
  const enLinea = useEnLinea();
  const navegar = useNavigate();
  const pronto = s.restanteMs > 0 && s.restanteMs <= 120_000;

  const enlaces = (clase) => SECCIONES.map(({ a, texto, Icono }) => (
    <NavLink key={a} to={a} className={clase}><Icono className="icono" aria-hidden="true" /><span>{texto}</span></NavLink>
  ));

  return (
    <div className="app">
      <a className="saltar" href="#contenido">Saltar al contenido</a>
      <header className="cabecera">
        <div className="cabecera-marca">
          <span className="logo"><Car className="icono" aria-hidden="true" /></span>
          <span className="marca-texto">AutoGestión</span>
          <span className="marca-modulo">Consulta</span>
        </div>
        <nav className="nav-superior" aria-label="Secciones">{enlaces('nav-enlace')}</nav>
        <div className="cabecera-sesion">
          <span className="chip-usuario"><User className="icono" aria-hidden="true" /><span className="chip-texto">{s.usuario} · {s.rol}</span></span>
          <span className={`chip-sesion${pronto ? ' por-vencer' : ''}`} aria-label="Tiempo restante de la sesión"><Clock className="icono" aria-hidden="true" />{duracion(s.restanteMs)}</span>
          <button type="button" className="btn-cabecera" onClick={() => { s.cerrar(); navegar('/login', { replace: true }); }} aria-label="Cerrar sesión" title="Cerrar sesión">
            <LogOut className="icono" aria-hidden="true" /><span className="solo-ancho">Salir</span>
          </button>
        </div>
      </header>

      <div className="banners" aria-live="polite">
        {!enLinea && <div className="banner banner-sinred" role="status"><WifiOff className="icono" aria-hidden="true" /> Sin conexión: los datos no se pueden actualizar hasta que vuelva la red.</div>}
        {pronto && <div className="banner banner-advertencia" role="status"><Clock className="icono" aria-hidden="true" /> Su sesión vence en menos de 2 minutos; luego deberá iniciar sesión otra vez.</div>}
      </div>

      <main id="contenido" className="contenido" tabIndex={-1}>
        <p className="nota-consulta"><Info className="icono" aria-hidden="true" /> Plataforma de consulta. Las ventas se registran únicamente desde la app móvil.</p>
        <Outlet />
      </main>

      <nav className="nav-inferior" aria-label="Secciones">{enlaces('nav-enlace')}</nav>
    </div>
  );
}
