import { useEffect, useState } from 'react';

/** Devuelve el valor cuando deja de cambiar durante `ms` (400 ms para el filtro por marca). */
export function useDebounce(valor, ms = 400) {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}
