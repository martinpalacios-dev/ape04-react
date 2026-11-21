import { useCallback, useEffect, useRef } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { api } from '../api/recursos.js';
import { useFetch } from '../hooks/useFetch.js';
import { useCatalogos } from '../hooks/useCatalogos.jsx';
import { EstadoError, InsigniaVenta } from '../components/Comunes.jsx';
import { dinero, fechaLocal, hora, notificacion, ESTADOS_VENTA } from '../lib/formato.js';

/** Detalle con GET /api/ventas/{id}: estado actual leído del servidor. */
export function VentaDetalle() {
  const { id } = useParams();
  const { volver } = useOutletContext();
  const navegar = useNavigate();
  const cat = useCatalogos();
  const titulo = useRef(null);
  const pedir = useCallback((s) => api.venta(id, s), [id]);
  const { cargando, datos: v, error, status, actualizado, recargar } = useFetch(pedir, [id]);
  const cerrar = () => navegar(volver);

  useEffect(() => { if (!cargando) titulo.current?.focus(); }, [cargando, id]);
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') cerrar(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  });

  const veh = v ? cat.vehiculos.get(v.vehiculoId) : null;
  const comp = v ? cat.compradores.get(v.compradorId) : null;

  return (
    <>
      <div className="capa-detalle" onClick={cerrar} aria-hidden="true" />
      <aside className="tarjeta panel-detalle" role="dialog" aria-labelledby="t-venta" aria-live="polite">
        <div className="panel-cabecera">
          <h2 id="t-venta" ref={titulo} tabIndex={-1}>Venta #{id}</h2>
          <button type="button" className="btn-icono" onClick={cerrar} aria-label="Cerrar detalle (Esc)"><X className="icono" aria-hidden="true" /></button>
        </div>
        {cargando && !v && <div className="esqueletos-detalle" aria-label="Cargando detalle">{[1, 2, 3, 4, 5].map((i) => <span key={i} className="esqueleto esqueleto-linea" />)}</div>}
        {error && <EstadoError error={error} reintentar={recargar} />}
        {v && !error && (
          <>
            <div className="detalle-encabezado"><InsigniaVenta estado={v.estado} /><span className="detalle-precio">{dinero(v.precioAcordado, v.moneda)}</span></div>
            <p className="texto-secundario">{ESTADOS_VENTA[v.estado]?.ayuda}</p>
            <dl className="ficha">
              <div><dt>Vehículo</dt><dd>{veh ? <Link to={`/vehiculos/${veh.idVehiculo}`}>{veh.marca} {veh.modelo} · {veh.placa}</Link> : '—'} <span className="tenue">#{v.vehiculoId}</span></dd></div>
              <div><dt>Comprador</dt><dd>{comp?.nombre ?? '—'} <span className="tenue">#{v.compradorId}</span>{comp && <span className="sub">Doc. {comp.documento} · {comp.correo}</span>}</dd></div>
              <div><dt>Notificación</dt><dd>{notificacion(v.estado, v.notificacion)}</dd></div>
              <div><dt>Fecha local</dt><dd>{fechaLocal(v.fechaUTC)}</dd></div>
              <div><dt>Fecha UTC</dt><dd className="mono">{v.fechaUTC ?? '—'}</dd></div>
              <div><dt>Operación</dt><dd className="mono">{v.operacionId ?? '—'}</dd></div>
            </dl>
            <p className="resultado-tecnico">GET /api/ventas/{v.id} → HTTP {status} · leído a las {actualizado ? hora(actualizado) : ''}</p>
            <button type="button" className="btn btn-secundario btn-bloque" onClick={() => recargar()}>Actualizar estado</button>
          </>
        )}
      </aside>
    </>
  );
}
