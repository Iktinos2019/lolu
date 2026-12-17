(() => {
  const { seguro, pesos, fecha } = LOLU;
  const puntos = (n) => `${n.toLocaleString("es-UY")} ${Math.abs(n) === 1 ? "punto" : "puntos"}`;
  let saldo = 0, nombre = "", girando = false;
  const DATOS = ["nombre", "telefono", "direccion", "localidad", "departamento"];
  const datosDe = (d) => Object.fromEntries(DATOS.map((k) => [k, d[k].trim()]));

  const cuentaWa = TIENDA.whatsapp.replace(/^@/, "");
  $("#olvide").href = `https://wa.me/${cuentaWa}?text=${encodeURIComponent("¡Hola LOLU! Olvidé la contraseña de mi cuenta.")}`;

  // Quien viene de la tienda cerrada (?para=crear o ?para=entrar) vuelve a ella al terminar
  const para = new URLSearchParams(location.search).get("para");
  if (para) {
    $("#entrada h1").textContent = para === "crear" ? "Creá tu cuenta" : "Entrá a tu cuenta";
    $("#entrada .centro").textContent = "Con tu cuenta ves la tienda, hacés pedidos y sumás puntos para girar la ruleta.";
    $(".cajas").classList.toggle("crear-primero", para === "crear");
  }

  function pantalla() {
    const hay = Boolean(LOLU.sesion());
    if (hay && para) { location.replace("./"); return; }
    $("#entrada").hidden = hay;
    $("#adentro").hidden = !hay;
    if (hay) cargar();
  }

  async function cargar() {
    if (girando) return;
    const yo = LOLU.sesion().id;
    try {
      const [perfil, total, ajustes, ruleta, tiradas, pedidos, movimientos, admin, invitaciones] = await Promise.all([
        LOLU.leerTabla(`perfiles?id=eq.${yo}&select=codigo,${DATOS}`),
        LOLU.hacer("mi_saldo"),
        LOLU.leerTabla("ajustes?select=pesos_por_punto,puntos_por_invitar,puntos_por_tirada"),
        LOLU.leerTabla("ruleta_premios?select=nombre&order=posicion"),
        LOLU.leerTabla(`tiradas?cliente=eq.${yo}&select=codigo,premio,estado,creado&order=creado.desc&limit=50`),
        LOLU.leerTabla(`pedidos?cliente=eq.${yo}&select=codigo,items,regalo,estado,monto,puntos,creado&order=creado.desc&limit=30`),
        LOLU.leerTabla(`movimientos?cliente=eq.${yo}&select=puntos,motivo,creado&order=creado.desc&limit=50`),
        LOLU.hacer("es_admin"),
        LOLU.hacer("mis_invitaciones"),
      ]);
      if (!perfil.length) { LOLU.olvidar(); pantalla(); return; }
      saldo = total;
      $("#hola").textContent = `Hola, ${perfil[0].nombre.split(" ")[0]}`;
      $("#puntos").textContent = total.toLocaleString("es-UY");
      $("#puntos-texto").textContent = total === 1 ? "punto" : "puntos";
      $("#regla").textContent = `Sumás 1 punto cada ${pesos(ajustes[0].pesos_por_punto)} de compra.`;
      $("#ir-panel").hidden = !admin;
      const f = $("#f-datos");
      for (const k of DATOS) f[k].value = perfil[0][k];
      verInvitar(perfil[0].codigo, ajustes[0].puntos_por_invitar, invitaciones);
      nombre = perfil[0].nombre;
      verRuleta(ruleta.map((r) => r.nombre), ajustes[0].puntos_por_tirada);
      verPremios(tiradas);
      verPedidos(pedidos);
      $("#movimientos").innerHTML = movimientos.map((m) =>
        `<li><span>${seguro(m.motivo)}<small>${fecha(m.creado)}</small></span><b class="${m.puntos > 0 ? "suma" : ""}">${m.puntos > 0 ? "+" : "−"}${Math.abs(m.puntos).toLocaleString("es-UY")}</b></li>`).join("")
        || `<li>Acá vas a ver cada punto que sumes o uses.</li>`;
    } catch (e) {
      if (e.estado === 401) { $("#entrada").hidden = false; $("#adentro").hidden = true; }
      mostrarError(e.message);
    }
  }

  // ---- Invitar ----
  let codigo = "";
  const linkInvitar = () => `${new URL("./", location.href.split(/[?#]/)[0])}?invita=${codigo}`;
  const textoInvitar = () => `¡Hola! Te invito a LOLU, la regalería de Lola y Luna. Creá tu cuenta con mi código ${codigo}:`;
  function verInvitar(c, premio, i) {
    codigo = c;
    $("#i-codigo").textContent = c;
    $("#i-regla").textContent = premio
      ? `Compartí LOLU con tu código. Cuando esa persona haga su primera compra, ganás ${puntos(premio)}.`
      : "Compartí LOLU con tu código.";
    $("#i-cuenta").textContent = i.invitados
      ? `${i.invitados === 1 ? "Se registró 1 persona" : `Se registraron ${i.invitados} personas`} con tu código. ${i.compraron === 0 ? "Todavía ninguna compró" : i.compraron === 1 ? "1 ya compró" : `${i.compraron} ya compraron`}.`
      : "Todavía nadie se registró con tu código.";
  }
  $("#i-compartir").addEventListener("click", async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "LOLU", text: textoInvitar(), url: linkInvitar() }); return; }
      catch (e) { if (e.name === "AbortError") return; }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${textoInvitar()} ${linkInvitar()}`)}`, "_blank", "noopener");
  });
  $("#i-copiar").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(linkInvitar()); avisar("Link copiado"); }
    catch { avisar(`Tu código es ${codigo}`); }
  });

  // ---- Ruleta ----
  const avisoPremio = (premio, codigo) => `https://wa.me/${cuentaWa}?text=${encodeURIComponent(`¡Hola LOLU! Gané en la ruleta: ${premio}.\nCódigo del premio: ${codigo}\nSoy ${nombre}.`)}`;
  function verRuleta(premios, costo) {
    const lista = premios.length === 10;
    $("#r-espera").hidden = lista;
    $("#r-lista").hidden = !lista;
    if (!lista) return;
    Ruleta.dibujar($("#rueda"), premios);
    $("#r-premios").innerHTML = premios.map((p) => `<li>${seguro(p)}</li>`).join("");
    $("#r-regla").textContent = saldo >= costo
      ? `Tenés ${puntos(saldo)}. Cada tirada usa ${costo} y siempre te llevás un premio.`
      : `Cada tirada usa ${puntos(costo)} y siempre te llevás un premio. Te faltan ${puntos(costo - saldo)}.`;
    $("#girar").textContent = `Girar por ${puntos(costo)}`;
    $("#girar").disabled = saldo < costo;
  }
  function verPremios(lista) {
    $("#mis-premios").hidden = !lista.length;
    $("#premios").innerHTML = lista.map((t) => `<li class="caja"><div class="fila"><b>${seguro(t.premio)}</b><span class="estado ${t.estado === "entregado" ? "confirmado" : ""}">${t.estado === "entregado" ? "Entregado" : "Por entregar"}</span></div>
      <p class="dato">${seguro(t.codigo)}, ${fecha(t.creado)}</p>
      ${t.estado === "entregado" ? "" : `<p><a href="${avisoPremio(t.premio, t.codigo)}" target="_blank" rel="noopener">Avisar por WhatsApp</a></p>`}</li>`).join("");
  }
  $("#girar").addEventListener("click", (e) => ocupado(e.currentTarget, async () => {
    girando = true;
    try {
      const g = await LOLU.hacer("girar_ruleta");
      saldo = g.saldo;
      $("#puntos").textContent = saldo.toLocaleString("es-UY");
      $("#rueda").scrollIntoView({ block: "center", behavior: "smooth" });
      const nombres = $("#rueda").dataset.clave.split("|");   // por si cambiaron los premios con la página abierta
      nombres[g.posicion - 1] = g.premio;
      Ruleta.dibujar($("#rueda"), nombres);
      await Ruleta.girar($("#rueda"), g.posicion);
      const foto = Ruleta.foto(g.premio);
      $("#g-foto").innerHTML = `<img src="${seguro(foto || "img/luna.webp")}" alt="">`;
      $("#g-premio").textContent = g.premio;
      $("#g-codigo").textContent = `Código del premio: ${g.codigo}`;
      $("#g-avisar").href = avisoPremio(g.premio, g.codigo);
      $("#gano").showModal();
      Sonidos.sonar("premio");
    } finally { girando = false; }
  }).then(cargar));
  $("#g-cerrar").addEventListener("click", () => $("#gano").close());
  $("#g-avisar").addEventListener("click", () => $("#gano").close());
  function verPedidos(lista) {
    const ESTADO = { pendiente: "Pendiente de pago", confirmado: "Confirmado", anulado: "Anulado" };
    $("#pedidos").innerHTML = lista.map((p) => `<li class="caja"><div class="fila"><b>${seguro(p.codigo)}</b><span class="estado ${p.estado}">${ESTADO[p.estado]}</span></div>
      <p>${seguro(detallePedido(p))}</p>
      <p class="dato">${fecha(p.creado)}${p.estado === "confirmado" ? `. ${pesos(p.monto)}, ${puntos(p.puntos)}` : ""}</p></li>`).join("")
      || `<li class="caja">Todavía no hiciste pedidos con tu cuenta. <a href="./#lola">Elegí algo de la tienda</a>.</li>`;
  }

  alEnviar("#f-entrar", async (d, f) => { await LOLU.entrar(d.correo.trim(), d.contra); f.reset(); pantalla(); });
  if (!LOLU.sesion()) $("#f-crear").invitacion.value = LOLU.invitacion();
  alEnviar("#f-crear", async (d, f) => {
    const invitacion = d.invitacion.trim().toUpperCase();
    if (invitacion && !await LOLU.codigoValido(invitacion)) { mostrarError("Ese código de invitación no existe. Revisalo o dejalo vacío."); return; }
    const s = await LOLU.registrar(d.correo.trim(), d.contra, { ...datosDe(d), invitacion });
    LOLU.olvidarInvitacion();
    f.reset();
    if (s) { pantalla(); if (!para) { avisar("Tu cuenta está lista"); scrollTo(0, 0); } }
    else avisar("Te mandamos un correo para confirmar la cuenta");
  });
  alEnviar("#f-datos", async (d) => {
    await LOLU.cambiarTabla(`perfiles?id=eq.${LOLU.sesion().id}`, datosDe(d));
    avisar("Guardamos tus datos");
    cargar();
  });
  $("#salir").addEventListener("click", async () => { await LOLU.salir(); pantalla(); scrollTo(0, 0); });
  $("#borrar").addEventListener("click", (e) => ocupado(e.currentTarget, async () => {
    if (!await preguntar("Borrar mi cuenta", "Se borran tus datos, tus puntos y la lista de tus premios. No se puede deshacer.", "Borrar mi cuenta")) return;
    await LOLU.hacer("eliminar_mi_cuenta");
    LOLU.olvidar();
    pantalla();
    avisar("Borramos tu cuenta");
  }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden && LOLU.sesion() && !$("dialog[open]") && !document.activeElement?.matches("input")) cargar(); });

  if (LOLU.activa) pantalla();
  else mostrarError("Las cuentas todavía no están habilitadas. Mientras tanto, podés pedir por WhatsApp desde la tienda.");
})();
