/* LOLU sin conexion. Siempre busca primero la version publicada; si no hay internet usa la copia.
   No hace falta cambiar nada aca al publicar productos o precios. */
const CACHE = "lolu-v7";
const BASE = ["./", "estilos.css", "productos.js", "dibujos.js", "tienda.js", "escenas.js", "musica.js", "sonidos.js", "api.js", "app.webmanifest",
  "cuenta.html", "cuenta.css", "cuenta.js", "comun.js", "ruleta.js", "img/limpieza-caras.webp", "admin.html", "admin.js",
  "img/logo.webp", "img/portada-recortada.webp", "img/lola.webp", "img/luna.webp", "img/pared.webp", "img/madera.webp", "img/icono-192.png"];

const guardarBase = async () => {
  const c = await caches.open(CACHE);
  await c.addAll(BASE.map((u) => new Request(u, { cache: "reload" })));
};

self.addEventListener("install", (e) => e.waitUntil(guardarBase().then(() => self.skipWaiting())));

// En este dominio hay otras apps: se borran solo las copias viejas de LOLU
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("lolu-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

// Cada pagina se guarda por su direccion, sin lo que viene despues del signo de pregunta
const claveDe = (req) => req.mode === "navigate" ? req.url.split(/[?#]/)[0].replace(/index\.html$/, "") : req;
const copia = (req) => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }));
const traer = async (req, opciones) => {
  const r = await fetch(req, opciones);
  if (r.ok) { const c = await caches.open(CACHE); await c.put(claveDe(req), r.clone()); }
  return r;
};

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  const letras = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !letras) return;
  if (/\.mp3$/i.test(url.pathname)) return;   // la musica llega por partes: la maneja el navegador

  if (letras || /\.(webp|png|jpe?g)$/i.test(url.pathname)) {
    // Imagenes y letras: la copia al instante, y se renueva por detras
    e.respondWith(copia(req).then((hay) => {
      const nueva = traer(req);
      if (!hay) return nueva;
      e.waitUntil(nueva.catch(() => {}));
      return hay;
    }));
    return;
  }

  // Pagina, productos y precios: primero internet, con 4 segundos de paciencia
  const clave = claveDe(req);
  const red = traer(req, req.mode === "navigate" ? undefined : { cache: "no-cache" });
  e.waitUntil(red.catch(() => {}));
  e.respondWith((async () => {
    const espera = new Promise((r) => setTimeout(r, 4000));
    const rapida = await Promise.race([red.catch(() => null), espera]);
    return rapida || (await copia(clave)) || red;
  })());
  // Si otra app del dominio borro la copia, se rehace
  if (req.mode === "navigate") e.waitUntil(copia("img/logo.webp").then((hay) => hay || guardarBase()).catch(() => {}));
});