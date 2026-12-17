/* Conexión con la base de datos de LOLU (Supabase), sin bibliotecas.
   La clave de acá es la pública ("publishable" o "anon"): puede verse. Los permisos los controla la base.
   NUNCA poner acá la clave "secret" ni "service_role". */
const LOLU = (() => {
  const BASE = "https://gcvxragvqcerulcgkbdd.supabase.co";
  const CLAVE = "sb_publishable_8uyfHKQ5FIlpSFCxrjWifw_tzm_EYrK";
  const GUARDA = "lolu-sesion";

  const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDA)); } catch { return null; } };
  const guardar = (s) => { try { s ? localStorage.setItem(GUARDA, JSON.stringify(s)) : localStorage.removeItem(GUARDA); } catch { /* sin almacenamiento */ } };

  const MENSAJES = [
    [/invalid login credentials/i, "El correo o la contraseña no coinciden."],
    [/already registered|already been registered/i, "Ese correo ya tiene cuenta. Probá entrar."],
    [/password.*(short|least|characters)|weak/i, "La contraseña tiene que tener 8 caracteres o más y no ser muy común."],
    [/email.*invalid|validate email/i, "Revisá el correo: no parece válido."],
    [/rate limit|too many/i, "Hubo muchos intentos seguidos. Esperá unos minutos y probá de nuevo."],
    [/not confirmed/i, "Falta confirmar el correo. Buscá el mensaje que te mandamos."],
  ];
  class Falla extends Error { constructor(m, estado) { super(m); this.estado = estado; } }

  async function pedir(ruta, { metodo = "GET", cuerpo, token, ...resto } = {}) {
    let r;
    try {
      r = await fetch(BASE + ruta, {
        method: metodo, ...resto,
        headers: { apikey: CLAVE, "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }), ...resto.headers },
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      });
    } catch { throw new Falla("No hay conexión. Revisá internet y probá de nuevo.", 0); }
    const texto = await r.text();
    let datos = null;
    try { datos = texto ? JSON.parse(texto) : null; } catch { /* respuesta sin JSON */ }
    if (!r.ok) {
      const original = datos?.msg || datos?.error_description || datos?.message || "";
      const propio = MENSAJES.find(([re]) => re.test(original))?.[1];
      // P0001 son los avisos que escribimos nosotros en la base
      throw new Falla(propio || (datos?.code === "P0001" ? original : "No se pudo completar. Probá de nuevo en un rato."), r.status);
    }
    return datos;
  }

  const abrir = (d) => {
    const s = { token: d.access_token, renueva: d.refresh_token, vence: Date.now() + d.expires_in * 1000, id: d.user.id, correo: d.user.email };
    guardar(s);
    return s;
  };

  let renovando = null;
  async function token() {
    const s = leer();
    if (!s) throw new Falla("Entrá a tu cuenta para seguir.", 401);
    if (s.vence - Date.now() > 60000) return s.token;
    renovando ??= pedir("/auth/v1/token?grant_type=refresh_token", { metodo: "POST", cuerpo: { refresh_token: s.renueva }, keepalive: true })
      .then((d) => abrir(d).token)
      .catch((e) => {
        if (e.estado >= 400 && e.estado < 500 && e.estado !== 429) { guardar(null); throw new Falla("Tu sesión venció. Entrá de nuevo.", 401); }
        throw e;
      })
      .finally(() => { renovando = null; });
    return renovando;
  }

  return {
    activa: Boolean(BASE && CLAVE),
    sesion: leer,
    token,
    entrar: async (correo, contra) => abrir(await pedir("/auth/v1/token?grant_type=password", { metodo: "POST", cuerpo: { email: correo, password: contra } })),
    registrar: async (correo, contra, datos) => {
      const d = await pedir("/auth/v1/signup", { metodo: "POST", cuerpo: { email: correo, password: contra, data: datos } });
      return d.access_token ? abrir(d) : null;   // null: hay que confirmar el correo
    },
    salir: async () => {
      const s = leer();
      guardar(null);
      if (s) await pedir("/auth/v1/logout?scope=local", { metodo: "POST", token: s.token }).catch(() => {});
    },
    olvidar: () => guardar(null),
    hacer: async (nombre, datos = {}, resto = {}) => pedir(`/rest/v1/rpc/${nombre}`, { metodo: "POST", cuerpo: datos, token: await token(), ...resto }),
    codigoValido: (codigo) => pedir("/rest/v1/rpc/invitacion_valida", { metodo: "POST", cuerpo: { p_codigo: codigo } }),   // sin cuenta
    leerTabla: async (consulta) => pedir(`/rest/v1/${consulta}`, { token: await token() }),
    cambiarTabla: async (consulta, datos) => pedir(`/rest/v1/${consulta}`, { metodo: "PATCH", cuerpo: datos, token: await token(), headers: { Prefer: "return=minimal" } }),
    // ---- Invitación: el link compartido termina en ?invita=CODIGO y se recuerda hasta crear la cuenta ----
    invitacion: () => {
      const limpio = (c) => /^[A-Z0-9]{6}$/i.test(c || "") ? c.toUpperCase() : "";
      const nuevo = limpio(new URLSearchParams(location.search).get("invita"));
      try { if (nuevo) localStorage.setItem("lolu-invita", nuevo); return nuevo || limpio(localStorage.getItem("lolu-invita")); } catch { return nuevo; }
    },
    olvidarInvitacion: () => { try { localStorage.removeItem("lolu-invita"); } catch { /* sin almacenamiento */ } },
    // ---- Ayudas para las páginas ----
    seguro: (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`),
    pesos: (n) => "$ " + Number(n || 0).toLocaleString("es-UY", { maximumFractionDigits: 2 }),
    fecha: (f, hora) => new Date(f).toLocaleString("es-UY", { day: "numeric", month: "short", year: "numeric", ...(hora && { hour: "2-digit", minute: "2-digit", hour12: false }) }),
  };
})();
