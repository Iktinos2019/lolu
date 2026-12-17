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

  // Dibuja el recorrido de un valor: pares [momento de 0 a 1, valor]
  const recorrer = (param, t, dura, puntos) => puntos.forEach(([m, v], i) =>
    i ? param.exponentialRampToValueAtTime(v, t + m * dura) : param.setValueAtTime(v, t));

  // Una voz de animal: la garganta (tono con armónicos y algo de aire) pasa por la boca (filtros que se abren y cierran)
  function voz(destino, inicio, { dura, tono, volumen, boca, aire = 0, temblor = 0, techo = 3800 }) {
    const t = ctx.currentTime + .01 + inicio, fin = t + dura + .03;
    const garganta = ctx.createGain(), cuerpo = ctx.createGain(), suave = ctx.createBiquadFilter();
    suave.type = "lowpass";
    suave.frequency.value = techo;
    recorrer(cuerpo.gain, t, dura, volumen);

    const o = ctx.createOscillator();
    o.type = "sawtooth";
    recorrer(o.frequency, t, dura, tono);
    o.connect(garganta);
    o.start(t); o.stop(fin);

    if (temblor) {
      const v = ctx.createOscillator(), cuanto = ctx.createGain();
      v.frequency.value = 6.5;
      cuanto.gain.value = temblor;
      v.connect(cuanto).connect(o.frequency);
      v.start(t); v.stop(fin);
    }
    if (aire) {
      const largo = Math.ceil(ctx.sampleRate * dura), ruido = ctx.createBuffer(1, largo, ctx.sampleRate), d = ruido.getChannelData(0);
      for (let i = 0; i < largo; i++) d[i] = (Math.random() * 2 - 1) * aire;
      const s = ctx.createBufferSource();
      s.buffer = ruido;
      s.connect(garganta);
      s.start(t);
    }
    for (const { de, q, fuerza } of boca) {
      const b = ctx.createBiquadFilter(), g = ctx.createGain();
      b.type = "bandpass";
      b.Q.value = q;
      recorrer(b.frequency, t, dura, de);
      g.gain.value = fuerza;
      garganta.connect(b).connect(g).connect(cuerpo);
    }
    cuerpo.connect(suave).connect(destino);
  }

  // Si tocan varias veces seguidas, la voz anterior se apaga y no se amontonan
  let ultima;
  const hablar = (fuerza, decir) => {
    if (ultima) ultima.gain.setTargetAtTime(0, ctx.currentTime, .015);
    ultima = ctx.createGain();
    ultima.gain.value = fuerza;
    ultima.connect(salida);
    decir(ultima);
  };

  // "Guau" de perrita chica: corto, con golpe al principio y la boca que se abre y se cierra
  const guau = (destino, inicio, agudo) => voz(destino, inicio, {
    dura: .19, aire: .35,
    tono: [[0, 300 * agudo], [.25, 520 * agudo], [1, 230 * agudo]],
    volumen: [[0, .001], [.08, 1], [.4, .7], [1, .001]],
    boca: [
      { de: [[0, 500], [.3, 1050], [1, 480]], q: 3, fuerza: 1 },
      { de: [[0, 1100], [.3, 1750], [1, 900]], q: 5, fuerza: .6 },
      { de: [[0, 2700], [1, 2500]], q: 6, fuerza: .2 },
    ],
  });

  // "Miau" de gatita: agudo, cortito y finito; boca cerrada (mi), se abre (a) y se redondea (u)
  const miau = (destino) => voz(destino, 0, {
    dura: .55, aire: .03, temblor: 14, techo: 6500,
    tono: [[0, 780], [.3, 1180], [.55, 1100], [1, 720]],
    volumen: [[0, .001], [.12, .5], [.35, 1], [.65, .65], [1, .001]],
    boca: [
      { de: [[0, 800], [.4, 1500], [1, 780]], q: 2.5, fuerza: 1 },
      { de: [[0, 3300], [.4, 2600], [1, 1500]], q: 5, fuerza: .6 },
      { de: [[0, 4600], [1, 4000]], q: 6, fuerza: .2 },
    ],
  });

  const TIPOS = {
    toque:   () => nota(520, 780, 0, .07),
    sube:    () => nota(600, 900, 0, .09),
    baja:    () => nota(620, 380, 0, .1),
    cierra:  () => nota(480, 260, 0, .09),
    vaciar:  () => { nota(520, 420, 0, .1); nota(400, 300, .09, .1); nota(290, 150, .18, .18); },
    enviar:  () => [523, 659, 784, 1047].forEach((f, i) => nota(f, f * 1.005, i * .075, i === 3 ? .35 : .13)),
    lola:    () => hablar(1.6, (d) => { guau(d, 0, 1); guau(d, .25, 1.08); }),
    luna:    () => hablar(1.2, miau),
  };

  // Del más particular al más general
  const CUAL = [
    ['[data-sumar="1"]', "sube"],
    ['[data-sumar="-1"]', "baja"],
    ["#enviar", "enviar"],
    ["#vaciar", "vaciar"],
    [".cerrar, .cerrar-y-ver, button[value=no], #salir", "cierra"],
    ['#lola .producto-vista, #lola [data-agregar], [data-anfitriona=lola], a[href="#lola"]', "lola"],
    ['#luna .producto-vista, #luna [data-agregar], [data-anfitriona=luna], a[href="#luna"]', "luna"],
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
