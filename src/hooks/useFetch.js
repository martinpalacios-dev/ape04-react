import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Ejecuta una petición y gestiona cargando / datos / error.
 * Cancela la petición anterior (AbortController) cuando cambian las dependencias o se pide otra,
 * para evitar condiciones de carrera (por ejemplo, al escribir en el filtro).
 * @param {(signal: AbortSignal) => Promise<{ok,datos,error,status}>} pedir
 */
export function useFetch(pedir, deps) {
  const [estado, setEstado] = useState({ cargando: true, datos: null, error: null, status: null, actualizado: null });
  const control = useRef(null);
  const pedirRef = useRef(pedir);
  pedirRef.current = pedir;

  const ejecutar = useCallback(async ({ silencioso = false } = {}) => {
    control.current?.abort();
    const c = new AbortController();
    control.current = c;
    setEstado((e) => ({ ...e, cargando: true, error: silencioso ? e.error : null }));
    const r = await pedirRef.current(c.signal);
    if (c.signal.aborted || r.error?.tipo === 'Cancelado') return; // llegó otra petición más reciente
    setEstado(r.ok
      ? { cargando: false, datos: r.datos, error: null, status: r.status, actualizado: new Date() }
      : (e) => ({ ...e, cargando: false, error: r.error, status: r.status }));
  }, []);

  useEffect(() => {
    ejecutar();
    return () => control.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { ...estado, recargar: ejecutar };
}
