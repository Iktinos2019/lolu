/* La canción de LOLU. Viene encendida; el botón de la nota la apaga y el celular lo recuerda.
   Los sonidos de los botones tienen su propio botón, el del parlante (sonidos.js).
   Los navegadores no permiten sonido hasta el primer toque: si la bloquean, arranca con ese toque. */
(() => {
  const CANCION = "audio/lolu-luna.mp3", VOLUMEN = .35;
  const APAGADA = "lolu-musica-apagada", MINUTO = "lolu-musica-minuto";
  const usar = (deposito, f) => { try { return f(deposito()); } catch { return null; /* sin almacenamiento */ } };
  const local = () => localStorage, sesion = () => sessionStorage;

  let querida = usar(local, (d) => d.getItem(APAGADA)) !== "si";
  const audio = new Audio();
  audio.preload = "none";
  audio.loop = true;
  audio.volume = VOLUMEN;
  audio.src = CANCION;
  // Al pasar de la tienda a Mi cuenta sigue por donde iba
  const minuto = Number(usar(sesion, (d) => d.getItem(MINUTO))) || 0;
  if (minuto) audio.addEventListener("loadedmetadata", () => { if (minuto < audio.duration) audio.currentTime = minuto; }, { once: true });

  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "musica";
  boton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.500V6l10.500-2.500v11.800M9 10l10.500-2.500"/><circle class="llena" cx="6.500" cy="17.500" r="2.500"/><circle class="llena" cx="17" cy="15.300" r="2.500"/><path class="tachada" d="M3 3.500l18 17.500"/></svg>`;
  const barra = document.querySelector(".barra");
  (barra.querySelector("nav") || barra.querySelector(".marca")).after(boton);

  let sinCancion = false;   // sin internet no hay canción, pero el botón igual maneja el baile de la portada
  // El botón muestra lo que pasa de verdad: si todavía no suena, ofrece encenderla
  const mostrar = () => {
    const suena = sinCancion ? querida : !audio.paused;
    boton.classList.toggle("suena", suena);
    boton.title = suena ? "Apagar la música" : "Encender la música";
    boton.setAttribute("aria-label", boton.title);
    dispatchEvent(new Event("lolu-musica"));   // Lola y Luna bailan o no (escenas.js)
  };
  audio.addEventListener("play", mostrar);
  audio.addEventListener("pause", mostrar);

  const TOQUES = ["click", "touchend", "keydown"];
  const soltar = () => { for (const t of TOQUES) removeEventListener(t, alTocar, true); };
  const sonar = async () => {
    if (!querida || document.hidden) return;
    try {
      if (audio.error) audio.load();
      await audio.play();
      sinCancion = false;
      soltar();
      if (!querida || document.hidden) audio.pause();
    } catch (e) { if (e.name === "NotSupportedError") sinCancion = true; /* si no, falta el primer toque */ }
    mostrar();
  };
  function alTocar(e) { if (!boton.contains(e.target)) sonar(); }

  boton.addEventListener("click", () => {
    querida = sinCancion ? !querida : audio.paused;
    usar(local, (d) => querida ? d.removeItem(APAGADA) : d.setItem(APAGADA, "si"));
    if (querida) sonar(); else { soltar(); audio.pause(); mostrar(); }
  });

  // Se calla al salir de la app o ir a WhatsApp, y sigue al volver
  document.addEventListener("visibilitychange", () => { if (document.hidden) audio.pause(); else sonar(); });
  addEventListener("pagehide", () => { usar(sesion, (d) => d.setItem(MINUTO, audio.currentTime)); audio.pause(); });
  addEventListener("pageshow", (e) => { if (e.persisted) sonar(); });

  // Las consulta el baile de la portada (escenas.js)
  window.LoluMusica = { apagada: () => !querida, suena: () => sinCancion ? querida : !audio.paused, segundo: () => audio.currentTime };
  mostrar();
  if (querida) { for (const t of TOQUES) addEventListener(t, alTocar, true); sonar(); }
})();
