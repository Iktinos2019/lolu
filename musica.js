/* La canción de LOLU. Viene encendida; el botón de la barra la apaga y el celular lo recuerda.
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
  boton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="ondas" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/><path class="tachada" d="M16 9.500l5 5M21 9.500l-5 5"/></svg>`;
  const barra = document.querySelector(".barra");
  (barra.querySelector("nav") || barra.querySelector(".marca")).after(boton);

  let sinCancion = false;   // sin internet no hay canción, pero el botón igual calla los sonidos
  // El botón muestra lo que pasa de verdad: si todavía no suena, ofrece encenderla
  const mostrar = () => {
    const suena = sinCancion ? querida : !audio.paused;
    boton.classList.toggle("suena", suena);
    boton.title = suena ? "Apagar música y sonidos" : "Encender música y sonidos";
    boton.setAttribute("aria-label", boton.title);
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

  window.LoluMusica = { apagada: () => !querida };   // los sonidos de los botones la consultan
  mostrar();
  if (querida) { for (const t of TOQUES) addEventListener(t, alTocar, true); sonar(); }
})();
