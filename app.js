{
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const normal = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const nLibros = n => cuantos(n, 'libro', 'libros');
const COLORES = ['#1f5a3d', '#7a2f2a', '#28506e', '#6a4a7c', '#8a4b22', '#3d4a52', '#83305a', '#5c5a1e'];
const MAX_RESULTADOS = 100;

let casa, libros;
let vista = { tipo: 'casa' }; // casa | sala | estanteria | busqueda

// Pasa las baldas a una lista de libros. La posición sale del orden en la balda.
function leerLibros(c) {
  const lista = [];
  for (const est of c.estanterias) est.baldas.forEach((balda, b) => {
    const filas = Array.isArray(balda) ? { delante: balda } : balda;
    for (const fila of ['delante', 'detras']) {
      const cosas = filas[fila] ?? [];
      const hayPilas = cosas.some(c => c.pila);
      let dePie = 0, pilas = 0;
      const anadir = (l, pila, pos) => lista.push({
        ...l, est, balda: b + 1, fila, doble: !!filas.detras?.length, hayPilas, pila, pos, n: lista.length,
        texto: normal(`${l.titulo} ${l.autor ?? ''} ${l.tema ?? ''}`),
      });
      for (const c of cosas) {
        if (c.pila) { pilas++; c.pila.forEach((l, i) => anadir(l, pilas, i + 1)); }
        else anadir(c, 0, ++dePie);
      }
    }
  });
  return lista;
}

const salaDe = est => casa.salas.find(s => s.id === est.sala);
const posicion = l => l.pila ? `${l.pila}.ª pila por la izquierda, ${l.pos}.º desde arriba`
  : l.hayPilas ? `${l.pos}.º por la izquierda de los que están de pie` : `${l.pos}.º por la izquierda`;
const sitio = l => [salaDe(l.est).nombre, `estantería ${l.est.numero}`,
  l.est.baldas.length > 1 && `balda ${l.balda}`, l.doble && (l.fila === 'detras' ? 'fila de detrás' : 'fila de delante'),
  posicion(l)].filter(Boolean).join(', ');

function buscar(q) {
  const palabras = normal(q).split(/\s+/).filter(Boolean);
  return libros.filter(l => palabras.every(p => l.texto.includes(p)));
}

function pintarPlano() {
  const xs = casa.salas.flatMap(s => s.puntos.map(p => p[0])), ys = casa.salas.flatMap(s => s.puntos.map(p => p[1]));
  const x0 = Math.min(...xs), y0 = Math.min(...ys), ancho = Math.max(...xs) - x0, alto = Math.max(...ys) - y0;
  // Letras y muros se miden en décimas del ancho, para que se vean igual en casas de cualquier tamaño.
  const u = Math.max(ancho, alto) / 10, m = u * .1;
  $('plano').setAttribute('viewBox', `${x0 - m} ${y0 - m} ${ancho + 2 * m} ${alto + 2 * m}`);
  $('plano').style.setProperty('--u', `${u}px`);
  const caja = (s, clase) => `<polygon class="${clase}" points="${s.puntos.map(p => `${+p[0]},${+p[1]}`).join(' ')}"/>`;
  $('plano').innerHTML = `<defs><pattern id="vetas" width="2.4" height="1" patternUnits="userSpaceOnUse">
      <path d="M0 0H2.4M0 .5H2.4M.6 0V.5M1.8 .5V1" stroke="var(--veta)" stroke-width=".04"/></pattern></defs>`
    + casa.salas.map(s => {
      const n = libros.filter(l => l.est.sala === s.id).length;
      return `<g class="sala" data-sala="${esc(s.id)}" role="button" tabindex="0" aria-label="${esc(s.nombre)}, ${nLibros(n)}">
        ${caja(s, 'suelo')}${caja(s, 'vetas')}
        <text x="${+s.rotulo[0]}" y="${+s.rotulo[1]}" text-anchor="middle">${esc(s.nombre)}</text>
        <text class="cuenta" x="${+s.rotulo[0]}" y="${s.rotulo[1] + u * .55}" text-anchor="middle">${nLibros(n)}</text></g>`;
    }).join('')
    // Los marcos van después de los suelos para que una sala vecina no los tape.
    + casa.salas.map(s => `<g class="sala" data-marco="${esc(s.id)}" pointer-events="none">${caja(s, 'marco')}</g>`).join('')
    + `<g id="pasos">${(casa.pasos ?? []).map(([a, b]) => `<line x1="${+a[0]}" y1="${+a[1]}" x2="${+b[0]}" y2="${+b[1]}"/>`).join('')}</g>`
    + casa.estanterias.map(e => `<g class="mueble" data-est="${esc(e.id)}" role="button" tabindex="0" aria-label="Estantería ${esc(e.numero)}, ${esc(salaDe(e).nombre)}">
        <rect x="${+e.x}" y="${+e.y}" width="${+e.ancho}" height="${+e.alto}" transform="rotate(${+(e.giro ?? 0)} ${e.x + e.ancho / 2} ${e.y + e.alto / 2})"/><text x="${e.x + e.ancho / 2}" y="${e.y + e.alto / 2}">${esc(e.numero)}</text></g>`).join('');
}

const boton = (dato, valor, titulo, detalle) =>
  `<li><button data-${dato}="${esc(valor)}"><strong>${esc(titulo)}</strong><span class="suave">${esc(detalle)}</span></button></li>`;

function panelCasa() {
  return `<h2>${libros.length ? `${nLibros(libros.length)} en casa` : 'Aún no hay libros'}</h2>
    <p>${libros.length ? 'Busca un libro o toca una sala del plano.' : 'Las salas ya están en el plano. Faltan las estanterías y las fotos de sus baldas.'}</p>
    <ul class="lista">${casa.salas.map(s => boton('sala', s.id, s.nombre,
      `${cuantos(casa.estanterias.filter(e => e.sala === s.id).length, 'estantería', 'estanterías')}, ${nLibros(libros.filter(l => l.est.sala === s.id).length)}`)).join('')}</ul>`;
}

function panelSala(id) {
  const ests = casa.estanterias.filter(e => e.sala === id);
  return `<button class="volver" data-inicio>Toda la casa</button><h2>${esc(casa.salas.find(s => s.id === id).nombre)}</h2>`
    + (ests.length ? `<ul class="lista">${ests.map(e => boton('est', e.id, `Estantería ${e.numero}${e.nombre ? `: ${e.nombre}` : ''}`,
      `${cuantos(e.baldas.length, 'balda', 'baldas')}, ${nLibros(libros.filter(l => l.est === e).length)}`)).join('')}</ul>`
      : '<p>Esta sala todavía no tiene estanterías.</p>');
}

function panelEstanteria({ id, libro }) {
  const est = casa.estanterias.find(e => e.id === id);
  const suyos = libros.filter(l => l.est === est);
  const lomo = l => `<button class="lomo${l === libro ? ' activa' : ''}" data-libro="${l.n}"
    style="background:${COLORES[[...l.texto].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORES.length]}"
    aria-label="${esc(l.titulo)}${l.autor ? `, ${esc(l.autor)}` : ''}">${esc(l.titulo)}</button>`;
  const lomos = ls => {
    let html = '', pila = 0;
    for (const l of ls) {
      if (l.pila !== pila) html += (pila ? '</div>' : '') + (l.pila ? '<div class="pila">' : '');
      pila = l.pila;
      html += lomo(l);
    }
    return `<div class="balda">${html ? html + (pila ? '</div>' : '') : '<span class="suave">Vacía</span>'}</div>`;
  };
  return `${$('buscar').value.trim() ? '<button class="volver" data-resultados>Volver a los resultados</button>'
      : `<button class="volver" data-sala="${esc(est.sala)}">${esc(salaDe(est).nombre)}</button>`}`
    + (libro ? `<h2>${esc(libro.titulo)}</h2><p>${esc(libro.autor || 'Autor sin identificar')}${libro.tema ? `. ${esc(libro.tema)}` : ''}</p>
        <p class="sitio">${esc(sitio(libro))}</p>${libro.dudoso ? '<p>El lomo no se leía bien: conviene revisar este dato.</p>' : ''}`
      : `<h2>Estantería ${esc(est.numero)}</h2><p>${esc(est.nombre || salaDe(est).nombre)}, ${nLibros(suyos.length)}</p>`)
    + est.baldas.map((_, b) => {
      const de = f => suyos.filter(l => l.balda === b + 1 && l.fila === f);
      const detras = de('detras');
      const titulo = [est.baldas.length > 1 && `Balda ${b + 1}`, detras.length && 'Delante'].filter(Boolean).join(', ');
      return `${titulo && `<h3>${titulo}</h3>`}${lomos(de('delante'))}`
        + (detras.length ? `<h3>${est.baldas.length > 1 ? `Balda ${b + 1}, ` : ''}Detrás</h3>${lomos(detras)}` : '');
    }).join('');
}

function panelBusqueda() {
  const r = buscar($('buscar').value);
  return `<h2>${r.length ? cuantos(r.length, 'resultado', 'resultados') : 'Sin resultados'}</h2>`
    + (r.length ? `<ul class="lista">${r.slice(0, MAX_RESULTADOS).map(l => boton('libro', l.n, l.titulo, `${l.autor ? `${l.autor}. ` : ''}${sitio(l)}`)).join('')}</ul>
        ${r.length > MAX_RESULTADOS ? `<p class="suave">Se muestran los primeros ${MAX_RESULTADOS}. Añade otra palabra para afinar.</p>` : ''}`
      : `<p>${libros.length ? 'Prueba con otra palabra del título o con el apellido del autor.' : 'Todavía no hay libros en el catálogo.'}</p>`);
}

function ver(nueva) {
  vista = nueva;
  $('panel').innerHTML = vista.tipo === 'sala' ? panelSala(vista.id)
    : vista.tipo === 'estanteria' ? panelEstanteria(vista)
    : vista.tipo === 'busqueda' ? panelBusqueda() : panelCasa();
  const encendidas = vista.tipo === 'estanteria' ? [vista.id]
    : vista.tipo === 'busqueda' ? buscar($('buscar').value).map(l => l.est.id) : [];
  const sala = vista.tipo === 'sala' ? vista.id
    : vista.tipo === 'estanteria' ? casa.estanterias.find(e => e.id === vista.id).sala : null;
  for (const g of $('plano').querySelectorAll('[data-est]')) g.classList.toggle('activa', encendidas.includes(g.dataset.est));
  for (const g of $('plano').querySelectorAll('[data-marco]')) {
    // El marco encendido se dibuja encima del de las salas vecinas.
    if (g.classList.toggle('activa', g.dataset.marco === sala)) [...$('plano').querySelectorAll('[data-marco]')].at(-1).after(g);
  }
  const lomo = $('panel').querySelector('.lomo.activa');
  if (lomo) {
    const balda = lomo.closest('.balda'), a = lomo.getBoundingClientRect(), b = balda.getBoundingClientRect();
    balda.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2;
  }
}

function pulsar(ev) {
  const el = ev.target.closest('[data-sala],[data-est],[data-libro],[data-inicio],[data-resultados]');
  if (!el) return;
  const d = el.dataset;
  if ('resultados' in d) return ver({ tipo: 'busqueda' });
  if (d.libro !== undefined) {
    const libro = libros[d.libro];
    ver({ tipo: 'estanteria', id: libro.est.id, libro });
    return $('mapa').scrollIntoView({ block: 'nearest' });
  }
  $('buscar').value = '';
  ver(d.est !== undefined ? { tipo: 'estanteria', id: d.est } : d.sala !== undefined ? { tipo: 'sala', id: d.sala } : { tipo: 'casa' });
}

function abrirCasa(id) {
  casa = CASAS.find(c => c.id === id) ?? CASAS[0];
  libros = leerLibros(casa);
  $('nombre').textContent = casa.nombre;
  $('nota').hidden = !casa.esquema;
  $('buscar').value = '';
  pintarPlano();
  ver({ tipo: 'casa' });
}

$('casa').innerHTML = CASAS.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('');
$('otra-casa').hidden = CASAS.length < 2;
$('casa').addEventListener('change', e => abrirCasa(e.target.value));
$('buscar').addEventListener('input', e => ver({ tipo: e.target.value.trim() ? 'busqueda' : 'casa' }));
$('panel').addEventListener('click', pulsar);
$('plano').addEventListener('click', pulsar);
$('plano').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pulsar(e); } });
abrirCasa(CASAS[0].id);
}
