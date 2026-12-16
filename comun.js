/* Piezas que comparten "Mi cuenta" y el panel */
const $ = (s, en = document) => en.querySelector(s);

let relojAviso;
function avisar(texto) {
  const a = $("#aviso");
  a.textContent = texto;
  a.classList.add("visible");
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => a.classList.remove("visible"), 3500);
}
function mostrarError(texto) {
  const e = $("#error");
  e.textContent = texto || "";
  e.hidden = !texto;
  if (texto) e.scrollIntoView({ block: "center" });
}

// Pregunta antes de una acción importante. Devuelve true solo si se acepta.
function preguntar(titulo, texto, accion) {
  const d = $("#confirmar");
  $("#c-titulo").textContent = titulo;
  $("#c-texto").textContent = texto;
  $("button[value=si]", d).textContent = accion;
  return new Promise((listo) => {
    let ok = false;
    d.onclick = (e) => { const b = e.target.closest("button"); if (b) { ok = b.value === "si"; d.close(); } };
    d.onclose = () => listo(ok);
    d.showModal();
  });
}

// Ejecuta una acción con el botón bloqueado, para que un doble toque no la repita
async function ocupado(boton, tarea) {
  if (boton.disabled) return;
  boton.disabled = true;
  mostrarError("");
  const dialogo = boton.closest("dialog[open]");
  try { return await tarea(); }
  catch (e) { if (dialogo) dialogo.close(); mostrarError(e.message); }
  finally { boton.disabled = false; }
}

const alEnviar = (id, tarea) => $(id).addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  ocupado($("button:not([type=button])", f), () => tarea(Object.fromEntries(new FormData(f)), f));
});

const detallePedido = (p) => p.items.map((i) => `${i.cant} x ${i.nombre}${i.nota ? ` (${i.nota})` : ""}`).join(", ") + (p.regalo ? ". Para regalar" : "");

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
