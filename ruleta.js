/* Ruleta de premios. Acá solo se dibuja y se hace girar: el premio lo elige la base de datos antes de que arranque. */
const Ruleta = (() => {
  const COLORES = ["#E5127D", "#FFCB2E", "#7BD120", "#FF7A1A", "#8E2BE8"];
  const REGALO = `<g fill="none" stroke="#4B0F6B" stroke-width="5" stroke-linejoin="round"><path fill="#FFE14D" d="M-24-6h48v30h-48z"/><path fill="#E5127D" d="M-28-18h56v13h-56z"/><path d="M0-18v42M0-18c-8-16-24-12-18-2 3 4 12 3 18 2 6 1 15 2 18-2 6-10-10-14-18 2"/></g>`;
  const foto = (nombre) => PRODUCTOS.find((p) => p.nombre.toLowerCase() === nombre.toLowerCase())?.foto;
  const vueltas = new WeakMap();

  // El premio 1 queda arriba; los demás siguen en el sentido del reloj
  function dibujar(rueda, premios) {
    const clave = premios.join("|");
    if (rueda.dataset.clave === clave) return;
    rueda.dataset.clave = clave;
    const punto = (grados, r) => { const a = (grados - 90) * Math.PI / 180; return `${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`; };
    const gajos = premios.map((nombre, i) => {
      const a = i * 36, src = foto(nombre);
      return `<path d="M200 200L${punto(a - 18, 182)}A182 182 0 0 1 ${punto(a + 18, 182)}z" fill="${COLORES[i % 5]}" stroke="#7A0039" stroke-width="3"/>
        <g transform="rotate(${a} 200 200)"><g transform="translate(200 62)">${src ? `<circle r="33" fill="#FFF3C4"/><image href="${LOLU.seguro(src)}" x="-27" y="-27" width="54" height="54"/>` : `<circle r="33" fill="#FFF3C4"/>${REGALO}`}</g>
        <text x="200" y="128" text-anchor="middle">${i + 1}</text></g>`;
    }).join("");
    const luces = Array.from({ length: 20 }, (_, i) => `<circle cx="${punto(i * 18 + 9, 190).replace(" ", `" cy="`)}" r="4" fill="${i % 2 ? "#FFF09A" : "#CFFF6B"}"/>`).join("");
    rueda.innerHTML = `<svg viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="198" fill="#7A0039"/>${gajos}${luces}</svg>`;
  }

  function girar(rueda, posicion) {
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches, dura = quieto ? 300 : 5600;
    const antes = vueltas.get(rueda) || 0;
    const hasta = (Math.ceil(antes / 360) + (quieto ? 1 : 7)) * 360 - (posicion - 1) * 36 + (Math.random() * 22 - 11);
    vueltas.set(rueda, hasta);
    const svg = rueda.firstElementChild;
    svg.style.transition = `transform ${dura}ms cubic-bezier(.13, .72, .12, 1)`;
    svg.getBoundingClientRect();
    svg.style.transform = `rotate(${hasta}deg)`;
    return new Promise((listo) => {
      let gajo = null, andando = true;
      const fin = () => { if (andando) { andando = false; listo(); } };
      const mirar = () => {   // un "tic" cada vez que un gajo pasa por la flecha
        if (!andando) return;
        const m = new DOMMatrix(getComputedStyle(svg).transform), g = Math.floor((Math.atan2(m.b, m.a) * 180 / Math.PI + 18) / 36);
        if (gajo !== null && g !== gajo) Sonidos.sonar("tic");
        gajo = g;
        requestAnimationFrame(mirar);
      };
      if (!quieto) mirar();
      setTimeout(fin, dura + 250);
    });
  }
  return { dibujar, girar, foto };
})();