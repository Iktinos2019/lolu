/* Funcionamiento de la tienda. Para cambiar productos o contacto: productos.js */
(() => {
  const $ = (s) => document.querySelector(s);
  const CLAVE = "lolu-pedido";
  const seguro = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const normal = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const pesos = (n) => "$ " + n.toLocaleString("es-UY");
  const porId = new Map(PRODUCTOS.map((p) => [p.id, p]));

  // WhatsApp acepta wa.me/usuario y wa.me/numero
  const cuenta = TIENDA.whatsapp.trim().replace(/^@/, "");
  const esUsuario = /[a-z]/i.test(cuenta);
  const enlaceWa = "https://wa.me/" + (esUsuario ? encodeURIComponent(cuenta.toLowerCase()) : cuenta.replace(/\D/g, ""));

  // ---- Sin cuenta, la tienda queda cerrada ----
  const cerrada = () => Boolean(TIENDA.soloConCuenta && LOLU.activa && !LOLU.sesion());
  function revisarPuerta() {
    document.body.classList.toggle("cerrada", cerrada());
    if (cerrada()) for (const d of document.querySelectorAll("#pedido[open]")) d.close();
  }
  revisarPuerta();
  if (cerrada()) $(".invitado").hidden = !LOLU.invitacion();
  addEventListener("pageshow", revisarPuerta);
  addEventListener("storage", revisarPuerta);
  if (LOLU.activa && LOLU.sesion()) LOLU.token().catch(revisarPuerta);   // si la sesión venció, se borra y hay que entrar

  // ---- Pedido guardado en el navegador: { id: { cant, nota } } ----
  let pedido = {};
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE)) || {};
    for (const [id, v] of Object.entries(guardado))
      if (porId.has(id) && v.cant > 0) pedido[id] = { cant: v.cant, nota: String(v.nota || "") };
  } catch { pedido = {}; }
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(pedido)); } catch { /* sin almacenamiento */ } };

  const vista = (p) => p.foto
    ? `<img src="${seguro(p.foto)}" alt="" loading="lazy">`
    : `<svg viewBox="0 0 140 150" aria-hidden="true">${DIBUJOS[p.dibujo] || DIBUJOS.adorno}</svg>`;
  const precio = (p) => (p.precio == null ? "Consultá el precio" : pesos(p.precio));

  // ---- Estantes ----
  function dibujarEstantes(filtro = "") {
    const palabras = normal(filtro).split(/\s+/).filter(Boolean).map((w) => w.replace(/(es|s)$/, ""));
    let total = 0;
    for (const caja of document.querySelectorAll("[data-estante]")) {
      const lista = PRODUCTOS.filter((p) => p.con === caja.dataset.estante &&
        palabras.every((w) => normal(`${p.nombre} ${p.texto}`).includes(w)));
      total += lista.length;
      caja.closest(".pared").hidden = lista.length === 0;
      caja.innerHTML = lista.map((p) => `
        <article class="producto">
          <div class="producto-vista"${Escenas.tiene(p.id) ? ` data-escena="${seguro(p.id)}"` : ""}>${vista(p)}</div>
          <div class="tabla"></div>
          <div class="etiqueta">
            <h3>${seguro(p.nombre)}</h3>
            <p>${seguro(p.texto)}</p>
            <p class="precio">${precio(p)}</p>
            <button class="boton" type="button" data-agregar="${seguro(p.id)}" aria-label="Agregar ${seguro(p.nombre)}">Agregar</button>
          </div>
        </article>`).join("");
    }
    const vacio = $("#sin-resultados");
    vacio.hidden = total > 0;
    vacio.textContent = total ? "" : `No encontramos "${filtro.trim()}". Probá con otra palabra o preguntanos por WhatsApp.`;
    marcarAgregados();
    Escenas.observar();
  }

  function marcarAgregados() {
    for (const b of document.querySelectorAll("[data-agregar]")) {
      const cant = pedido[b.dataset.agregar]?.cant;
      b.textContent = cant ? `Agregar otro (${cant})` : "Agregar";
    }
    const n = Object.values(pedido).reduce((s, v) => s + v.cant, 0);
    for (const c of document.querySelectorAll("[data-cuenta]")) { c.textContent = n; c.classList.toggle("vacia", !n); }
  }

  // ---- Panel del pedido ----
  function dibujarPedido() {
    const ids = Object.keys(pedido);
    $("#pedido-vacio").hidden = ids.length > 0;
    $("#pedido-lleno").hidden = ids.length === 0;
    $("#pedido-lista").innerHTML = ids.map((id) => {
      const p = porId.get(id), nombre = seguro(p.nombre);
      return `<li data-id="${seguro(id)}">
        ${vista(p)}
        <div><b>${nombre}</b><small>${precio(p)}</small></div>
        <div class="cantidad">
          <button type="button" data-sumar="-1" aria-label="Quitar uno de ${nombre}">&minus;</button>
          <span>${pedido[id].cant}</span>
          <button type="button" data-sumar="1" aria-label="Sumar uno de ${nombre}">+</button>
        </div>
        <input type="text" maxlength="120" value="${seguro(pedido[id].nota)}" placeholder="${seguro(p.detalle || "Aclaraciones")}" aria-label="${seguro(p.detalle || "Aclaraciones")}, ${nombre}">
      </li>`;
    }).join("");

    const conPrecio = ids.filter((id) => porId.get(id).precio != null);
    const total = conPrecio.reduce((s, id) => s + porId.get(id).precio * pedido[id].cant, 0);
    $("#pedido-total").textContent =
      conPrecio.length === 0 ? "Te pasamos los precios por WhatsApp."
      : conPrecio.length === ids.length ? `Total: ${pesos(total)}`
      : `Total: ${pesos(total)}, más los productos a consultar.`;
    avisoPuntos();
    actualizarEnlace();
  }

  function actualizarEnlace() {
    const lineas = Object.entries(pedido).map(([id, v]) => {
      const p = porId.get(id), nota = v.nota.trim();
      return `• ${v.cant} x ${p.nombre}${nota ? ` (${nota})` : ""}${p.precio != null ? `: ${pesos(p.precio * v.cant)}` : ""}`;
    });
    const conCuenta = LOLU.activa && LOLU.sesion();
    const texto = [`¡Hola LOLU! Quiero hacer este pedido${conCuenta ? ` (${codigoPedido()})` : ""}:`, ...lineas,
      ...($("#es-regalo").checked ? ["", "Es para regalar."] : [])].join("\n");
    $("#enviar").href = `${enlaceWa}?text=${encodeURIComponent(texto)}`;
  }

  // ---- Pedido registrado en la cuenta, para sumar puntos cuando se confirma el pago ----
  const CODIGO = "lolu-codigo", BANDEJA = "lolu-por-enviar";
  const leerDato = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const ponerDato = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch { /* sin almacenamiento */ } };
  function codigoPedido() {
    const c = leerDato(CODIGO), yo = LOLU.sesion().id;
    if (c && c.de === yo && Date.now() - c.desde < 12 * 3600e3) return c.codigo;
    const letras = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    const codigo = "L-" + [...crypto.getRandomValues(new Uint8Array(6))].map((n) => letras[n % letras.length]).join("");
    ponerDato(CODIGO, { codigo, de: yo, desde: Date.now() });
    return codigo;
  }
  // Queda en la bandeja hasta que la base lo recibe: si se corta internet, se reintenta al volver
  async function mandarBandeja() {
    const b = leerDato(BANDEJA);
    if (!b || !LOLU.activa || LOLU.sesion()?.id !== b.de) return;
    try {
      await LOLU.hacer("crear_pedido", b.datos, { keepalive: true });
      if (leerDato(BANDEJA)?.sello === b.sello) ponerDato(BANDEJA, null);
    } catch (e) { if (e.estado >= 400 && e.estado < 500 && ![401, 429].includes(e.estado)) ponerDato(BANDEJA, null); }
  }
  function registrarPedido() {
    if (!LOLU.activa || !LOLU.sesion()) return;
    ponerDato(BANDEJA, { de: LOLU.sesion().id, sello: Date.now(), datos: {
      p_codigo: codigoPedido(), p_regalo: $("#es-regalo").checked,
      p_items: Object.entries(pedido).map(([id, v]) => ({ nombre: porId.get(id).nombre, cant: v.cant, nota: v.nota.trim() })) } });
    mandarBandeja();
  }
  function avisoPuntos() {
    const p = $("#pedido-puntos");
    p.hidden = !LOLU.activa;
    p.innerHTML = LOLU.activa && LOLU.sesion()
      ? "Este pedido queda en tu cuenta. Sumás los puntos cuando confirmamos el pago."
      : `<a href="cuenta.html">Entrá o creá tu cuenta</a> antes de enviar, así esta compra te suma puntos.`;
  }

  function cambiar(id, delta) {
    const cant = (pedido[id]?.cant || 0) + delta;
    if (cant > 0) pedido[id] = { cant, nota: pedido[id]?.nota || "" };
    else delete pedido[id];
    guardar();
    marcarAgregados();
  }

  let reloj;
  function avisar(texto) {
    const a = $("#aviso");
    a.textContent = texto;
    a.classList.add("visible");
    clearTimeout(reloj);
    reloj = setTimeout(() => a.classList.remove("visible"), 2200);
  }

  // ---- Eventos ----
  const panel = $("#pedido");
  const mascotas = (gesto) => Escenas.carrito(Object.keys(pedido).length ? "lleno" : "vacio", gesto);
  function abrirPedido() { if (cerrada()) { location.href = "cuenta.html?para=entrar"; return; } dibujarPedido(); panel.showModal(); mascotas(); }
  panel.addEventListener("close", () => { if (!panel.open) Escenas.carrito(null); });   // el aviso llega tarde: puede estar abierto de nuevo
  document.addEventListener("click", (e) => {
    const agregar = e.target.closest("[data-agregar]");
    if (agregar) {
      cambiar(agregar.dataset.agregar, 1);
      avisar(`Agregado a tu pedido: ${porId.get(agregar.dataset.agregar).nombre}`);
    } else if (e.target.closest(".abrir-pedido")) {
      abrirPedido();
    } else if (e.target.closest(".ir-buscar")) {
      $(".buscador").scrollIntoView();
      $("#buscar").focus({ preventScroll: true });
    } else if (e.target.closest(".instalar")) {
      instalar();
    } else if (e.target.closest("#como-instalar .cerrar")) {
      $("#como-instalar").close();
    } else if (e.target.closest(".cerrar") || e.target === panel && e.clientX < panel.getBoundingClientRect().left) {
      panel.close();
    } else if (e.target.closest(".cerrar-y-ver")) {
      panel.close();
      $("#buscar").value = "";
      dibujarEstantes();
      $("#lola").scrollIntoView();
    }
  });
  $("#pedido-lista").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sumar]");
    if (!b) return;
    const id = b.closest("li").dataset.id, delta = b.dataset.sumar;
    cambiar(id, Number(delta));
    dibujarPedido();
    mascotas(delta > 0 ? "suma" : "resta");
    // El panel se redibuja: devolver el foco a quien usa teclado
    const mismo = [...document.querySelectorAll("#pedido-lista li")].find((li) => li.dataset.id === id);
    (mismo?.querySelector(`[data-sumar="${delta}"]`) || $("#pedido .cerrar")).focus();
  });
  $("#pedido-lista").addEventListener("input", (e) => {
    pedido[e.target.closest("li").dataset.id].nota = e.target.value;
    guardar();
    actualizarEnlace();
  });
  $("#es-regalo").addEventListener("change", actualizarEnlace);
  $("#enviar").addEventListener("click", registrarPedido);
  $("#vaciar").addEventListener("click", () => {
    pedido = {};
    guardar();
    ponerDato(CODIGO, null);
    $("#es-regalo").checked = false;
    marcarAgregados();
    dibujarPedido();
    Escenas.carrito("vaciado");
    $("#pedido .cerrar").focus();
  });
  addEventListener("online", mandarBandeja);
  if (LOLU.activa) {
    for (const e of document.querySelectorAll(".con-cuenta")) e.hidden = false;
    $(".fichas").classList.add("cinco");
    mandarBandeja();
  }
  $("#buscar").addEventListener("input", (e) => dibujarEstantes(e.target.value));
  // Los enlaces a un estante escondido por la búsqueda lo vuelven a mostrar
  for (const a of document.querySelectorAll('a[href="#lola"], a[href="#luna"], a[href="#limpieza"]'))
    a.addEventListener("click", () => { if ($("#buscar").value) { $("#buscar").value = ""; dibujarEstantes(); } });

  // ---- Pie ----
  const datos = [];
  for (const e of document.querySelectorAll(".con-tarjeta")) e.hidden = !TIENDA.tarjeta;
  if (cuenta) datos.push(`<a href="${enlaceWa}">WhatsApp${esUsuario ? " @" + seguro(cuenta) : " " + cuenta.replace(/\D/g, "").replace(/^598(\d\d)(\d{3})(\d{3})$/, "0$1 $2 $3")}</a>`);
  if (TIENDA.instagram) datos.push(`<a href="https://instagram.com/${encodeURIComponent(TIENDA.instagram.replace("@", ""))}">Instagram</a>`);
  if (TIENDA.zona) datos.push(seguro(TIENDA.zona));
  if (TIENDA.horario) datos.push(seguro(TIENDA.horario));
  $("#datos-contacto").innerHTML = (datos.length ? datos : ["La regalería de Lola y Luna"]).map((d) => `<li>${d}</li>`).join("");

  // ---- Instalar como app ----
  const esIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const yaInstalada = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const botonInstalar = $(".instalar");
  let permiso = null;
  botonInstalar.hidden = yaInstalada || !(esIOS || /Android/i.test(navigator.userAgent));
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); permiso = e; botonInstalar.hidden = false; });
  addEventListener("appinstalled", () => { permiso = null; botonInstalar.hidden = true; avisar("LOLU quedó instalada en tu celular"); });
  async function instalar() {
    if (permiso) { const p = permiso; permiso = null; await p.prompt(); return; }
    $(".pasos-ios").hidden = !esIOS;
    $(".pasos-android").hidden = esIOS;
    $("#como-instalar").showModal();
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { /* la tienda funciona igual */ });

  dibujarEstantes();
  if (new URLSearchParams(location.search).get("ver") === "pedido") abrirPedido();
})();
