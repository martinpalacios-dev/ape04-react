import { useCallback, useEffect, useRef } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { api } from '../api/recursos.js';
import { useFetch } from '../hooks/useFetch.js';
import { EstadoError, InsigniaVehiculo } from '../components/Comunes.jsx';
import { dinero, hora } from '../lib/formato.js';

/** Detalle con GET /api/vehiculos/{id}: panel lateral en escritorio y hoja inferior en móvil. */
export function VehiculoDetalle() {
  const { id } = useParams();
  const { volver } = useOutletContext();
  const navegar = useNavigate();
  const titulo = useRef(null);
  const pedir = useCallback((s) => api.vehiculo(id, s), [id]);
  const { cargando, datos: v, error, status, actualizado, recargar } = useFetch(pedir, [id]);
  const cerrar = () => navegar(volver);

  useEffect(() => { if (!cargando) titulo.current?.focus(); }, [cargando, id]);
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') cerrar(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  });

  return (
    <>
      <div className="capa-detalle" onClick={cerrar} aria-hidden="true" />
      <aside className="tarjeta panel-detalle" role="dialog" aria-labelledby="t-detalle" aria-live="polite">
        <div className="panel-cabecera">
          <h2 id="t-detalle" ref={titulo} tabIndex={-1}>{v ? `${v.marca} ${v.modelo}` : `Vehículo #${id}`}</h2>
          <button type="button" className="btn-icono" onClick={cerrar} aria-label="Cerrar detalle (Esc)"><X className="icono" aria-hidden="true" /></button>
        </div>
        {cargando && !v && <div className="esqueletos-detalle" aria-label="Cargando detalle">{[1, 2, 3, 4, 5].map((i) => <span key={i} className="esqueleto esqueleto-linea" />)}</div>}
        {error && <EstadoError error={error} reintentar={recargar} />}
        {v && !error && (
          <>
            <div className="detalle-encabezado"><InsigniaVehiculo estado={v.estado} /><span className="detalle-precio">{dinero(v.precio)}</span></div>
            <dl className="ficha">
              <div><dt>ID</dt><dd>#{v.idVehiculo}</dd></div>
              <div><dt>Marca</dt><dd>{v.marca}</dd></div>
              <div><dt>Modelo</dt><dd>{v.modelo}</dd></div>
              <div><dt>Placa</dt><dd><span className="placa">{v.placa}</span></dd></div>
              <div><dt>Chasis</dt><dd className="mono">{v.chasis}</dd></div>
              <div><dt>Año</dt><dd>{v.anio}</dd></div>
              <div><dt>Color</dt><dd>{v.color}</dd></div>
            </dl>
            <p className="resultado-tecnico">GET /api/vehiculos/{v.idVehiculo} → HTTP {status} · {actualizado ? hora(actualizado) : ''}</p>
          </>
        )}
      </aside>
    </>
  );
}
