import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TriangleAlert, WifiOff, Inbox, RefreshCw, ChevronRight, CircleCheck, CircleX, Info, Clock } from 'lucide-react';
import { detalleTecnico } from '../lib/errores.js';
import { ESTADOS_VENTA } from '../lib/formato.js';
import { useHaceTiempo } from '../hooks/useActualizacion.js';

/** Insignia de estado: símbolo + texto + color (nunca solo color). */
export function InsigniaVenta({ estado }) {
  const e = ESTADOS_VENTA[estado] ?? { texto: estado ?? '—', icono: '•', clase: 'neutro' };
  return <span className={`insignia insignia-${e.clase}`} title={e.ayuda ?? ''}><span aria-hidden="true">{e.icono}</span> {e.texto}</span>;
}

const ESTADOS_VEHICULO = {
  DISPONIBLE: ['●', 'Disponible', 'exito'],
  RESERVADO: ['◐', 'Reservado', 'advertencia'],
  VENDIDO: ['■', 'Vendido', 'neutro']
};
export function InsigniaVehiculo({ estado }) {
  const [i, t, c] = ESTADOS_VEHICULO[estado] ?? ['•', estado ?? '—', 'neutro'];
  return <span className={`insignia insignia-${c}`}><span aria-hidden="true">{i}</span> {t}</span>;
}

export function DetallesTecnicos({ error }) {
  if (!error) return null;
  return (
    <details className="detalle-tecnico">
      <summary>Detalles técnicos</summary>
      <pre>{detalleTecnico(error)}</pre>
    </details>
  );
}

/** Lista vacía: distinta del error (200 con arreglo vacío). */
export function EstadoVacio({ titulo, texto, accion }) {
  return (
    <div className="estado-panel" role="status">
      <Inbox className="estado-icono" aria-hidden="true" />
      <h3>{titulo}</h3>
      {texto && <p>{texto}</p>}
      {accion}
    </div>
  );
}

/** Error HTTP o sin conexión, con Reintentar y detalles técnicos. */
export function EstadoError({ error, reintentar }) {
  const sinRed = error.tipo === 'SinConexion';
  const Icono = sinRed ? WifiOff : TriangleAlert;
  return (
    <div className={`estado-panel ${sinRed ? 'estado-sinred' : 'estado-error'}`} role="alert">
      <Icono className="estado-icono" aria-hidden="true" />
      <h3>{error.titulo}</h3>
      <p>{error.mensaje}</p>
      {reintentar && error.tipo !== 'NoAutenticado' && error.tipo !== 'SinPermiso' && (
        <button type="button" className="btn btn-primario" onClick={() => reintentar()}><RefreshCw className="icono" aria-hidden="true" /> Reintentar</button>
      )}
      <DetallesTecnicos error={error} />
    </div>
  );
}

export function Aviso({ tipo = 'info', titulo, children, error }) {
  const Icono = { exito: CircleCheck, error: CircleX, advertencia: TriangleAlert, info: Info }[tipo];
  return (
    <div className={`aviso aviso-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <Icono className="aviso-icono" aria-hidden="true" />
      <div className="aviso-cuerpo">
        {titulo && <strong className="aviso-titulo">{titulo}</strong>}
        {children && <p>{children}</p>}
        <DetallesTecnicos error={error} />
      </div>
    </div>
  );
}

export function FilasEsqueleto({ filas = 6, columnas = 6 }) {
  return Array.from({ length: filas }, (_, i) => (
    <tr key={i} className="fila-esqueleto" aria-hidden="true">
      {Array.from({ length: columnas }, (__, j) => <td key={j}><span className="esqueleto esqueleto-linea" /></td>)}
    </tr>
  ));
}

/** Migas de pan: dónde estoy y cómo volver. */
export function Migas({ items }) {
  return (
    <nav className="migas" aria-label="Migas de pan">
      <ol>
        {items.map((it, i) => (
          <li key={i}>
            {it.a && i < items.length - 1 ? <Link to={it.a}>{it.texto}</Link> : <span aria-current={i === items.length - 1 ? 'page' : undefined}>{it.texto}</span>}
            {i < items.length - 1 && <ChevronRight className="migas-sep" aria-hidden="true" />}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** "Actualizado hace X", botón Actualizar y actualización automática opcional cada 30 s. */
export function BarraActualizacion({ actualizado, cargando, recargar, auto, setAuto }) {
  const hace = useHaceTiempo(actualizado);
  return (
    <div className="barra-actualizacion">
      <span className="contador" aria-live="polite">
        <Clock className="icono" aria-hidden="true" /> {cargando ? 'Actualizando…' : actualizado ? `Actualizado ${hace}` : '—'}
      </span>
      <label className="interruptor">
        <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
        <span>Auto cada 30 s</span>
      </label>
      <button type="button" className="btn btn-secundario" onClick={() => recargar()} disabled={cargando} aria-busy={cargando}>
        <RefreshCw className={`icono${cargando ? ' girando' : ''}`} aria-hidden="true" /> Actualizar
      </button>
    </div>
  );
}

/** Hook auxiliar para el interruptor de actualización automática. */
export function useAuto() { return useState(false); }
