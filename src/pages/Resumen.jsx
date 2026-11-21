import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/recursos.js';
import { useFetch } from '../hooks/useFetch.js';
import { useActualizacionAuto } from '../hooks/useActualizacion.js';
import { useCatalogos } from '../hooks/useCatalogos.jsx';
import { BarraActualizacion, EstadoError, InsigniaVenta, Migas, useAuto } from '../components/Comunes.jsx';
import { sumarCentavos, centavosAUsd } from '../lib/dinero.js';
import { dinero, fechaLocal, ESTADOS_VENTA } from '../lib/formato.js';

const ESTADOS = ['COMPLETADA', 'PENDIENTE', 'EN_REVISION', 'FALLIDA'];
const ESTADOS_VEH = [['DISPONIBLE', 'Disponibles', 'exito'], ['RESERVADO', 'Reservados', 'advertencia'], ['VENDIDO', 'Vendidos', 'neutro']];

/**
 * Indicadores calculados SOLO con respuestas reales:
 * - Total y conteo por estado: GET /api/ventas?limit=1 y ?estado=X&limit=1 (campo total).
 * - Monto de las COMPLETADAS: todas sus páginas (limit=100), sumando en centavos enteros.
 * - Última venta: primera de GET /api/ventas?limit=1. Vehículos por estado: GET /api/vehiculos.
 */
async function cargarResumen(signal) {
  const [todas, ...porEstado] = await Promise.all([
    api.ventas({ limit: 1 }, signal),
    ...ESTADOS.map((e) => api.ventas({ estado: e, limit: 1 }, signal))
  ]);
  const fallo = [todas, ...porEstado].find((r) => !r.ok);
  if (fallo) return fallo;

  const completadas = [];
  for (let offset = 0; ; offset += 100) {
    const r = await api.ventas({ estado: 'COMPLETADA', limit: 100, offset }, signal);
    if (!r.ok) return r;
    completadas.push(...r.datos.items);
    if (completadas.length >= r.datos.total || r.datos.items.length === 0) break;
  }
  const veh = await api.vehiculos(null, signal);
  if (!veh.ok) return veh;

  return {
    ok: true, status: 200,
    datos: {
      total: todas.datos.total,
      ultima: todas.datos.items[0] ?? null,
      conteos: Object.fromEntries(ESTADOS.map((e, i) => [e, porEstado[i].datos.total])),
      montoCentavos: sumarCentavos(completadas.map((v) => v.precioAcordado)),
      completadasSumadas: completadas.length,
      vehiculos: veh.datos.reduce((m, v) => ({ ...m, [v.estado]: (m[v.estado] ?? 0) + 1 }), {}),
      totalVehiculos: veh.datos.length
    }
  };
}

