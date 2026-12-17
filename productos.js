/* =====================================================================
   LOLU - DATOS DE LA TIENDA
   Este es el único archivo que hace falta tocar para el día a día.
   Se abre con el Bloc de notas. Guardar y recargar la página.
   ===================================================================== */

const TIENDA = {
  // Cuenta que recibe los pedidos: el usuario de WhatsApp (no siempre abre el chat)
  // o el número con código de país y área, solo dígitos ("59899123456").
  whatsapp: "59892101513",

  instagram: "",   // solo el usuario, sin @
  zona: "",        // ejemplo: "Entregas en tu zona"
  horario: "",     // ejemplo: "Lunes a sábado de 9 a 19"
  soloConCuenta: true,   // sin cuenta no se ve ni se pide nada. Con false, la tienda queda abierta a todos
  tarjeta: true,   // avisa que se puede pagar con tarjeta (Handy). Con false no aparece
};

/* Cada producto es un bloque entre llaves { }, separado por coma.

   id       nombre corto único, sin espacios ni acentos
   con      "lola" (para salir), "luna" (para la casa y para vos) o "limpieza"
   nombre   lo que se lee en la etiqueta
   texto    una línea de descripción
   precio   número sin puntos ni signo, ejemplo 12500. Con null dice "Consultá el precio"
   foto     ejemplo "img/vaso-rosa.jpg". Si queda "", se muestra el dibujo
   dibujo   dibujo de respaldo (ver los nombres usados abajo)
   detalle  qué hay que aclarar al pedirlo: color, talle, aroma...          */

const PRODUCTOS = [
  // ---------- Con Lola, para salir ----------
  { id: "vaso-termico", con: "lola", nombre: "Vasos térmicos", texto: "Para llevar el café o algo bien frío.", precio: null, foto: "img/vaso.webp", dibujo: "vaso", detalle: "Color o tamaño" },
  { id: "botella-termica", con: "lola", nombre: "Botellas térmicas", texto: "Para el trabajo, el gimnasio o la plaza.", precio: null, foto: "img/botella.webp", dibujo: "botella", detalle: "Color o tamaño" },
  { id: "funda", con: "lola", nombre: "Fundas con correa", texto: "Para colgarte el vaso o el termo y tener las manos libres.", precio: null, foto: "img/funda.webp", dibujo: "vaso", detalle: "Color o medida del vaso" },
  { id: "bolso-playero", con: "lola", nombre: "Bolsos playeros de goma", texto: "Se llenan de arena, se enjuagan y listo.", precio: null, foto: "img/bolso.webp", dibujo: "bolso", detalle: "Color o tamaño" },
  { id: "toallon", con: "lola", nombre: "Toallones", texto: "Para la playa, la piscina o el baño.", precio: null, foto: "img/toallon.webp", dibujo: "toallon", detalle: "Color o estampado" },
  { id: "lentes", con: "lola", nombre: "Lentes de sol", texto: "Para paseos largos a pleno sol.", precio: null, foto: "img/lentes.webp", dibujo: "lentes", detalle: "Modelo o color" },
  { id: "sandalias", con: "lola", nombre: "Sandalias", texto: "Decinos tu número y vemos modelos.", precio: null, foto: "img/sandalias.webp", dibujo: "calzado", detalle: "Número y color" },
  { id: "juguetes", con: "lola", nombre: "Juguetes", texto: "Contanos la edad y te ayudamos a elegir.", precio: null, foto: "img/juguete.webp", dibujo: "juguete", detalle: "Edad de quien lo recibe" },

  // ---------- Con Luna, para la casa y para vos ----------
  { id: "perfume-mujer", con: "luna", nombre: "Perfumes de mujer", texto: "En frasco fino, para llevar en la cartera.", precio: null, foto: "img/perfume-mujer.webp", dibujo: "perfumeMujer", detalle: "Aroma o marca" },
  { id: "perfume-hombre", con: "luna", nombre: "Perfumes de hombre", texto: "En frasco fino, entra en cualquier bolsillo.", precio: null, foto: "img/perfume-hombre.webp", dibujo: "perfumeHombre", detalle: "Aroma o marca" },
  { id: "perfumador-textil", con: "luna", nombre: "Perfumadores textiles", texto: "Para cortinas, sillones y ropa de cama.", precio: null, foto: "img/perfumador.webp", dibujo: "perfumador", detalle: "Aroma" },
  { id: "inciensos", con: "luna", nombre: "Inciensos", texto: "Para perfumar la casa sin apuro.", precio: null, foto: "img/incienso.webp", dibujo: "incienso", detalle: "Aroma" },
  { id: "adornos", con: "luna", nombre: "Adornos", texto: "Para ese estante que quedó vacío.", precio: null, foto: "img/adorno.webp", dibujo: "adorno", detalle: "Estilo o ambiente" },
  { id: "cuidado-personal", con: "luna", nombre: "Cuidado personal", texto: "Para armar un regalo de mimos.", precio: null, foto: "img/cuidado.webp", dibujo: "cuidado", detalle: "Qué estás buscando" },
  { id: "toallas-humedas", con: "luna", nombre: "Toallas húmedas", texto: "Para tener en casa y en la cartera.", precio: null, foto: "img/toallitas.webp", dibujo: "toallitas", detalle: "Cantidad de paquetes" },
  { id: "ropa", con: "luna", nombre: "Ropa", texto: "Decinos el talle y qué prenda buscás.", precio: null, foto: "img/ropa.webp", dibujo: "ropa", detalle: "Prenda, talle y color" },

  // ---------- Productos de limpieza ----------
  { id: "limpieza-ropa", con: "limpieza", nombre: "Jabón y suavizante", texto: "Para lavar la ropa y que quede suave.", precio: null, foto: "img/limpieza-ropa.webp", dibujo: "perfumador", detalle: "Producto, aroma o tamaño" },
  { id: "limpieza-cocina", con: "limpieza", nombre: "Para la cocina", texto: "Detergente, esponjas y paños.", precio: null, foto: "img/limpieza-cocina.webp", dibujo: "perfumador", detalle: "Producto y cantidad" },
  { id: "limpieza-pisos", con: "limpieza", nombre: "Para pisos y baño", texto: "Limpiador de pisos, desinfectante e hipoclorito.", precio: null, foto: "img/limpieza-pisos.webp", dibujo: "perfumador", detalle: "Producto, aroma o tamaño" },
  { id: "limpieza-utensilios", con: "limpieza", nombre: "Utensilios de limpieza", texto: "Escobas, mopas, baldes y guantes.", precio: null, foto: "img/limpieza-utensilios.webp", dibujo: "adorno", detalle: "Cuál buscás y cantidad" },
];
