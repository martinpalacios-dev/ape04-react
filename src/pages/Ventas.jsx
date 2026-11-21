import { useCallback } from 'react';
import { Outlet, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../api/recursos.js';
import { useFetch } from '../hooks/useFetch.js';
import { useActualizacionAuto } from '../hooks/useActualizacion.js';
import { useCatalogos } from '../hooks/useCatalogos.jsx';
import { Tabla } from '../components/Tabla.jsx';
import { BarraActualizacion, EstadoError, EstadoVacio, InsigniaVenta, Migas, useAuto } from '../components/Comunes.jsx';
import { dinero, fechaLocal, notificacion, ESTADOS_VENTA } from '../lib/formato.js';

const TAM = 20;
const FILTROS = [['', 'Todas'], ['COMPLETADA', 'Completadas'], ['PENDIENTE', 'Pendientes'], ['EN_REVISION', 'En revisión'], ['FALLIDA', 'Fallidas']];

/** P16: ventas reales con paginación (limit/offset) y filtro por estado en el servidor. Sin opción de registrar. */
export function Ventas() {
  const [params, setParams] = useSearchParams();
  const navegar = useNavigate();
  const { id } = useParams();
  const cat = useCatalogos();
  const estado = params.get('estado') ?? '';
  const pagina = Math.max(1, Number(params.get('pagina')) || 1);
  const [auto, setAuto] = useAuto();

  const pedir = useCallback((s) => api.ventas({ estado: estado || null, limit: TAM, offset: (pagina - 1) * TAM }, s), [estado, pagina]);
  const { cargando, datos, error, actualizado, recargar } = useFetch(pedir, [estado, pagina]);
  useActualizacionAuto(auto, recargar);

  const total = datos?.total ?? 0;
  const paginas = Math.max(1, Math.ceil(total / TAM));
  const items = datos?.items ?? [];
  const qs = params.toString() ? `?${params}` : '';

  const cambiar = (cambios) => {
    const p = new URLSearchParams(params);
    Object.entries(cambios).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    setParams(p);
  };

  const columnas = [
    { campo: 'id', titulo: 'Venta', alinear: 'derecha', render: (v) => <strong>#{v.id}</strong> },
    { campo: 'vehiculoId', titulo: 'Vehículo', render: (v) => <span>{cat.nombreVehiculo(v.vehiculoId)} <span className="tenue">#{v.vehiculoId}</span></span> },
    { campo: 'compradorId', titulo: 'Comprador', render: (v) => <span>{cat.nombreComprador(v.compradorId)} <span className="tenue">#{v.compradorId}</span></span> },
    { campo: 'precioAcordado', titulo: 'Precio acordado', alinear: 'derecha', render: (v) => dinero(v.precioAcordado, v.moneda) },
    { campo: 'estado', titulo: 'Estado', render: (v) => <InsigniaVenta estado={v.estado} /> },
    { campo: 'notificacion', titulo: 'Notificación', render: (v) => notificacion(v.estado, v.notificacion) },
    { campo: 'fechaUTC', titulo: 'Fecha (hora local)', render: (v) => fechaLocal(v.fechaUTC) }
  ];

  let cuerpo;
  if (error && !datos) cuerpo = <EstadoError error={error} reintentar={recargar} />;
  else if (!cargando && datos && items.length === 0) {
    cuerpo = estado
      ? <EstadoVacio titulo={`No hay ventas ${FILTROS.find(([v]) => v === estado)[1].toLowerCase()}`} texto="Elija otro estado o vea todas." accion={<button type="button" className="btn btn-secundario" onClick={() => cambiar({ estado: '', pagina: '' })}>Ver todas</button>} />
      : <EstadoVacio titulo="Aún no hay ventas" texto="Las ventas registradas desde la app móvil aparecerán aquí." />;
  } else {
    cuerpo = <Tabla etiqueta="Ventas" columnas={columnas} filas={items} clave="id" cargando={cargando} seleccionada={id ? Number(id) : null} alAbrir={(v) => navegar(`/ventas/${v.id}${qs}`)} />;
  }

  return (
    <section className="vista" aria-labelledby="t-ventas">
      <Migas items={[{ texto: 'Inicio', a: '/resumen' }, { texto: 'Ventas', a: '/ventas' }, ...(id ? [{ texto: `Venta #${id}` }] : [])]} />
      <header className="vista-cabecera">
        <h1 id="t-ventas">Ventas</h1>
        <p className="texto-secundario">Seguimiento de las ventas registradas desde la app móvil (FastAPI a través de NGINX).</p>
      </header>

      <div className={`maestro-detalle${id ? ' con-detalle' : ''}`}>
        <div className="tarjeta maestro">
          <div className="barra">
            <div className="chips" role="group" aria-label="Filtrar por estado">
              {FILTROS.map(([valor, texto]) => (
                <button key={valor || 'todas'} type="button" className={`chip${estado === valor ? ' activo' : ''}`} aria-pressed={estado === valor}
                  title={valor ? ESTADOS_VENTA[valor].ayuda : 'Todas las ventas'} onClick={() => cambiar({ estado: valor, pagina: '' })}>
                  {valor && <span aria-hidden="true">{ESTADOS_VENTA[valor].icono} </span>}{texto}
                </button>
              ))}
            </div>
          </div>
          <div className="barra barra-secundaria">
            <p className="contador" aria-live="polite">{datos ? `${total === 0 ? 0 : (pagina - 1) * TAM + 1}–${(pagina - 1) * TAM + items.length} de ${total} · página ${pagina} de ${paginas}` : ''}</p>
            <BarraActualizacion actualizado={actualizado} cargando={cargando} recargar={recargar} auto={auto} setAuto={setAuto} />
          </div>
          {cat.error && <p className="aviso-linea" role="status">No se pudieron cargar los nombres de vehículos o compradores; se muestran los números.</p>}
          {error && datos && <EstadoError error={error} reintentar={recargar} />}
          {cuerpo}
          <nav className="paginacion" aria-label="Paginación">
            <button type="button" className="btn btn-secundario" disabled={pagina <= 1 || cargando} onClick={() => cambiar({ pagina: pagina - 1 > 1 ? pagina - 1 : '' })}><ChevronLeft className="icono" aria-hidden="true" /> Anterior</button>
            <span>Página {pagina} de {paginas}</span>
            <button type="button" className="btn btn-secundario" disabled={pagina >= paginas || cargando} onClick={() => cambiar({ pagina: pagina + 1 })}>Siguiente <ChevronRight className="icono" aria-hidden="true" /></button>
          </nav>
        </div>
        <Outlet context={{ volver: `/ventas${qs}` }} />
      </div>
    </section>
  );
}
