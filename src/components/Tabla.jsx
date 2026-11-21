import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react';
import { FilasEsqueleto } from './Comunes.jsx';

/**
 * Tabla accesible con encabezado fijo, orden por columna (aria-sort) y filas seleccionables
 * con el ratón o con el teclado (Tab para enfocar, Enter o Espacio para abrir).
 * En pantallas angostas cada fila se presenta como tarjeta (data-etiqueta).
 */
export function Tabla({ etiqueta, columnas, filas, clave, orden, alOrdenar, alAbrir, seleccionada, cargando }) {
  return (
    <div className="tabla-contenedor" role="region" aria-label={etiqueta} tabIndex={0}>
      <table className="tabla" aria-busy={cargando}>
        <caption className="solo-lectores">{etiqueta}. Use Tab para recorrer las filas y Enter para ver el detalle.</caption>
        <thead>
          <tr>
            {columnas.map((c) => {
              const activa = orden?.campo === c.campo;
              const dir = activa ? orden.dir : null;
              return (
                <th key={c.campo} data-col={c.campo} scope="col" className={c.alinear === 'derecha' ? 'a-derecha' : undefined}
                  aria-sort={c.ordenable ? (dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none') : undefined}>
                  {c.ordenable ? (
                    <button type="button" className="th-boton" onClick={() => alOrdenar(c.campo)}>
                      {c.titulo}
                      {dir === 'asc' ? <ArrowUp className="icono" aria-hidden="true" /> : dir === 'desc' ? <ArrowDown className="icono" aria-hidden="true" /> : <ArrowUpDown className="icono tenue" aria-hidden="true" />}
                    </button>
                  ) : c.titulo}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {cargando && filas.length === 0 ? <FilasEsqueleto columnas={columnas.length} /> : filas.map((f) => {
            const id = f[clave];
            return (
              <tr key={id} tabIndex={0} className={seleccionada === id ? 'seleccionada' : undefined}
                aria-selected={seleccionada === id}
                onClick={() => alAbrir(f)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alAbrir(f); } }}>
                {columnas.map((c) => (
                  <td key={c.campo} data-col={c.campo} data-etiqueta={c.titulo} className={c.alinear === 'derecha' ? 'a-derecha' : undefined}>
                    {c.render ? c.render(f) : f[c.campo]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Ordena una lista según { campo, dir } (texto sin distinguir mayúsculas; números como números). */
export function ordenar(lista, orden) {
  if (!orden?.campo) return lista;
  const f = orden.dir === 'desc' ? -1 : 1;
  return [...lista].sort((a, b) => {
    const x = a[orden.campo], y = b[orden.campo];
    if (typeof x === 'number' && typeof y === 'number') return (x - y) * f;
    return String(x ?? '').localeCompare(String(y ?? ''), 'es', { sensitivity: 'base', numeric: true }) * f;
  });
}
