(() => {
  const { seguro, pesos, fecha } = LOLU;
  const puntos = (n) => `${n.toLocaleString("es-UY")} ${Math.abs(n) === 1 ? "punto" : "puntos"}`;
  let saldo = 0;
  const DATOS = ["nombre", "telefono", "direccion", "localidad", "departamento"];
  const datosDe = (d) => Object.fromEntries(DATOS.map((k) => [k, d[k].trim()]));

  const cuentaWa = TIENDA.whatsapp.replace(/^@/, "");
  $("#olvide").href = `https://wa.me/${cuentaWa}?text=${encodeURIComponent("¡Hola LOLU! Olvidé la contraseña de mi cuenta.")}`;

  // Quien viene de la tienda cerrada (?para=crear o ?para=entrar) vuelve a ella al terminar
  const para = new URLSearchParams(location.search).get("para");
  if (para) {
    $("#entrada h1").textContent = para === "crear" ? "Creá tu cuenta" : "Entrá a tu cuenta";
    $("#entrada .centro").textContent = "Con tu cuenta ves la tienda, hacés pedidos y sumás puntos para los sorteos.";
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
    const yo = LOLU.sesion().id;
    try {
      const [perfil, total, ajustes, sorteos, pedidos, movimientos, admin] = await Promise.all([
        LOLU.leerTabla(`perfiles?id=eq.${yo}&select=${DATOS}`),
        LOLU.hacer("mi_saldo"),
        LOLU.leerTabla("ajustes?select=pesos_por_punto"),
        LOLU.hacer("sorteos_publicos"),
        LOLU.leerTabla(`pedidos?cliente=eq.${yo}&select=codigo,items,regalo,estado,monto,puntos,creado&order=creado.desc&limit=30`),
        LOLU.leerTabla(`movimientos?cliente=eq.${yo}&select=puntos,motivo,creado&order=creado.desc&limit=50`),
        LOLU.hacer("es_admin"),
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
      verSorteos(sorteos);
      verPedidos(pedidos);
      $("#movimientos").innerHTML = movimientos.map((m) =>
        `<li><span>${seguro(m.motivo)}<small>${fecha(m.creado)}</small></span><b class="${m.puntos > 0 ? "suma" : ""}">${m.puntos > 0 ? "+" : "−"}${Math.abs(m.puntos).toLocaleString("es-UY")}</b></li>`).join("")
        || `<li>Acá vas a ver cada punto que sumes o uses.</li>`;
    } catch (e) {
      if (e.estado === 401) { $("#entrada").hidden = false; $("#adentro").hidden = true; }
      mostrarError(e.message);
    }
  }

  function verSorteos(lista) {
    $("#sorteos").innerHTML = lista.map((s) => {
      const abierto = s.estado === "abierto" && new Date(s.termina) > new Date();
      const maximo = Math.min(100, Math.floor(saldo / s.costo));
      const mios = s.mios.length ? `<p><b>Tus números:</b> ${s.mios.join(", ")}</p>` : "";
      let pie = "";
      if (s.estado === "sorteado") {
        pie = `<p class="ganador">Ganó el número ${s.numero_ganador}${s.ganador ? `, de ${seguro(s.ganador)}` : ""}${s.mios.includes(s.numero_ganador) ? ". ¡Sos vos!" : ""}</p>`;
      } else if (!abierto) pie = "<p>Cerrado. Falta sortear.</p>";
      else if (maximo < 1) pie = `<p>Te faltan ${puntos(s.costo - saldo)} para un número.</p>`;
      else pie = `<form data-sorteo="${s.id}" data-costo="${s.costo}" data-titulo="${seguro(s.titulo)}">
          <label>Números <input name="cantidad" type="number" inputmode="numeric" min="1" max="${maximo}" value="1" required></label>
          <button class="boton">Cambiar puntos</button></form>`;
      return `<article class="caja sorteo"><h3>${seguro(s.titulo)}</h3><p>${seguro(s.premio)}</p>
        <p class="dato">${puntos(s.costo)} por número. ${abierto ? "Cierra" : "Cerró"} el ${fecha(s.termina, true)}. ${s.vendidos} ${s.vendidos === 1 ? "número entregado" : "números entregados"}.</p>${mios}${pie}</article>`;
    }).join("") || `<p class="caja">Todavía no hay sorteos. Mientras tanto, tus puntos se guardan.</p>`;
  }

  function verPedidos(lista) {
    const ESTADO = { pendiente: "Pendiente de pago", confirmado: "Confirmado", anulado: "Anulado" };
    $("#pedidos").innerHTML = lista.map((p) => `<li class="caja"><div class="fila"><b>${seguro(p.codigo)}</b><span class="estado ${p.estado}">${ESTADO[p.estado]}</span></div>
      <p>${seguro(detallePedido(p))}</p>
      <p class="dato">${fecha(p.creado)}${p.estado === "confirmado" ? `. ${pesos(p.monto)}, ${puntos(p.puntos)}` : ""}</p></li>`).join("")
      || `<li class="caja">Todavía no hiciste pedidos con tu cuenta. <a href="./#lola">Elegí algo de la tienda</a>.</li>`;
  }

  alEnviar("#f-entrar", async (d, f) => { await LOLU.entrar(d.correo.trim(), d.contra); f.reset(); pantalla(); });
  alEnviar("#f-crear", async (d, f) => {
    const s = await LOLU.registrar(d.correo.trim(), d.contra, datosDe(d));
    f.reset();
    if (s) { pantalla(); if (!para) { avisar("Tu cuenta está lista"); scrollTo(0, 0); } }
    else avisar("Te mandamos un correo para confirmar la cuenta");
  });
  alEnviar("#f-datos", async (d) => {
    await LOLU.cambiarTabla(`perfiles?id=eq.${LOLU.sesion().id}`, datosDe(d));
    avisar("Guardamos tus datos");
    cargar();
  });
  $("#sorteos").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target, n = Number(f.cantidad.value);
    ocupado($("button", f), async () => {
      const si = await preguntar("Cambiar puntos", `Vas a usar ${puntos(n * Number(f.dataset.costo))} para ${n} ${n === 1 ? "número" : "números"} de "${f.dataset.titulo}". Te quedan ${puntos(saldo - n * Number(f.dataset.costo))}.`, "Cambiar puntos");
      if (!si) return;
      const nuevos = await LOLU.hacer("canjear_numeros", { p_sorteo: Number(f.dataset.sorteo), p_cantidad: n });
      avisar(`Ya participás con ${nuevos.length === 1 ? "el número" : "los números"} ${nuevos.join(", ")}`);
      await cargar();
    });
  });
  $("#salir").addEventListener("click", async () => { await LOLU.salir(); pantalla(); scrollTo(0, 0); });
  $("#borrar").addEventListener("click", (e) => ocupado(e.currentTarget, async () => {
    if (!await preguntar("Borrar mi cuenta", "Se borran tus datos, tus puntos y tus números de sorteos. No se puede deshacer.", "Borrar mi cuenta")) return;
    await LOLU.hacer("eliminar_mi_cuenta");
    LOLU.olvidar();
    pantalla();
    avisar("Borramos tu cuenta");
  }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden && LOLU.sesion() && !$("dialog[open]") && !document.activeElement?.matches("input")) cargar(); });

  if (LOLU.activa) pantalla();
  else mostrarError("Las cuentas todavía no están habilitadas. Mientras tanto, podés pedir por WhatsApp desde la tienda.");
})();
