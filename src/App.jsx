import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SesionProvider, RutaProtegida } from './auth/SesionContext.jsx';
import { CatalogosProvider } from './hooks/useCatalogos.jsx';
import { Layout } from './components/Layout.jsx';
import { Login } from './pages/Login.jsx';
import { Resumen } from './pages/Resumen.jsx';
import { Vehiculos } from './pages/Vehiculos.jsx';
import { VehiculoDetalle } from './pages/VehiculoDetalle.jsx';
import { Ventas } from './pages/Ventas.jsx';
import { VentaDetalle } from './pages/VentaDetalle.jsx';
import { EstadoVacio } from './components/Comunes.jsx';

export function App() {
  return (
    <BrowserRouter>
      <SesionProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<RutaProtegida><CatalogosProvider><Layout /></CatalogosProvider></RutaProtegida>}>
            <Route index element={<Navigate to="/resumen" replace />} />
            <Route path="/resumen" element={<Resumen />} />
            <Route path="/vehiculos" element={<Vehiculos />}>
              <Route path=":id" element={<VehiculoDetalle />} />
            </Route>
            <Route path="/ventas" element={<Ventas />}>
              <Route path=":id" element={<VentaDetalle />} />
            </Route>
            <Route path="*" element={<EstadoVacio titulo="Página no encontrada" texto="Use el menú para ir a Resumen, Vehículos o Ventas." />} />
          </Route>
        </Routes>
      </SesionProvider>
    </BrowserRouter>
  );
}
