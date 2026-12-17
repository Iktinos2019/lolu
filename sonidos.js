/* Sonidos de los botones. Los genera el navegador: no hay archivos que descargar y andan sin internet.
   Se callan con el botón del parlante, aparte de la música, y el celular lo recuerda. */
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
  function voz(destino, inicio, { dura, tono, volumen, boca, aire = 0, temblor = 0, ronca = 0, techo = 3800, cuerda = 1, gargara = 0 }) {
    const t = ctx.currentTime + .01 + inicio, fin = t + dura + .03;
    const garganta = ctx.createGain(), cuerpo = ctx.createGain(), suave = ctx.createBiquadFilter();
    suave.type = "lowpass";
    suave.frequency.value = techo;
    recorrer(cuerpo.gain, t, dura, volumen);

    const o = ctx.createOscillator();
    o.type = "sawtooth";
    recorrer(o.frequency, t, dura, tono);
    const cuantaCuerda = ctx.createGain();
    cuantaCuerda.gain.value = cuerda;   // 0: solo aire, sin voz
    o.connect(cuantaCuerda).connect(garganta);
    o.start(t); o.stop(fin);

    // Voz forzada: una segunda vibración a la mitad del tono y un tope que la satura, como al ladrar
    let salidaGarganta = garganta;
    if (ronca) {
      const mitad = ctx.createOscillator(), cuanta = ctx.createGain(), tope = ctx.createWaveShaper();
      mitad.type = "sawtooth";
      recorrer(mitad.frequency, t, dura, tono.map(([m, v]) => [m, v / 2]));
      cuanta.gain.value = ronca;
      mitad.connect(cuanta).connect(garganta);
      mitad.start(t); mitad.stop(fin);
      tope.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.5));
      garganta.connect(tope);
      salidaGarganta = tope;
    }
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
      if (ronca) {   // el mismo aire hace temblar el tono de forma irregular
        const lento = ctx.createBiquadFilter(), g = ctx.createGain();
        lento.type = "lowpass";
        lento.frequency.value = 220;
        g.gain.value = 900 * ronca;
        s.connect(lento).connect(g).connect(o.frequency);
      }
      s.start(t);
    }
    for (const { de, q, fuerza } of boca) {
      const b = ctx.createBiquadFilter(), g = ctx.createGain();
      b.type = "bandpass";
      b.Q.value = q;
      recorrer(b.frequency, t, dura, de);
      g.gain.value = fuerza;
      salidaGarganta.connect(b).connect(g).connect(cuerpo);
    }
    if (gargara) {   // el volumen tiembla rápido: es lo que hace que un gruñido raspe
      const g = ctx.createGain(), v = ctx.createOscillator(), cuanto = ctx.createGain();
      g.gain.value = .6;
      cuanto.gain.value = .4;
      recorrer(v.frequency, t, dura, [[0, gargara], [.5, gargara * 1.25], [1, gargara * .9]]);
      v.connect(cuanto).connect(g.gain);
      v.start(t); v.stop(fin);
      cuerpo.connect(g).connect(suave);
    } else cuerpo.connect(suave);
    suave.connect(destino);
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

  // "Guau" de caniche: arranca de golpe, sube y cae enseguida, con la voz áspera y un resoplido al final.
  // Cada ladrido sale un poco distinto, como los de verdad
  const guau = (destino, inicio, agudo, fuerza) => {
    const a = agudo * (.96 + Math.random() * .08), largo = .15 + Math.random() * .03;
    voz(destino, inicio, {
      dura: largo, aire: .55, ronca: .35, techo: 6500,
      tono: [[0, 580 * a], [.18, 1150 * a], [.45, 980 * a], [1, 460 * a]],
      volumen: [[0, .001], [.05, fuerza], [.35, fuerza * .75], [.7, fuerza * .18], [1, .001]],
      boca: [
        { de: [[0, 750], [.25, 1600], [1, 750]], q: 2.2, fuerza: 1 },
        { de: [[0, 1700], [.25, 2800], [1, 1600]], q: 3.5, fuerza: .7 },
        { de: [[0, 4200], [1, 3700]], q: 4, fuerza: .3 },
      ],
    });
  };

  // Rebote corto en las paredes, para que suene en un lugar y no dentro del parlante
  const enLaSala = (destino) => {
    const entrada = ctx.createGain();
    entrada.connect(destino);
    for (const [demora, fuerza] of [[.019, .22], [.037, .16], [.061, .1], [.094, .06]]) {
      const d = ctx.createDelay(.2), g = ctx.createGain(), opaco = ctx.createBiquadFilter();
      d.delayTime.value = demora;
      g.gain.value = fuerza;
      opaco.type = "lowpass";
      opaco.frequency.value = 2200;
      entrada.connect(d).connect(opaco).connect(g).connect(destino);
    }
    return entrada;
  };

  // "Miau" de gatita: agudo, cortito y finito; boca cerrada (mi), se abre (a) y se redondea (u)
  const miau = (destino, inicio = 0) => voz(destino, inicio, {
    dura: .55, aire: .03, temblor: 14, techo: 6500,
    tono: [[0, 780], [.3, 1180], [.55, 1100], [1, 720]],
    volumen: [[0, .001], [.12, .5], [.35, 1], [.65, .65], [1, .001]],
    boca: [
      { de: [[0, 800], [.4, 1500], [1, 780]], q: 2.5, fuerza: 1 },
      { de: [[0, 3300], [.4, 2600], [1, 1500]], q: 5, fuerza: .6 },
      { de: [[0, 4600], [1, 4000]], q: 6, fuerza: .2 },
    ],
  });

  // "Grrr" de Lola: grave y raspado, más rezongo que amenaza
  const grunido = (destino) => voz(destino, 0, {
    dura: .95, aire: .5, ronca: .5, gargara: 27, techo: 3200,
    tono: [[0, 125], [.45, 165], [1, 115]],
    volumen: [[0, .001], [.15, .7], [.55, 1], [.8, .6], [1, .001]],
    boca: [
      { de: [[0, 480], [.5, 720], [1, 450]], q: 2, fuerza: 1 },
      { de: [[0, 1250], [.5, 1600], [1, 1200]], q: 3, fuerza: .8 },
      { de: [[0, 2600], [1, 2400]], q: 4, fuerza: .3 },
    ],
  });

  // "Fffjjj" de Luna: puro aire, con un golpe al principio
  const bufido = (destino) => voz(destino, 0, {
    dura: .7, aire: 1, cuerda: 0, techo: 8000,
    tono: [[0, 400], [1, 400]],
    volumen: [[0, .001], [.04, 1], [.16, .55], [.4, .7], [1, .001]],
    boca: [
      { de: [[0, 1500], [.2, 2300], [1, 1700]], q: 1.5, fuerza: .6 },
      { de: [[0, 3600], [.2, 4800], [1, 3600]], q: 1.2, fuerza: 1 },
    ],
  });

  const TIPOS = {
    toque:   () => nota(520, 780, 0, .07),
    sube:    () => nota(600, 900, 0, .09),
    baja:    () => nota(620, 380, 0, .1),
    tic:     () => nota(1500, 900, 0, .025, { forma: "triangle", fuerza: .5 }),
    premio:  () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => nota(f, f * 1.005, i * .1, i === 6 ? .6 : .16)),
    cierra:  () => nota(480, 260, 0, .09),
    // Al vaciar el pedido: los llama escenas.js, junto con la cara de enojo
    grunido: () => hablar(1.5, grunido),
    bufido:  () => hablar(.8, bufido),
    enviar:  () => [523, 659, 784, 1047].forEach((f, i) => nota(f, f * 1.005, i * .075, i === 3 ? .35 : .13)),
    lola:    () => hablar(0.85, (d) => { const sala = enLaSala(d); guau(sala, 0, 1, .85); guau(sala, .27, 1.06, 1); }),
    luna:    () => hablar(1.2, miau),
    // El acceso a limpieza muestra a las dos: un ladrido y un maullido
    dos:     () => hablar(1, (d) => {
      const lola = ctx.createGain(), luna = ctx.createGain();
      lola.gain.value = .85; luna.gain.value = 1.2;
      lola.connect(d); luna.connect(d);
      guau(enLaSala(lola), 0, 1.03, 1);
      miau(luna, .3);
    }),
  };

  // Del más particular al más general. Si es una función, el sonido depende de lo que tocaron
  const CUAL = [
    ['[data-sumar="1"]', "sube"],
    ['[data-sumar="-1"]', "baja"],
    ["#enviar", "enviar"],
    [".cerrar, .cerrar-y-ver, button[value=no], #salir", "cierra"],
    ['#lola .producto-vista, #lola [data-agregar], [data-anfitriona=lola], a[href="#lola"]', "lola"],
    ['#luna .producto-vista, #luna [data-agregar], [data-anfitriona=luna], a[href="#luna"]', "luna"],
    // En limpieza cada producto tiene su mascota: suena la que aparece
    ["#limpieza .producto-vista, #limpieza [data-agregar]", (el) => Escenas.quien(el.closest(".producto").querySelector("[data-agregar]").dataset.agregar) || "toque"],
    ["[data-anfitriona=limpieza]", () => null],   // la elige escenas.js, que sabe a quién le toca
    ['a[href="#limpieza"]', "dos"],
    ["button, a.boton, .puerta, .fichas a, .barra a", "toque"],
  ];

  function sonar(tipo) {
    if (callados) return;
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

  // ---- Botón del parlante, al lado del de la música ----
  const CALLADOS = "lolu-sonidos-apagados";
  let callados = false;
  const anotar = () => { try { localStorage.setItem(CALLADOS, callados ? "si" : "no"); } catch { /* sin almacenamiento */ } };
  try {
    // Antes había un solo botón: quien había apagado todo sigue con todo apagado
    callados = (localStorage.getItem(CALLADOS) ?? localStorage.getItem("lolu-musica-apagada")) === "si";
    anotar();
  } catch { /* sin almacenamiento */ }
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "musica parlante";
  boton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="llena" d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="ondas" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/><path class="tachada" d="M16 9.500l5 5M21 9.500l-5 5"/></svg>`;
  const mostrar = () => {
    boton.classList.toggle("suena", !callados);
    boton.title = callados ? "Encender los sonidos" : "Apagar los sonidos";
    boton.setAttribute("aria-label", boton.title);
  };
  boton.addEventListener("click", () => { callados = !callados; anotar(); mostrar(); if (callados) ultima?.gain.setTargetAtTime(0, ctx.currentTime, .015); });
  mostrar();
  document.querySelector(".barra .musica")?.after(boton);

  document.addEventListener("click", (e) => {
    for (const [que, cual] of CUAL) {
      const el = e.target.closest?.(que);
      if (!el) continue;
      const tipo = typeof cual === "function" ? cual(el) : cual;
      if (tipo) sonar(tipo);
      return;
    }
  });

  return { sonar };
})();
