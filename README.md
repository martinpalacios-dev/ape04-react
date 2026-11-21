# APE 04 · Cliente React (consulta) — AutoGestión

Cliente web de **consulta** de la arquitectura multicanal (pruebas P14–P16). Lee vehículos y ventas reales a través de NGINX. **No registra ventas**: no llama a `POST /api/ventas` ni muestra formularios o botones de venta.

## Por qué se construyó desde cero
El proyecto base `reactweb` pertenece a un deber anterior con otro dominio y otra estructura (sin enrutamiento, sin sesión OAuth y sin manejo de errores problem+json). Adaptarlo exigía reescribir casi todo, así que, como permite la guía cuando la base no es viable, se creó un proyecto nuevo con Vite + React 19 que conserva la misma arquitectura de servicios.

## Ejecución
```bash
npm install
npm test           # lector de errores y sumas en centavos
npm run dev        # http://localhost:5173
```
Requisitos: Node ≥ 22.12 y el backend levantado (NGINX en 127.0.0.1:8090). Vite reenvía `/oauth` y `/api` a NGINX (variable `APE04_API_URL`, ver `.env.example`).

| Componente | Puerto |
|---|---|
| React (Vite) | 5173 |
| NGINX (entrada única) | 8090 |
| Vehículos A / B (Spring) | 8092 / 8093 |
| Ventas y compradores (FastAPI) | 8000 |

## Seguridad
- Login con `POST /oauth/token` (form-urlencoded) **sin** encabezado Authorization: NGINX inyecta las credenciales del cliente. El navegador no conoce ningún secreto.
- El token vive **solo en memoria** (no `localStorage`, no `sessionStorage`, no cookies). Recargar la página pide iniciar sesión otra vez.
- Un 401 o el vencimiento del token (60 min) cierran la sesión y vuelven al login conservando la ruta pedida.
- Sin contraseñas, tokens ni claves en el repositorio.

## Funciones
- **Resumen**: total de ventas y conteo por estado (`?estado=X&limit=1`, campo `total`), monto de las completadas (todas las páginas, suma en centavos enteros), tasa de éxito, vehículos por estado y última venta.
- **Vehículos (P14, P15)**: filtro `?marca=` con debounce de 400 ms, «Limpiar filtro», orden por columna, detalle `GET /api/vehiculos/{id}`.
- **Ventas (P16)**: paginación `limit/offset`, filtro por estado, nombres de vehículo y comprador resueltos con los catálogos, detalle `GET /api/ventas/{id}`.
- Filtros, orden, página y detalle viven en la URL (Atrás funciona, la vista se comparte).
- Peticiones anteriores se cancelan con AbortController (sin carreras de respuestas).
- Actualización manual o automática cada 30 s (pausada con la pestaña oculta).

## Heurísticas de Nielsen
| Heurística | Aplicación |
|---|---|
| Visibilidad del estado | Esqueletos de carga, «Actualizado hace X», contador de sesión, banner sin conexión |
| Relación con el mundo real | Estados en español con ícono y color, fechas en hora local, montos en USD |
| Control y libertad | Esc o × cierran el detalle, «Limpiar filtro», «Ver todas», botón Atrás del navegador |
| Consistencia | Mismos colores, insignias y textos que Windows Forms y la PWA |
| Prevención de errores | Sin acciones de escritura; validación del login antes de enviar |
| Reconocer antes que recordar | Migas de pan, nombres en lugar de solo IDs, filtros visibles como chips |
| Flexibilidad | Navegación con teclado (Enter/Espacio en filas), orden por columna |
| Diseño minimalista | Indicadores clave arriba, detalle solo al pedirlo |
| Recuperarse de errores | Mensaje del servidor en español, «Reintentar» y detalles técnicos (código, traceId) |
| Ayuda | Nota de plataforma de consulta y textos de ayuda en cada campo |

Diseño adaptable probado sin desplazamiento horizontal a 320, 375, 768, 1024, 1440 y 1920 px; en móvil la tabla se muestra como tarjetas y el detalle como hoja inferior.

## Capturas de la pestaña Network
Al capturar las herramientas del navegador, **tape el encabezado Authorization y el token**, y no abra las pestañas Payload ni Response de la petición `/oauth/token`.
