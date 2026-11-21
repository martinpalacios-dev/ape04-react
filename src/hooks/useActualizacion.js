import { useEffect, useState } from 'react';

/**
 * Actualización automática opcional cada `ms` milisegundos.
 * Se pausa cuando la pestaña no está visible y se reanuda al volver (no gasta peticiones en segundo plano).
 */
export function useActualizacionAuto(activa, recargar, ms = 30_000) {
  useEffect(() => {
    if (!activa) return undefined;
    let t = null;
    const programar = () => { clearInterval(t); t = setInterval(() => { if (!document.hidden) recargar({ silencioso: true }); }, ms); };
    const alVolver = () => { if (!document.hidden) recargar({ silencioso: true }); };
    programar();
    document.addEventListener('visibilitychange', alVolver);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', alVolver); };
  }, [activa, recargar, ms]);
}

/** Texto "hace X" que se renueva solo. */
export function useHaceTiempo(fecha) {
  const [, forzar] = useState(0);
  useEffect(() => {
    const t = setInterval(() => forzar((n) => n + 1), 10_000);
    return () => clearInterval(t);
  }, []);
  if (!fecha) return '';
  const s = Math.max(0, Math.round((Date.now() - fecha.getTime()) / 1000));
  if (s < 10) return 'hace unos segundos';
  if (s < 60) return `hace ${s} s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h`;
}

/** Estado de la conexión del navegador. */
export function useEnLinea() {
  const [enLinea, setEnLinea] = useState(navigator.onLine);
  useEffect(() => {
    const a = () => setEnLinea(true), b = () => setEnLinea(false);
    window.addEventListener('online', a); window.addEventListener('offline', b);
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b); };
  }, []);
  return enLinea;
}
