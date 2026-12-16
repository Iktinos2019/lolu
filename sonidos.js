/* Sonidos de los botones. Los genera el navegador: no hay archivos que descargar y andan sin internet.
   Se callan con el mismo botón que la música (musica.js). */
const Sonidos = (() => {
  const VOLUMEN = .22;
  let ctx, salida;

  // Una nota: de qué tono a qué tono va, cuándo empieza y cuánto dura (en segundos)
  const nota = (desde, hasta, inicio, dura, { forma = "sine", fuerza = 1 } = {}) => {
    const t = ctx.currentTime + .005 + inicio, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = forma;
    o.frequency.setValueAtTime(desde, t);
    o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(fuerza, t + .008);
    g.gain.exponentialRampToValueAtTime(.0001, t + dura);
    o.connect(g).connect(salida);
    o.start(t);
    o.stop(t + dura + .02);
  };

  const TIPOS = {
    toque:   () => nota(520, 780, 0, .07),
    agregar: () => { nota(660, 670, 0, .11); nota(990, 1000, .08, .2); },
    sube:    () => nota(600, 900, 0, .09),
    baja:    () => nota(620, 380, 0, .1),
    cierra:  () => nota(480, 260, 0, .09),
    vaciar:  () => { nota(520, 420, 0, .1); nota(400, 300, .09, .1); nota(290, 150, .18, .18); },
    enviar:  () => [523, 659, 784, 1047].forEach((f, i) => nota(f, f * 1.005, i * .075, i === 3 ? .35 : .13)),
    lola:    () => { nota(300, 150, 0, .09, { forma: "triangle", fuerza: 1.3 }); nota(360, 170, .13, .12, { forma: "triangle", fuerza: 1.3 }); },
    luna:    () => { nota(620, 1050, 0, .14, { forma: "triangle", fuerza: .8 }); nota(1050, 560, .13, .24, { forma: "triangle", fuerza: .8 }); },
  };

  // Del más particular al más general
  const CUAL = [
    ["[data-agregar]", "agregar"],
    ['[data-sumar="1"]', "sube"],
    ['[data-sumar="-1"]', "baja"],
    ["#enviar", "enviar"],
    ["#vaciar", "vaciar"],
    [".cerrar, .cerrar-y-ver, button[value=no], #salir", "cierra"],
    ["#lola .producto-vista[data-escena], [data-anfitriona=lola]", "lola"],
    ["#luna .producto-vista[data-escena], [data-anfitriona=luna]", "luna"],
    ["button, a.boton, .puerta, .fichas a, .barra a", "toque"],
  ];

  function sonar(tipo) {
    if (window.LoluMusica?.apagada()) return;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        salida = ctx.createGain();
        salida.gain.value = VOLUMEN;
        salida.connect(ctx.destination);
      }
      if (ctx.state === "running") TIPOS[tipo]();
      else ctx.resume().then(TIPOS[tipo]).catch(() => {});
    } catch { /* sin sonido: los botones funcionan igual */ }
  }

  document.addEventListener("click", (e) => {
    const hallado = CUAL.find(([que]) => e.target.closest?.(que));
    if (hallado) sonar(hallado[1]);
  });

  return { sonar };
})();