function Barras({ etiqueta, filas, total }) {
  const max = Math.max(1, ...filas.map((f) => f.valor));
  return (
    <figure className="grafico" aria-label={etiqueta}>
      <figcaption>{etiqueta}</figcaption>
      <ul>
        {filas.map((f) => (
          <li key={f.clave}>
            <span className="grafico-etiqueta">{f.insignia}</span>
            <span className="grafico-pista" aria-hidden="true">
              <span className={`grafico-barra barra-${f.clase}`} style={{ width: `${(f.valor / max) * 100}%` }} />
            </span>
            <span className="grafico-valor">{f.valor}<span className="tenue"> · {total ? Math.round((f.valor / total) * 100) : 0} %</span></span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export function Resumen() {
  const cat = useCatalogos();
  const [auto, setAuto] = useAuto();
  const pedir = useCallback((s) => cargarResumen(s), []);
  const { cargando, datos: d, error, actualizado, recargar } = useFetch(pedir, []);
  useActualizacionAuto(auto, recargar);

  return (
    <section className="vista" aria-labelledby="t-resumen">
      <Migas items={[{ texto: 'Inicio', a: '/resumen' }, { texto: 'Resumen' }]} />
      <header className="vista-cabecera vista-cabecera-fila">
        <div>
          <h1 id="t-resumen">Resumen</h1>
          <p className="texto-secundario">Indicadores calculados con las respuestas reales de la API.</p>
        </div>
        <BarraActualizacion actualizado={actualizado} cargando={cargando} recargar={recargar} auto={auto} setAuto={setAuto} />
      </header>

      {error && <EstadoError error={error} reintentar={recargar} />}
      {!d && cargando && <div className="kpis">{[1, 2, 3, 4].map((i) => <div key={i} className="tarjeta kpi esqueleto" aria-hidden="true" />)}</div>}

      {d && (
        <>
          <div className="kpis">
            <Link to="/ventas" className="tarjeta kpi">
              <span className="kpi-etiqueta">Ventas registradas</span>
              <span className="kpi-valor">{d.total}</span>
              <span className="kpi-sub">GET /api/ventas · campo total</span>
            </Link>
            <Link to="/ventas?estado=COMPLETADA" className="tarjeta kpi kpi-exito">
              <span className="kpi-etiqueta">Monto de las completadas</span>
              <span className="kpi-valor">{centavosAUsd(d.montoCentavos)}</span>
              <span className="kpi-sub">Suma de {d.completadasSumadas} ventas en centavos enteros</span>
            </Link>
            <Link to="/ventas?estado=COMPLETADA" className="tarjeta kpi">
              <span className="kpi-etiqueta">Tasa de éxito</span>
              <span className="kpi-valor">{d.total ? Math.round((d.conteos.COMPLETADA / d.total) * 100) : 0} %</span>
              <span className="kpi-sub">{d.conteos.COMPLETADA} completadas de {d.total}</span>
            </Link>
            <Link to="/vehiculos" className="tarjeta kpi">
              <span className="kpi-etiqueta">Vehículos disponibles</span>
              <span className="kpi-valor">{d.vehiculos.DISPONIBLE ?? 0}</span>
              <span className="kpi-sub">de {d.totalVehiculos} en el catálogo</span>
            </Link>
          </div>

          <div className="rejilla-resumen">
            <div className="tarjeta">
              <h2>Ventas por estado</h2>
              <Barras etiqueta="Número de ventas por estado" total={d.total}
                filas={ESTADOS.map((e) => ({ clave: e, valor: d.conteos[e], clase: ESTADOS_VENTA[e].clase, insignia: <Link to={`/ventas?estado=${e}`}><InsigniaVenta estado={e} /></Link> }))} />
              <p className="nota">Cada cifra proviene de GET /api/ventas?estado=X&limit=1 (campo total), por lo que coincide con la API.</p>
            </div>
            <div className="tarjeta">
              <h2>Vehículos por estado</h2>
              <Barras etiqueta="Número de vehículos por estado" total={d.totalVehiculos}
                filas={ESTADOS_VEH.map(([e, t, c]) => ({ clave: e, valor: d.vehiculos[e] ?? 0, clase: c, insignia: <span className={`insignia insignia-${c}`}>{t}</span> }))} />
              <p className="nota">Calculado a partir de GET /api/vehiculos.</p>
            </div>
            <div className="tarjeta">
              <h2>Última venta</h2>
              {d.ultima ? (
                <Link to={`/ventas/${d.ultima.id}`} className="ultima-venta">
                  <span className="ultima-id">#{d.ultima.id}</span>
                  <InsigniaVenta estado={d.ultima.estado} />
                  <span className="ultima-linea">{cat.nombreVehiculo(d.ultima.vehiculoId)}</span>
                  <span className="ultima-linea tenue">{cat.nombreComprador(d.ultima.compradorId)}</span>
                  <span className="ultima-precio">{dinero(d.ultima.precioAcordado, d.ultima.moneda)}</span>
                  <span className="tenue">{fechaLocal(d.ultima.fechaUTC)}</span>
                </Link>
              ) : <p className="texto-secundario">Aún no hay ventas.</p>}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
