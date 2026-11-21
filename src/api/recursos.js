import { peticion } from './http.js';
import { sesion } from '../auth/sesion.js';

/** Login: x-www-form-urlencoded y SIN Authorization (NGINX inyecta el Basic del cliente OAuth). */
export async function iniciarSesion(usuario, contrasena, signal) {
  sesion.cerrar();
  const t = await peticion('POST', '/oauth/token', {
    formulario: { grant_type: 'password', username: usuario, password: contrasena },
    autenticada: false, esLogin: true, signal
  });
  if (!t.ok) return t;
  if (!t.datos?.access_token) {
    return { ok: false, status: t.status, error: { tipo: 'Desconocido', titulo: 'Respuesta inesperada', mensaje: 'La respuesta de inicio de sesión no contiene access_token.', status: t.status } };
  }
  sesion.establecerToken(t.datos.access_token, Number(t.datos.expires_in));
  const id = await peticion('GET', '/api/identidad', { signal });
  if (!id.ok) { sesion.cerrar(); return id; }
  sesion.establecerIdentidad(id.datos.usuario, id.datos.roles || []);
  return id;
}

// Solo lectura: este cliente NO registra ventas (no existe ninguna función POST /api/ventas).
export const api = {
  vehiculos: (marca, signal) =>
    peticion('GET', marca ? `/api/vehiculos?marca=${encodeURIComponent(marca)}` : '/api/vehiculos', { signal }),
  vehiculo: (id, signal) => peticion('GET', `/api/vehiculos/${encodeURIComponent(id)}`, { signal }),
  compradores: (limit, offset, signal) => peticion('GET', `/api/compradores?limit=${limit}&offset=${offset}`, { signal }),
  ventas: ({ estado, limit = 20, offset = 0 } = {}, signal) => {
    const q = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    if (estado) q.set('estado', estado);
    return peticion('GET', `/api/ventas?${q}`, { signal });
  },
  venta: (id, signal) => peticion('GET', `/api/ventas/${encodeURIComponent(id)}`, { signal })
};

/** Recorre todas las páginas de un listado paginado (limit=100) hasta cubrir `total`. */
export async function todasLasPaginas(pedir, signal) {
  const items = [];
  let total = Infinity;
  while (items.length < total) {
    const r = await pedir(100, items.length, signal);
    if (!r.ok) return r;
    total = r.datos.total;
    items.push(...(r.datos.items || []));
    if (!r.datos.items?.length) break;
  }
  return { ok: true, datos: { total, items } };
}
