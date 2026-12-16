/* Los chistes de Lola y Luna. Cada lámina de img/escenas tiene dos poses: preparación y remate.
   Se ven solas una vez cada una al detenerse frente a un producto, y de nuevo al tocarlo.
     dice    lo que dice en el remate
     gesto   cómo se mueve en el remate (ver GESTOS)                                        */
const Escenas = (() => {
  const CHISTES = {
    "vaso-termico":      { lamina: "vaso", dice: "¡Brrr!", gesto: "tiembla" },
    "botella-termica":   { lamina: "botella-2", dice: "Mañana sigo", gesto: "cae" },
    "funda":             { lamina: "funda", dice: "Todo bajo control", gesto: "bambolea" },
    "bolso-playero":     { lamina: "bolso", dice: "¿Quién apagó la luz?", gesto: "choca" },
    "toallon":           { lamina: "toallon", dice: "¡Superlola!", gesto: "vuela" },
    "lentes":            { lamina: "lentes", dice: "No veo nada", gesto: "bambolea" },
    "sandalias":         { lamina: "sandalias", dice: "¡Ahora sí!", gesto: "salta" },
    "juguetes":          { lamina: "juguete", dice: "¡Es mío!", gesto: "corre" },
    "perfume-mujer":     { lamina: "perfume-mujer", dice: "¡Achís!", gesto: "estornuda" },
    "perfume-hombre":    { lamina: "perfume-hombre", dice: "Soy irresistible", gesto: "rie" },
    "perfumador-textil": { lamina: "perfumador", dice: "Cinco minutitos", gesto: "ronca" },
    "inciensos":         { lamina: "incienso", dice: "Om... ¿hay atún?", gesto: "rie" },
    "adornos":           { lamina: "adorno", dice: "Fue Lola", gesto: "empuja" },
    "cuidado-personal":  { lamina: "cuidado", dice: "Estaban ricas", gesto: "salta" },
    "toallas-humedas":   { lamina: "toallitas", dice: "Saqué una sola", gesto: "brota" },
    "ropa":              { lamina: "ropa", dice: "Es mi talle", gesto: "forcejea" },
  };

  // Movimiento del remate: cuadros y, si se repite, cuánto dura cada vuelta
  const t = (x, y = 0, giro = 0, sx = 1, sy = sx) => ({ transform: `translate(${x}%, ${y}%) rotate(${giro}deg) scale(${sx}, ${sy})` });
  const GESTOS = {
    tiembla:   [[t(-1.5, 0, -1), t(1.5, 0, 1), t(-1.5, 0, -1)], 110],
    cae:       [[t(0, -14, -8), { ...t(0, 0, 0, 1.12, .8), offset: .16 }, { ...t(0, 0, 0, .97, 1.05), offset: .28 }, { ...t(0), offset: .4 }, t(0)]],
    bambolea:  [[t(0, 0, -5), t(0, 0, 5), t(0, 0, -5)], 800],
    choca:     [[t(0), t(16, 0, 4), t(13, 0, -5, .94, 1.04), t(-14, 0, -4), t(-11, 0, 5, .94, 1.04), t(0)], 1300],
    vuela:     [[t(-8, 0, 3), t(8, -9, -4), t(-8, 0, 3)], 1200],
    salta:     [[t(0, 0, 0, 1.06, .93), t(0, -11, -3, .97, 1.04), t(0, 0, 0, 1.06, .93)], 480],
    corre:     [[t(-30, 0, 5), t(30, -5, -5), { ...t(30, 0, 0, -1, 1), offset: .5 }, t(-30, -5, 5, -1, 1), { ...t(-30), offset: 1 }], 900],
    estornuda: [[t(0, 0, 0, .94, 1.07), { ...t(0, 0, 5, 1.2, .88), offset: .1 }, { ...t(-4, -5, -4), offset: .24 }, { ...t(0), offset: .4 }, t(0)], 1100],
    ronca:     [[t(0), t(0, 0, 0, 1.03, 1.07), t(0)], 1100],
    rie:       [[t(0), t(0, -3, -2), t(0, 0, 2), t(0)], 260],
    empuja:    [[t(0), t(5, 0, 3), t(1, 0, 0), t(8, 0, 4), t(0)], 1100],
    brota:     [[t(0, 45, 0, .9), { ...t(0, -7, 0, 1.06), offset: .16 }, { ...t(0), offset: .3 }, t(0)]],
    forcejea:  [[t(-5, 0, -7), t(5, -2, 7), t(-5, 0, -7)], 360],
  };

  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const cargadas = new Map();
  const cargar = (lamina) => {
    if (!cargadas.has(lamina)) {
      const img = new Image();
      img.src = `img/escenas/${lamina}.webp`;
      const lista = img.decode().then(() => img);
      lista.catch(() => cargadas.delete(lamina));
      cargadas.set(lamina, lista);
    }
    return cargadas.get(lamina);
  };

  let actual = null;   // una sola escena por vez
  async function actuar(caja, id, sola = false) {
    const chiste = CHISTES[id];
    if (!chiste || caja.classList.contains("actuando") || sola && actual) return;
    const turno = {};
    actual?.cortar?.();
    actual = turno;
    let img;
    try { img = await cargar(chiste.lamina); } catch { if (actual === turno) actual = null; return; }
    if (actual !== turno || !caja.isConnected) return;

    const escena = document.createElement("div");
    escena.className = "escena";
    escena.setAttribute("aria-hidden", "true");
    const actriz = document.createElement("div");
    actriz.className = "actriz";
    actriz.style.backgroundImage = `url("${img.src}")`;
    actriz.style.aspectRatio = `${img.naturalWidth / 2} / ${img.naturalHeight}`;
    const dice = document.createElement("b");
    dice.className = "dice";
    dice.textContent = chiste.dice;
    escena.append(actriz);
    caja.append(escena);
    caja.classList.add("actuando");
    let cortada = false;
    const terminar = () => { if (cortada) return; cortada = true; escena.remove(); caja.classList.remove("actuando"); if (actual === turno) actual = null; };
    turno.cortar = terminar;

    const mover = (cuadros, opciones) => actriz.animate(cuadros, { fill: "both", ...opciones });
    const remate = () => { actriz.classList.add("remate"); escena.append(dice); };
    if (quieto.matches) { remate(); await esperar(2600); terminar(); return; }

    // Sube desde atrás del estante, prepara, remata y se esconde
    mover([t(0, 105), { ...t(0, -5, 0, .97, 1.04), offset: .7 }, t(0)], { duration: 420, easing: "ease-out" });
    await esperar(420);
    if (cortada) return;
    mover([t(0), t(0, 0, 1, 1.015, .985), t(0)], { duration: 700, iterations: 2, easing: "ease-in-out" });
    await esperar(1250);
    if (cortada) return;
    remate();
    const [cuadros, vuelta] = GESTOS[chiste.gesto];
    const dura = 2300;
    mover(cuadros, { duration: vuelta || dura, iterations: vuelta ? dura / vuelta : 1, easing: "ease-in-out" });
    await esperar(dura);
    if (cortada) return;
    dice.remove();
    await mover([t(0), { ...t(0, -5), offset: .3 }, t(0, 110)], { duration: 340, easing: "ease-in" }).finished.catch(() => {});
    terminar();
  }

  // ---- Solas: una por cada vez que alguien se detiene a mirar, y nunca la misma dos veces ----
  const vistas = new Set(), aLaVista = new Set();
  let pausa;
  const mirar = new IntersectionObserver((cambios) => {
    for (const c of cambios) {
      if (c.isIntersecting) aLaVista.add(c.target); else aLaVista.delete(c.target);
    }
    programar();
  }, { threshold: .95, rootMargin: "-60px 0px -60px 0px" });
  function programar() {
    clearTimeout(pausa);
    pausa = setTimeout(() => {
      if (quieto.matches || document.hidden || document.querySelector("dialog[open]") || navigator.connection?.saveData) return;
      const medio = innerHeight / 2;
      const lejos = (c) => { const r = c.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - medio); };
      const caja = [...aLaVista].filter((c) => c.isConnected && !vistas.has(c.dataset.escena)).sort((a, b) => lejos(a) - lejos(b))[0];
      if (!caja || actual) return;
      vistas.add(caja.dataset.escena);
      actuar(caja, caja.dataset.escena, true);
    }, 700);
  }
  addEventListener("scroll", programar, { passive: true });

  // ---- Al tocar el producto, o al pasar el mouse por encima ----
  const deProducto = (e) => e.target.closest?.(".producto-vista[data-escena]");
  document.addEventListener("click", (e) => {
    const caja = deProducto(e), anfitriona = e.target.closest("[data-anfitriona]");
    if (caja) actuar(caja, caja.dataset.escena);
    else if (anfitriona) {
      // La de arriba va mostrando sus chistes, uno por toque
      const suyas = PRODUCTOS.filter((p) => p.con === anfitriona.dataset.anfitriona && CHISTES[p.id]);
      if (!suyas.length || anfitriona.classList.contains("actuando")) return;
      const n = Number(anfitriona.dataset.turno || 0);
      anfitriona.dataset.turno = n + 1;
      actuar(anfitriona, suyas[n % suyas.length].id);
    }
  });
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse" || quieto.matches) return;
    const caja = deProducto(e);
    if (caja && !caja.contains(e.relatedTarget)) { vistas.add(caja.dataset.escena); actuar(caja, caja.dataset.escena); }
  });

  return {
    tiene: (id) => id in CHISTES,
    // La tienda avisa cada vez que vuelve a dibujar los estantes
    observar: () => {
      mirar.disconnect();
      aLaVista.clear();
      for (const c of document.querySelectorAll(".producto-vista[data-escena]")) mirar.observe(c);
    },
  };
})();
