import { leerError, errorSinConexion, errorTiempoAgotado, errorCancelado } from '../lib/errores.js';
import { sesion } from '../auth/sesion.js';

// Vacío por defecto: mismo origen, el proxy de Vite reenvía a NGINX.
const BASE = (import.meta.env?.VITE_API_BASE || '').replace(/\/$/, '');
export const TIEMPO_MAXIMO_MS = 10_000;

const oyentes401 = new Set();
export function alExpirarSesion(fn) { oyentes401.add(fn); return () => oyentes401.delete(fn); }

/**
 * Petición con Fetch nativo: timeout de 10 s, cancelación (AbortController), UTF-8 y lector de errores.
 * Devuelve { ok, status, datos, error, ms }. Solo se usan GET y el POST del login: este cliente no vende.
 */
export async function peticion(metodo, ruta, { formulario, autenticada = true, signal, esLogin = false } = {}) {
  const ctx = { metodo, ruta, esLogin };
  const cabeceras = { Accept: 'application/json, application/problem+json' };

  if (autenticada) {
    const t = sesion.token();
    if (!t) {
      const e = leerError(401, '', ctx);
      oyentes401.forEach((f) => f(e));
      return { ok: false, status: 401, error: e, ms: 0 };
    }
    cabeceras.Authorization = `Bearer ${t}`;
  }

  const control = new AbortController();
  let porTiempo = false;
  const temporizador = setTimeout(() => { porTiempo = true; control.abort(); }, TIEMPO_MAXIMO_MS);
  const alCancelar = () => control.abort();
  if (signal?.aborted) control.abort();
  signal?.addEventListener('abort', alCancelar, { once: true });

  const inicio = performance.now();
  try {
    const r = await fetch(BASE + ruta, {
      method: metodo,
      headers: cabeceras,
      body: formulario ? new URLSearchParams(formulario) : undefined,
      signal: control.signal,
      cache: 'no-store'
    });
    const texto = new TextDecoder('utf-8').decode(await r.arrayBuffer()); // siempre UTF-8
    const ms = Math.round(performance.now() - inicio);
    if (r.ok) {
      let datos = null;
      try { datos = texto ? JSON.parse(texto) : null; } catch { datos = null; }
      return { ok: true, status: r.status, datos, ms };
    }
    const error = leerError(r.status, texto, ctx);
    if (autenticada && r.status === 401) oyentes401.forEach((f) => f(error));
    return { ok: false, status: r.status, error, ms };
  } catch {
    const error = porTiempo ? errorTiempoAgotado(ctx) : signal?.aborted ? errorCancelado(ctx) : errorSinConexion(ctx);
    return { ok: false, status: null, error, ms: Math.round(performance.now() - inicio) };
  } finally {
    clearTimeout(temporizador);
    signal?.removeEventListener('abort', alCancelar);
  }
}
