/* =====================================================================
   LOLU - DATOS DE LA TIENDA
   Este es el único archivo que hace falta tocar para el día a día.
   Se abre con el Bloc de notas. Guardar y recargar la página.
   ===================================================================== */

const TIENDA = {
  // Número que recibe los pedidos: código de país + área + número, solo dígitos.
  // Ejemplo Argentina: "5491122334455".
  // Si queda vacío, WhatsApp le pide a quien compra que elija el contacto.
  whatsapp: "",

  instagram: "",   // solo el usuario, sin @
  zona: "",        // ejemplo: "Entregas en Quilmes y alrededores"
  horario: "",     // ejemplo: "Lunes a sábado de 9 a 19"
};

/* Cada producto es un bloque entre llaves { }, separado por coma.

   id       nombre corto único, sin espacios ni acentos
   con      "lola" (para salir) o "luna" (para la casa y para vos)
   nombre   lo que se lee en la etiqueta
   texto    una línea de descripción
   precio   número sin puntos ni signo, ejemplo 12500. Con null dice "Consultá el precio"
   foto     ejemplo "img/vaso-rosa.jpg". Si queda "", se muestra el dibujo
   dibujo   dibujo de respaldo (ver los nombres usados abajo)
   detalle  qué hay que aclarar al pedirlo: color, talle, aroma...          */

const PRODUCTOS = [
  // ---------- Con Lola, para salir ----------
  { id: "vaso-termico", con: "lola", nombre: "Vasos térmicos", texto: "Para llevar el café o algo bien frío.", precio: null, foto: "", dibujo: "vaso", detalle: "Color o tamaño" },
  { id: "botella-termica", con: "lola", nombre: "Botellas térmicas", texto: "Para el trabajo, el gimnasio o la plaza.", precio: null, foto: "", dibujo: "botella", detalle: "Color o tamaño" },
  { id: "portavasos", con: "lola", nombre: "Portavasos", texto: "El compañero que le falta a tu vaso.", precio: null, foto: "", dibujo: "portavasos", detalle: "Modelo o color" },
  { id: "bolso-playero", con: "lola", nombre: "Bolsos playeros de goma", texto: "Se llenan de arena, se enjuagan y listo.", precio: null, foto: "", dibujo: "bolso", detalle: "Color o tamaño" },
  { id: "toallon", con: "lola", nombre: "Toallones", texto: "Para la playa, la pileta o el baño.", precio: null, foto: "", dibujo: "toallon", detalle: "Color o estampado" },
  { id: "lentes", con: "lola", nombre: "Lentes de sol", texto: "Para paseos largos a pleno sol.", precio: null, foto: "", dibujo: "lentes", detalle: "Modelo o color" },
  { id: "calzado", con: "lola", nombre: "Calzado", texto: "Decinos tu número y vemos modelos.", precio: null, foto: "", dibujo: "calzado", detalle: "Número y color" },
  { id: "juguetes", con: "lola", nombre: "Juguetes", texto: "Contanos la edad y te ayudamos a elegir.", precio: null, foto: "", dibujo: "juguete", detalle: "Edad de quien lo recibe" },

  // ---------- Con Luna, para la casa y para vos ----------
  { id: "perfume-mujer", con: "luna", nombre: "Perfumes de mujer", texto: "Decinos qué aromas le gustan.", precio: null, foto: "", dibujo: "perfumeMujer", detalle: "Aroma o marca" },
  { id: "perfume-hombre", con: "luna", nombre: "Perfumes de hombre", texto: "Para uso diario o para una salida.", precio: null, foto: "", dibujo: "perfumeHombre", detalle: "Aroma o marca" },
  { id: "perfumador-textil", con: "luna", nombre: "Perfumadores textiles", texto: "Para cortinas, sillones y ropa de cama.", precio: null, foto: "", dibujo: "perfumador", detalle: "Aroma" },
  { id: "inciensos", con: "luna", nombre: "Inciensos", texto: "Para perfumar la casa sin apuro.", precio: null, foto: "", dibujo: "incienso", detalle: "Aroma" },
  { id: "adornos", con: "luna", nombre: "Adornos", texto: "Para ese estante que quedó vacío.", precio: null, foto: "", dibujo: "adorno", detalle: "Estilo o ambiente" },
  { id: "cuidado-personal", con: "luna", nombre: "Cuidado personal", texto: "Para armar un regalo de mimos.", precio: null, foto: "", dibujo: "cuidado", detalle: "Qué estás buscando" },
  { id: "toallas-humedas", con: "luna", nombre: "Toallas húmedas", texto: "Para tener en casa y en la cartera.", precio: null, foto: "", dibujo: "toallitas", detalle: "Cantidad de paquetes" },
  { id: "ropa", con: "luna", nombre: "Ropa", texto: "Decinos el talle y qué prenda buscás.", precio: null, foto: "", dibujo: "ropa", detalle: "Prenda, talle y color" },
];
