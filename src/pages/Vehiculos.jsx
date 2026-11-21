import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { api } from '../api/recursos.js';
import { useFetch } from '../hooks/useFetch.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useActualizacionAuto } from '../hooks/useActualizacion.js';
import { Tabla, ordenar } from '../components/Tabla.jsx';
import { BarraActualizacion, EstadoError, EstadoVacio, InsigniaVehiculo, Migas, useAuto } from '../components/Comunes.jsx';
import { dinero } from '../lib/formato.js';

const COLUMNAS = [
  { campo: 'idVehiculo', titulo: 'ID', ordenable: true, alinear: 'derecha' },
  { campo: 'marca', titulo: 'Marca', ordenable: true },
  { campo: 'modelo', titulo: 'Modelo', ordenable: true },
  { campo: 'placa', titulo: 'Placa', ordenable: true, render: (v) => <span className="placa">{v.placa}</span> },
  { campo: 'anio', titulo: 'Año', ordenable: true, alinear: 'derecha' },
  { campo: 'color', titulo: 'Color', ordenable: true },
  { campo: 'precio', titulo: 'Precio', ordenable: true, alinear: 'derecha', render: (v) => dinero(v.precio) },
  { campo: 'estado', titulo: 'Estado', ordenable: true, render: (v) => <InsigniaVehiculo estado={v.estado} /> }
];

/** P14 y P15: catálogo real con filtro por marca (?marca=, debounce 400 ms), orden por columna y detalle. */
export function Vehiculos() {
  const [params, setParams] = useSearchParams();
  const navegar = useNavigate();
  const { id } = useParams();
  const marcaUrl = params.get('marca') ?? '';
  const [texto, setTexto] = useState(marcaUrl);
  const marca = useDebounce(texto.trim(), 400);
  const [campo, dir] = (params.get('orden') ?? 'idVehiculo:asc').split(':');
  const orden = { campo, dir };
  const [auto, setAuto] = useAuto();

  // El filtro vive en la URL: Atrás funciona y la vista se puede compartir.
  useEffect(() => { setTexto(marcaUrl); }, [marcaUrl]);
  const primera = useRef(true);
  useEffect(() => {
    if (primera.current) { primera.current = false; return; }
    if (marca === marcaUrl) return;
    const p = new URLSearchParams(params);
    if (marca) p.set('marca', marca); else p.delete('marca');
    setParams(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marca]);

  const pedir = useCallback((signal) => api.vehiculos(marcaUrl || null, signal), [marcaUrl]);
  const { cargando, datos, error, actualizado, recargar } = useFetch(pedir, [marcaUrl]);
  useActualizacionAuto(auto, recargar);

  const filas = useMemo(() => ordenar(datos ?? [], orden), [datos, campo, dir]); // eslint-disable-line react-hooks/exhaustive-deps
  const porEstado = useMemo(() => (datos ?? []).reduce((m, v) => ({ ...m, [v.estado]: (m[v.estado] ?? 0) + 1 }), {}), [datos]);

  const alOrdenar = (c) => {
    const p = new URLSearchParams(params);
    p.set('orden', `${c}:${campo === c && dir === 'asc' ? 'desc' : 'asc'}`);
    setParams(p);
  };
  const limpiar = () => { setTexto(''); const p = new URLSearchParams(params); p.delete('marca'); setParams(p); };
  const qs = params.toString() ? `?${params}` : '';

  let cuerpo;
  if (error && !datos) cuerpo = <EstadoError error={error} reintentar={recargar} />;
  else if (!cargando && datos && datos.length === 0) {
    cuerpo = marcaUrl
      ? <EstadoVacio titulo={`Sin vehículos de «${marcaUrl}»`} texto="El servidor respondió correctamente, pero no hay coincidencias. Revise la marca o limpie el filtro." accion={<button type="button" className="btn btn-secundario" onClick={limpiar}>Limpiar filtro</button>} />
      : <EstadoVacio titulo="Aún no hay vehículos" texto="Cuando la administración registre vehículos aparecerán aquí." />;
  } else {
    cuerpo = (
      <Tabla etiqueta="Catálogo de vehículos" columnas={COLUMNAS} filas={filas} clave="idVehiculo" orden={orden} alOrdenar={alOrdenar}
        cargando={cargando} seleccionada={id ? Number(id) : null}
        alAbrir={(v) => navegar(`/vehiculos/${v.idVehiculo}${qs}`)} />
    );
  }

  return (
    <section className="vista" aria-labelledby="t-vehiculos">
      <Migas items={[{ texto: 'Inicio', a: '/resumen' }, { texto: 'Vehículos', a: '/vehiculos' }, ...(id ? [{ texto: `Vehículo #${id}` }] : [])]} />
      <header className="vista-cabecera">
        <h1 id="t-vehiculos">Vehículos</h1>
        <p className="texto-secundario">Catálogo real de la API Java, servido a través de NGINX.</p>
      </header>

      <div className={`maestro-detalle${id ? ' con-detalle' : ''}`}>
        <div className="tarjeta maestro">
          <div className="barra">
            <div className="buscador">
              <Search className="icono" aria-hidden="true" />
              <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Filtrar por marca (p. ej. Kia)" aria-label="Filtrar por marca" maxLength={40} />
            </div>
            <button type="button" className="btn btn-secundario" onClick={limpiar} disabled={!texto && !marcaUrl}><X className="icono" aria-hidden="true" /> Limpiar filtro</button>
          </div>
          <div className="barra barra-secundaria">
            <p className="contador" aria-live="polite">
              {datos ? `${datos.length} vehículo${datos.length === 1 ? '' : 's'}${marcaUrl ? ` de «${marcaUrl}»` : ''}` : ''}
              {datos && datos.length > 0 && <> · {['DISPONIBLE', 'RESERVADO', 'VENDIDO'].filter((e) => porEstado[e]).map((e) => `${porEstado[e]} ${e.toLowerCase()}${porEstado[e] === 1 ? '' : 's'}`).join(' · ')}</>}
            </p>
            <BarraActualizacion actualizado={actualizado} cargando={cargando} recargar={recargar} auto={auto} setAuto={setAuto} />
          </div>
          {error && datos && <EstadoError error={error} reintentar={recargar} />}
          {cuerpo}
        </div>
        <Outlet context={{ volver: `/vehiculos${qs}` }} />
      </div>
    </section>
  );
}
