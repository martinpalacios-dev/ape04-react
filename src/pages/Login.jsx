import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Car, Eye, EyeOff } from 'lucide-react';
import { iniciarSesion } from '../api/recursos.js';
import { Aviso } from '../components/Comunes.jsx';

/** Login: POST /oauth/token por NGINX (sin Authorization). El token queda solo en memoria. */
export function Login() {
  const navegar = useNavigate();
  const { state } = useLocation();
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [ver, setVer] = useState(false);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const refUsuario = useRef(null), refClave = useRef(null);

  useEffect(() => { refUsuario.current?.focus(); }, []);

  async function enviar(ev) {
    ev.preventDefault();
    if (enviando) return; // sin doble envío
    const e = { usuario: usuario.trim() ? null : 'Escriba su usuario.', contrasena: contrasena ? null : 'Escriba su contraseña.' };
    setErrores(e);
    if (e.usuario) return refUsuario.current.focus();
    if (e.contrasena) return refClave.current.focus();
    setEnviando(true); setError(null);
    const clave = contrasena;
    setContrasena(''); // la contraseña no permanece en el campo
    const r = await iniciarSesion(usuario.trim(), clave);
    setEnviando(false);
    if (r.ok) { navegar(state?.volver || '/resumen', { replace: true }); return; }
    setError(r.error);
    if (r.error.tipo === 'NoAutenticado') setErrores({ contrasena: 'Verifique el usuario y la contraseña.' });
    refClave.current?.focus();
  }

  return (
    <div className="login">
      <div className="login-marca">
        <div className="logo-grande"><Car className="icono" aria-hidden="true" /></div>
        <p className="marca-nombre">AutoGestión</p>
        <p className="marca-lema">Consulta de vehículos y ventas</p>
      </div>
      <div className="login-tarjeta">
        <form className="login-form" onSubmit={enviar} noValidate>
          <h1>Iniciar sesión</h1>
          <p className="texto-secundario">Plataforma de consulta. Use su cuenta (por ejemplo, usuario_consulta).</p>
          {state?.aviso && !error && <Aviso tipo="advertencia">{state.aviso}</Aviso>}
          {error && <Aviso tipo="error" titulo={error.titulo} error={error}>{error.mensaje}</Aviso>}

          <div className={`campo${errores.usuario ? ' con-error' : ''}`}>
            <label htmlFor="usuario">Usuario *</label>
            <div className="campo-control">
              <input id="usuario" ref={refUsuario} value={usuario} autoComplete="username" autoCapitalize="none" spellCheck="false"
                aria-invalid={!!errores.usuario} aria-describedby="usuario-ayuda" disabled={enviando}
                onChange={(e) => { setUsuario(e.target.value.replace(/\s/g, '')); setErrores((x) => ({ ...x, usuario: null })); }} />
            </div>
            <p id="usuario-ayuda" className="campo-ayuda">{errores.usuario ? `⚠ ${errores.usuario}` : 'Por ejemplo: usuario_consulta'}</p>
          </div>

          <div className={`campo${errores.contrasena ? ' con-error' : ''}`}>
            <label htmlFor="contrasena">Contraseña *</label>
            <div className="campo-control">
              <input id="contrasena" ref={refClave} type={ver ? 'text' : 'password'} value={contrasena} autoComplete="current-password"
                aria-invalid={!!errores.contrasena} aria-describedby="clave-ayuda" disabled={enviando}
                onChange={(e) => { setContrasena(e.target.value); setErrores((x) => ({ ...x, contrasena: null })); }} />
              <button type="button" className="btn-icono" aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={ver} onClick={() => setVer(!ver)}>
                {ver ? <EyeOff className="icono" aria-hidden="true" /> : <Eye className="icono" aria-hidden="true" />}
              </button>
            </div>
            <p id="clave-ayuda" className="campo-ayuda">{errores.contrasena ? `⚠ ${errores.contrasena}` : 'Distingue mayúsculas y minúsculas.'}</p>
          </div>

          <button type="submit" className={`btn btn-primario btn-bloque${enviando ? ' cargando' : ''}`} disabled={enviando} aria-busy={enviando}>
            {enviando && <span className="spinner" aria-hidden="true" />}<span>{enviando ? 'Verificando credenciales…' : 'Ingresar'}</span>
          </button>
          <p className="login-pie">Conexión a través de NGINX · la sesión se guarda solo en memoria.</p>
        </form>
      </div>
    </div>
  );
}
