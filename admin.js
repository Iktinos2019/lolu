/* Panel de administración. Esconder o mostrar cosas acá no protege nada:
   quién puede ver y hacer cada cosa lo decide la base de datos. */
(() => {
  const { seguro, pesos, fecha } = LOLU;
  const num = (n) => Number(n).toLocaleString("es-UY");
  const lista = (id, html, vacio) => { $(id).innerHTML = html.join("") || `<li class="caja">${vacio}</li>`; };
  let vista = "resumen", clientes = [];

  // 099 123 456 -> 59899123456, para abrir el chat
  const wa = (tel) => {
    const d = tel.replace(/\D/g, "");
    return d ? `https://wa.me/${/^0?9\d{7}$/.test(d) ? "598" + d.replace(/^0/, "") : d}` : "";
  };
  const envio = (p) => p?.direccion ? `<p><b>Envío:</b> ${seguro([p.direccion, p.localidad, p.departamento].filter(Boolean).join(", "))}</p>` : `<p class="dato">Sin dirección cargada</p>`;
  const contacto = (tel) => tel ? `<a href="${wa(tel)}" target="_blank" rel="noopener">${seguro(tel)}</a>` : "";

  async function pantalla() {
    const s = LOLU.sesion();
    $("#entrada").hidden = Boolean(s);
    $("#adentro").hidden = true;
    $("#salir").hidden = !s;
    if (!s) return;
    try {
      if (!await LOLU.hacer("es_admin")) { mostrarError("Esta cuenta no es de administración. Cerrá sesión y entrá con la cuenta correcta."); return; }
      $("#adentro").hidden = false;
      await cargarClientes();
      await ver(vista);
    } catch (e) { fallo(e); }
  }
  function fallo(e) {
    if (e.estado === 401) { $("#entrada").hidden = false; $("#adentro").hidden = true; $("#salir").hidden = true; }
    mostrarError(e.message);
  }

  async function ver(cual) {
    vista = cual;
    for (const b of document.querySelectorAll("[data-ver]")) b.dataset.ver === cual ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
    for (const v of ["resumen", "pedidos", "clientes", "sorteos"]) $(`#v-${v}`).hidden = v !== cual;
    try { await { resumen: verResumen, pedidos: verPedidos, clientes: verClientes, sorteos: verSorteos }[cual](); } catch (e) { fallo(e); }
  }

  // ---------- Resumen ----------
  async function verResumen() {
    const dias = Number($("#periodo").value);
    const e = await LOLU.hacer("estadisticas", { p_dias: dias });
    const cambio = (a, b) => !Number(b) ? "Sin ventas en el período anterior" : (() => {
      const p = Math.round((a - b) / b * 100);
      return p === 0 ? "Igual que el período anterior" : `${Math.abs(p)}% ${p > 0 ? "más" : "menos"} que el período anterior`;
    })();
    const cifra = (t, v, d) => `<div class="caja"><dt>${t}</dt><dd>${v}</dd><dd class="dato">${d}</dd></div>`;
    $("#cifras").innerHTML =
      cifra("Vendido", pesos(e.vendido), cambio(e.vendido, e.vendido_antes)) +
      cifra("Ventas", num(e.ventas), e.ventas ? `Promedio de ${pesos(Math.round(e.vendido / e.ventas))}` : "Todavía ninguna") +
      cifra("Pedidos pendientes", num(e.pendientes), e.pendientes ? "Esperan tu confirmación" : "Estás al día") +
      cifra("Clientes", num(e.clientes), `${num(e.clientes_nuevos)} nuevos en el período. ${num(e.clientes_repiten)} compraron más de una vez`) +
      cifra("Puntos sin usar", num(e.puntos_vigentes), "Entre todos los clientes");
    graficoVentas(agrupar(e.por_dia, dias), dias);
    const barras = (id, filas, valor, texto, vacio) => {
      const tope = Math.max(...filas.map(valor), 1);
      $(id).innerHTML = filas.map((f) => `<li><span>${seguro(f.nombre)}</span><b>${texto(f)}</b><i style="width:${valor(f) / tope * 100}%"></i></li>`).join("") || `<li>${vacio}</li>`;
    };
    barras("#productos", e.productos, (f) => f.cant, (f) => num(f.cant), "Todavía no hay pedidos en este período.");
    barras("#mejores", e.mejores, (f) => Number(f.monto), (f) => `${pesos(f.monto)}, ${f.compras} ${f.compras === 1 ? "compra" : "compras"}`, "Todavía no hay compras confirmadas con cuenta.");
  }

  // 90 días se ven por semana y un año por mes, para que las barras se puedan leer
  function agrupar(dias, total) {
    const dia = (d) => new Date(d + "T12:00:00");
    if (total <= 30) return dias.map((d) => ({ ...d, monto: Number(d.monto), nombre: dia(d.dia).toLocaleDateString("es-UY", { day: "numeric", month: "short" }) }));
    const grupos = new Map();
    dias.forEach((d, i) => {
      const clave = total === 90 ? Math.floor((i + (7 - dias.length % 7) % 7) / 7) : d.dia.slice(0, 7);
      if (!grupos.has(clave)) grupos.set(clave, { monto: 0, ventas: 0, nombre: total === 90
        ? "Semana del " + dia(d.dia).toLocaleDateString("es-UY", { day: "numeric", month: "short" })
        : dia(d.dia).toLocaleDateString("es-UY", { month: "short", year: "2-digit" }) });
      const g = grupos.get(clave);
      g.monto += Number(d.monto);
      g.ventas += d.ventas;
    });
    return [...grupos.values()];
  }

  function graficoVentas(datos, dias) {
    $("#g-titulo").textContent = `Ventas por ${dias <= 30 ? "día" : dias === 90 ? "semana" : "mes"}`;
    $("#g-tabla").innerHTML = `<table><thead><tr><th>Período</th><th>Ventas</th><th>Monto</th></tr></thead><tbody>${datos.map((d) =>
      `<tr><td>${d.nombre}</td><td>${num(d.ventas)}</td><td>${pesos(d.monto)}</td></tr>`).join("")}</tbody></table>`;
    const caja = $("#g-ventas"), maximo = Math.max(...datos.map((d) => d.monto));
    if (!maximo) { caja.innerHTML = `<p class="vacio">Cuando confirmes ventas, las vas a ver acá.</p>`; return; }
    // Tope redondo para el eje
    const base = 10 ** Math.floor(Math.log10(maximo)), tope = [1, 2, 2.5, 5, 10].map((k) => k * base).find((k) => k >= maximo);
    const W = Math.max(300, caja.clientWidth), H = 220, izq = 58, abajo = 26, arriba = 8, alto = H - abajo - arriba;
    const paso = (W - izq) / datos.length, ancho = Math.min(24, Math.max(2, paso - 2));
    const cada = Math.ceil(datos.length / Math.max(2, Math.floor((W - izq) / 74)));
    const guias = [0, tope / 2, tope].map((v) => { const y = arriba + alto * (1 - v / tope);
      return `<line x1="${izq}" x2="${W}" y1="${y}" y2="${y}"/><text x="${izq - 8}" y="${y + 4}" text-anchor="end">${num(v)}</text>`; }).join("");
    const marcas = datos.map((d, i) => {
      const x = izq + paso * i + (paso - ancho) / 2, h = d.monto / tope * alto, y = arriba + alto - h, r = Math.min(4, ancho / 2, h);
      const barra = h ? `<path d="M${x} ${y + h}V${y + r}q0-${r} ${r}-${r}h${ancho - 2 * r}q${r} 0 ${r} ${r}V${y + h}z"/>` : "";
      const rotulo = i % cada === 0 ? `<text x="${izq + paso * (i + .5)}" y="${H - 8}" text-anchor="middle">${d.nombre.replace("Semana del ", "")}</text>` : "";
      return `<g data-i="${i}"><rect x="${izq + paso * i}" y="0" width="${paso}" height="${H - abajo}"/>${barra}${rotulo}</g>`;
    }).join("");
    caja.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Monto vendido en el período. Los valores están en la tabla.">${guias}${marcas}</svg><div class="globo" hidden></div>`;
    const globo = $(".globo", caja);
    caja.onpointermove = caja.onpointerdown = (ev) => {
      const g = ev.target.closest("[data-i]");
      globo.hidden = !g;
      if (!g) return;
      const i = Number(g.dataset.i), d = datos[i];
      globo.innerHTML = `<b>${pesos(d.monto)}</b>${d.nombre}, ${d.ventas} ${d.ventas === 1 ? "venta" : "ventas"}`;
      const x = izq + paso * (i + .5);
      globo.style.left = `${Math.min(W - globo.offsetWidth / 2, Math.max(globo.offsetWidth / 2, x))}px`;
    };
    caja.onpointerleave = () => { globo.hidden = true; };
  }

  // ---------- Pedidos ----------
  // Links de Handy ya mandados: quedan en este aparato hasta confirmar o anular el pedido
  const LINKS = "lolu-links-handy";
  const links = () => { try { return JSON.parse(localStorage.getItem(LINKS)) || {}; } catch { return {}; } };
  const guardarLink = (id, dato) => {
    const todos = links();
    if (dato) todos[id] = dato; else delete todos[id];
    try { localStorage.setItem(LINKS, JSON.stringify(todos)); } catch { /* sin almacenamiento */ }
  };
  let pedidos = [];
  const formHandy = (l) => `<details class="handy"><summary>${l ? "Link de Handy enviado" : "Cobrar con link de Handy"}</summary>
      <form class="f-handy">
        <p><a href="https://usuario.handy.uy/handy-link" target="_blank" rel="noopener">Creá el link en Handy</a> con el monto del pedido, copialo y pegalo acá.</p>
        <label>Monto <input name="monto" type="number" inputmode="decimal" min="1" step="0.01" value="${l ? seguro(l.monto) : ""}" required></label>
        <label>Link de Handy <input name="link" type="url" inputmode="url" autocomplete="off" placeholder="https://" value="${l ? seguro(l.link) : ""}" required></label>
        <button class="boton">${l ? "Mandar de nuevo" : "Mandar por WhatsApp"}</button>
        <p class="dato">Confirmá el pago recién cuando lo veas cobrado en Handy.</p>
      </form></details>`;
  async function verPedidos() {
    const estado = $("#filtro").value;
    const filas = await LOLU.leerTabla(`pedidos?estado=eq.${estado}&select=id,codigo,items,regalo,estado,monto,puntos,creado,perfiles(nombre,telefono,direccion,localidad,departamento)&order=creado.desc&limit=100`);
    pedidos = filas;
    const mandados = links();
    lista("#pedidos", filas.map((p) => `<li class="caja" data-id="${p.id}" data-codigo="${seguro(p.codigo)}">
      <div class="fila"><b>${seguro(p.perfiles?.nombre || "Sin cuenta")}</b><span class="dato">${seguro(p.codigo)}</span></div>
      <p>${seguro(detallePedido(p))}</p>
      ${p.perfiles ? envio(p.perfiles) : ""}
      <p class="dato">${fecha(p.creado, true)} ${contacto(p.perfiles?.telefono || "")}</p>
      ${p.estado === "pendiente" ? `${formHandy(mandados[p.id])}<form class="cobro"><label>Monto cobrado <input name="monto" type="number" inputmode="decimal" min="1" step="0.01" value="${seguro(mandados[p.id]?.monto)}" required></label><button class="boton">Confirmar pago</button></form>` : ""}
      ${p.estado === "confirmado" ? `<p><b>${pesos(p.monto)}</b>, sumó ${num(p.puntos)} puntos</p>` : ""}
      ${p.estado !== "anulado" ? `<button type="button" class="suave anular">Anular</button>` : ""}</li>`),
      { pendiente: "No hay pedidos pendientes.", confirmado: "Todavía no confirmaste ventas.", anulado: "No hay pedidos anulados." }[estado]);
  }
  function mandarLink(li, f, monto) {
    const p = pedidos.find((x) => x.id === Number(li.dataset.id)), link = f.link.value.trim();
    mostrarError("");
    if (!/^https:\/\//i.test(link)) { mostrarError("El link tiene que empezar con https://. Copialo entero desde Handy."); return; }
    if (/^https:\/\/usuario\.handy\.uy\/handy-link\/?$/i.test(link)) { mostrarError("Esa es la dirección de tu portal. Copiá el link del cobro que creaste."); return; }
    const texto = [`¡Hola${p.perfiles?.nombre ? " " + p.perfiles.nombre.split(" ")[0] : ""}! Este es tu pedido de LOLU (${p.codigo}):`, detallePedido(p),
      `Total: ${pesos(monto)}`, "", "Podés pagarlo con tarjeta en este link de Handy:", link].join("\n");
    // Sin teléfono, WhatsApp deja elegir el chat
    window.open(`${wa(p.perfiles?.telefono || "") || "https://wa.me/"}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
    guardarLink(p.id, { link, monto });
    $(".cobro", li).monto.value = monto;
    $(".handy summary", li).textContent = "Link de Handy enviado";
    $("button", f).textContent = "Mandar de nuevo";
  }
  $("#pedidos").addEventListener("submit", (e) => {
    e.preventDefault();
    const li = e.target.closest("li"), monto = Number(e.target.monto.value);
    if (e.target.matches(".f-handy")) { mandarLink(li, e.target, monto); return; }
    ocupado($("button", e.target), async () => {
      const ganados = await LOLU.hacer("confirmar_pedido", { p_id: Number(li.dataset.id), p_monto: monto });
      guardarLink(li.dataset.id, null);
      avisar(`Pago confirmado: sumó ${num(ganados)} puntos`);
      await verPedidos();
    });
  });
  $("#pedidos").addEventListener("click", (e) => {
    const b = e.target.closest(".anular");
    if (!b) return;
    const li = b.closest("li");
    ocupado(b, async () => {
      if (!await preguntar(`Anular ${li.dataset.codigo}`, "El pedido queda anulado. Si había sumado puntos, se descuentan.", "Anular pedido")) return;
      await LOLU.hacer("anular_pedido", { p_id: Number(li.dataset.id) });
      guardarLink(li.dataset.id, null);
      avisar("Pedido anulado");
      await verPedidos();
    });
  });
  alEnviar("#f-venta", async (d, f) => {
    const ganados = await LOLU.hacer("registrar_venta", { p_cliente: d.cliente || null, p_monto: Number(d.monto), p_detalle: d.detalle });
    f.reset();
    avisar(`Venta registrada: sumó ${num(ganados)} puntos`);
    await verPedidos();
  });

  // ---------- Clientes ----------
  async function cargarClientes() {
    const [filas, direcciones] = await Promise.all([LOLU.hacer("lista_clientes"), LOLU.leerTabla("perfiles?select=id,direccion,localidad,departamento,codigo,invitado_por")]);
    const porId = new Map(direcciones.map((d) => [d.id, d]));
    const nombres = new Map(filas.map((c) => [c.id, c.nombre]));
    clientes = filas.map((c) => ({ ...c, ...porId.get(c.id) })).map((c) => ({ ...c, invito: nombres.get(c.invitado_por) }));
    $("#f-venta").cliente.innerHTML = `<option value="">Sin cuenta (no suma puntos)</option>` +
      [...clientes].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((c) => `<option value="${c.id}">${seguro(c.nombre)}, ${seguro(c.telefono || c.correo)}</option>`).join("");
  }
  function listarClientes() {
    const q = $("#buscar-cliente").value.trim().toLowerCase();
    lista("#clientes", clientes.filter((c) => `${c.nombre} ${c.telefono} ${c.correo}`.toLowerCase().includes(q)).map((c) => `<li class="caja">
      <div class="fila"><b>${seguro(c.nombre)}</b><b>${num(c.saldo)} puntos</b></div>
      <p class="dato">${contacto(c.telefono)} ${seguro(c.correo)}</p>
      ${envio(c)}
      <p>${c.compras ? `${num(c.compras)} ${c.compras === 1 ? "compra" : "compras"} por ${pesos(c.gastado)}. La última, el ${fecha(c.ultima)}` : "Todavía no compró"}. Cliente desde el ${fecha(c.creado)}.${c.invito ? ` Vino invitado por ${seguro(c.invito)}.` : ""}</p>
      <button type="button" class="suave" data-puntos="${c.id}">Ajustar puntos</button></li>`),
      clientes.length ? "Nadie coincide con esa búsqueda." : "Todavía no se registró nadie.");
  }
  async function verClientes() { await cargarClientes(); listarClientes(); }
  $("#buscar-cliente").addEventListener("input", listarClientes);
  let elegido = null;
  $("#clientes").addEventListener("click", (e) => {
    const b = e.target.closest("[data-puntos]");
    if (!b) return;
    elegido = clientes.find((c) => c.id === b.dataset.puntos);
    $("#f-puntos").reset();
    $("#p-quien").textContent = `${elegido.nombre} tiene ${num(elegido.saldo)} puntos.`;
    $("#puntos").showModal();
  });
  $("#p-volver").addEventListener("click", () => $("#puntos").close());
  alEnviar("#f-puntos", async (d) => {
    await LOLU.hacer("ajustar_puntos", { p_cliente: elegido.id, p_puntos: Number(d.puntos), p_motivo: d.motivo.trim() });
    $("#puntos").close();
    avisar("Puntos ajustados");
    await verClientes();
  });

  // ---------- Sorteos ----------
  async function verSorteos() {
    const [filas, ajustes] = await Promise.all([LOLU.hacer("sorteos_publicos"), LOLU.leerTabla("ajustes?select=pesos_por_punto,puntos_por_invitar")]);
    $("#f-valor").pesos.value = ajustes[0].pesos_por_punto;
    $("#f-invitar").puntos.value = ajustes[0].puntos_por_invitar;
    $("#sorteos").innerHTML = filas.map((s) => {
      const cerro = new Date(s.termina) <= new Date();
      return `<article class="caja" data-id="${s.id}" data-titulo="${seguro(s.titulo)}"><h3>${seguro(s.titulo)}</h3><p>${seguro(s.premio)}</p>
        <p class="dato">${num(s.costo)} puntos por número. ${num(s.vendidos)} entregados. ${cerro ? "Cerró" : "Cierra"} el ${fecha(s.termina, true)}.</p>
        ${s.estado === "sorteado" ? `<p class="ganador">Ganó el número ${s.numero_ganador}${s.ganador ? `, de ${seguro(s.ganador)}` : ""}</p>` : `<div class="final">
          <button type="button" class="suave cancelar">Cancelar y devolver puntos</button>
          ${cerro ? `<button type="button" class="boton sortear" ${s.vendidos ? "" : "disabled"}>Sortear ahora</button>` : ""}</div>`}</article>`;
    }).join("") || `<p class="caja">Todavía no creaste sorteos.</p>`;
  }
  $("#sorteos").addEventListener("click", (e) => {
    const b = e.target.closest(".sortear, .cancelar");
    if (!b) return;
    const { id, titulo } = b.closest("[data-id]").dataset;
    ocupado(b, async () => {
      if (b.matches(".sortear")) {
        if (!await preguntar(`Sortear "${titulo}"`, "Se elige un número al azar y queda guardado. No se puede repetir.", "Sortear ahora")) return;
        const g = await LOLU.hacer("sortear", { p_id: Number(id) });
        await verSorteos();
        if (await preguntar(`Ganó el número ${g.numero}`, `Es de ${g.nombre}${g.telefono ? `, ${g.telefono}` : ""}.`, g.telefono ? "Avisarle por WhatsApp" : "Listo") && g.telefono)
          location.href = `${wa(g.telefono)}?text=${encodeURIComponent(`¡Hola ${g.nombre.split(" ")[0]}! Ganaste "${titulo}" de LOLU con el número ${g.numero}.`)}`;
      } else {
        if (!await preguntar(`Cancelar "${titulo}"`, "Se devuelven los puntos a todos los que participaban.", "Cancelar sorteo")) return;
        await LOLU.hacer("cancelar_sorteo", { p_id: Number(id) });
        avisar("Sorteo cancelado y puntos devueltos");
        await verSorteos();
      }
    });
  });
  alEnviar("#f-sorteo", async (d, f) => {
    await LOLU.hacer("crear_sorteo", { p_titulo: d.titulo, p_premio: d.premio, p_costo: Number(d.costo), p_termina: new Date(d.termina).toISOString() });
    f.reset();
    avisar("Sorteo creado: tus clientes ya lo ven");
    await verSorteos();
  });
  alEnviar("#f-valor", async (d) => { await LOLU.hacer("cambiar_valor_punto", { p_pesos: Number(d.pesos) }); avisar("Valor guardado"); });

  alEnviar("#f-invitar", async (d) => { await LOLU.hacer("cambiar_puntos_invitar", { p_puntos: Number(d.puntos) }); avisar("Premio guardado"); });

  // ---------- General ----------
  $(".solapas").addEventListener("click", (e) => { const b = e.target.closest("[data-ver]"); if (b) { mostrarError(""); ver(b.dataset.ver); } });
  $("#periodo").addEventListener("change", () => ver("resumen"));
  $("#filtro").addEventListener("change", () => ver("pedidos"));
  alEnviar("#f-entrar", async (d, f) => { await LOLU.entrar(d.correo.trim(), d.contra); f.reset(); await pantalla(); });
  $("#salir").addEventListener("click", async () => { await LOLU.salir(); mostrarError(""); pantalla(); });

  if (LOLU.activa) pantalla();
  else mostrarError("Falta conectar la base de datos.");
})();
