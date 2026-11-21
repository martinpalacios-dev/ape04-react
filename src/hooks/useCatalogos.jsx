import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, todasLasPaginas } from '../api/recursos.js';

// Las ventas solo traen ids. Se cachea el catálogo completo de vehículos y todos los compradores
// (recorriendo páginas de 100) para mostrar "Kia Rio · TST-1822" y el nombre del comprador.
const Ctx = createContext(null);

export function CatalogosProvider({ children }) {
  const [estado, setEstado] = useState({ vehiculos: new Map(), compradores: new Map(), cargando: false, error: null, listo: false });
  const control = useRef(null);

  const cargar = useCallback(async () => {
    control.current?.abort();
    const c = new AbortController();
    control.current = c;
    setEstado((e) => ({ ...e, cargando: true, error: null }));
    const [v, comp] = await Promise.all([api.vehiculos(null, c.signal), todasLasPaginas((l, o, s) => api.compradores(l, o, s), c.signal)]);
    if (c.signal.aborted) return;
    if (!v.ok || !comp.ok) {
      setEstado((e) => ({ ...e, cargando: false, error: (!v.ok ? v : comp).error }));
      return;
    }
    setEstado({
      vehiculos: new Map(v.datos.map((x) => [x.idVehiculo, x])),
      compradores: new Map(comp.datos.items.map((x) => [x.id, x])),
      cargando: false, error: null, listo: true
    });
  }, []);

  useEffect(() => { cargar(); return () => control.current?.abort(); }, [cargar]);

  const valor = useMemo(() => ({
    ...estado,
    recargar: cargar,
    nombreVehiculo(id) {
      const v = estado.vehiculos.get(id);
      return v ? `${v.marca} ${v.modelo} · ${v.placa}` : '—';
    },
    nombreComprador(id) { return estado.compradores.get(id)?.nombre ?? '—'; }
  }), [estado, cargar]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export const useCatalogos = () => useContext(Ctx);
