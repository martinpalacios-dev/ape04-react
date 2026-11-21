// Sesión SOLO en memoria: el token nunca se guarda en localStorage, sessionStorage,
// IndexedDB, cookies, la URL ni la consola. Al recargar la página hay que iniciar sesión otra vez.

let token = null;
let estado = { usuario: null, roles: [], expiraEn: null, version: 0 };
const oyentes = new Set();

function avisar() {
  estado = { ...estado, version: estado.version + 1 };
  oyentes.forEach((f) => f());
}

export const sesion = {
  obtener: () => estado, // instantánea para useSyncExternalStore
  suscribir(fn) { oyentes.add(fn); return () => oyentes.delete(fn); },

  activa: () => token !== null && (estado.expiraEn === null || Date.now() < estado.expiraEn),
  token: () => (sesion.activa() ? token : null),
  restanteMs: () => (estado.expiraEn ? Math.max(0, estado.expiraEn - Date.now()) : 0),
  rol() {
    const limpio = estado.roles.map((r) => r.replace(/^ROLE_/, ''));
    return ['ADMIN', 'OPERADOR', 'CONSULTA'].find((r) => limpio.includes(r)) ?? (limpio[0] || 'SIN ROL');
  },

  establecerToken(valor, expiraEnSegundos) {
    token = valor;
    estado = { ...estado, expiraEn: Date.now() + (expiraEnSegundos > 0 ? expiraEnSegundos : 1800) * 1000 };
    avisar();
  },
  establecerIdentidad(usuario, roles) {
    estado = { ...estado, usuario, roles: [...roles] };
    avisar();
  },
  cerrar() {
    token = null;
    estado = { usuario: null, roles: [], expiraEn: null, version: estado.version };
    avisar();
  }
};
