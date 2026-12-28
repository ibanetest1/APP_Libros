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
    for (const fila of ['delante', 'detras']) (filas[fila] ?? []).forEach((l, i) => lista.push({
      ...l, est, balda: b + 1, fila, doble: !!filas.detras?.length, pos: i + 1, n: lista.length,
      texto: normal(`${l.titulo} ${l.autor ?? ''} ${l.tema ?? ''}`),
    }));
  });
  return lista;
}

const salaDe = est => casa.salas.find(s => s.id === est.sala);
const sitio = l => `${salaDe(l.est).nombre}, estantería ${l.est.id}, balda ${l.balda}, `
  + `${l.pos}.º por la izquierda${l.doble ? (l.fila === 'detras' ? ', fila de detrás' : ', fila de delante') : ''}`;

function buscar(q) {
  const palabras = normal(q).split(/\s+/).filter(Boolean);
  return libros.filter(l => palabras.every(p => l.texto.includes(p)));
}

function pintarPlano() {
  const x0 = Math.min(...casa.salas.map(s => s.x)), y0 = Math.min(...casa.salas.map(s => s.y));
  const x1 = Math.max(...casa.salas.map(s => s.x + s.ancho)), y1 = Math.max(...casa.salas.map(s => s.y + s.alto));
  $('plano').setAttribute('viewBox', `${x0 - .15} ${y0 - .15} ${x1 - x0 + .3} ${y1 - y0 + .3}`);
  const caja = (s, clase) => `<rect class="${clase}" x="${+s.x}" y="${+s.y}" width="${+s.ancho}" height="${+s.alto}"/>`;
  $('plano').innerHTML = `<defs><pattern id="vetas" width="2.4" height="1" patternUnits="userSpaceOnUse">
      <path d="M0 0H2.4M0 .5H2.4M.6 0V.5M1.8 .5V1" stroke="var(--veta)" stroke-width=".04"/></pattern></defs>`
    + casa.salas.map(s => {
      const n = libros.filter(l => l.est.sala === s.id).length;
      return `<g class="sala" data-sala="${esc(s.id)}" role="button" tabindex="0" aria-label="${esc(s.nombre)}, ${nLibros(n)}">
        ${caja(s, 'suelo')}${caja(s, 'vetas')}
        <text x="${s.x + s.ancho / 2}" y="${s.y + s.alto / 2}" text-anchor="middle">${esc(s.nombre)}</text>
        <text class="cuenta" x="${s.x + s.ancho / 2}" y="${s.y + s.alto / 2 + .6}" text-anchor="middle">${nLibros(n)}</text></g>`;
    }).join('')
    // Los marcos van después de los suelos para que una sala vecina no los tape.
    + casa.salas.map(s => `<g class="sala" data-marco="${esc(s.id)}" pointer-events="none">${caja(s, 'marco')}</g>`).join('')
    + casa.estanterias.map(e => `<g class="mueble" data-est="${esc(e.id)}" role="button" tabindex="0" aria-label="Estantería ${esc(e.id)}, ${esc(salaDe(e).nombre)}">
        ${caja(e, '')}<text x="${e.x + e.ancho / 2}" y="${e.y + e.alto / 2}">${esc(e.id)}</text></g>`).join('');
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
    + (ests.length ? `<ul class="lista">${ests.map(e => boton('est', e.id, `Estantería ${e.id}${e.nombre ? `: ${e.nombre}` : ''}`,
      `${cuantos(e.baldas.length, 'balda', 'baldas')}, ${nLibros(libros.filter(l => l.est === e).length)}`)).join('')}</ul>`
      : '<p>Esta sala todavía no tiene estanterías.</p>');
}

function panelEstanteria({ id, libro }) {
  const est = casa.estanterias.find(e => e.id === id);
  const suyos = libros.filter(l => l.est === est);
  const lomos = ls => `<div class="balda">${ls.map(l => `<button class="lomo${l === libro ? ' activa' : ''}" data-libro="${l.n}"
    style="background:${COLORES[[...l.texto].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORES.length]}"
    aria-label="${esc(l.titulo)}${l.autor ? `, ${esc(l.autor)}` : ''}">${esc(l.titulo)}</button>`).join('') || '<span class="suave">Vacía</span>'}</div>`;
  return `${$('buscar').value.trim() ? '<button class="volver" data-resultados>Volver a los resultados</button>'
      : `<button class="volver" data-sala="${esc(est.sala)}">${esc(salaDe(est).nombre)}</button>`}`
    + (libro ? `<h2>${esc(libro.titulo)}</h2><p>${esc(libro.autor || 'Autor sin identificar')}${libro.tema ? `. ${esc(libro.tema)}` : ''}</p>
        <p class="sitio">${esc(sitio(libro))}</p>${libro.dudoso ? '<p>El lomo no se leía bien: conviene revisar este dato.</p>' : ''}`
      : `<h2>Estantería ${esc(est.id)}</h2><p>${esc(est.nombre || salaDe(est).nombre)}, ${nLibros(suyos.length)}</p>`)
    + est.baldas.map((_, b) => {
      const de = f => suyos.filter(l => l.balda === b + 1 && l.fila === f);
      const detras = de('detras');
      return `<h3>Balda ${b + 1}${detras.length ? ', delante' : ''}</h3>${lomos(de('delante'))}`
        + (detras.length ? `<h3>Balda ${b + 1}, detrás</h3>${lomos(detras)}` : '');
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
  if (lomo) lomo.parentElement.scrollLeft = lomo.offsetLeft - lomo.parentElement.offsetLeft - lomo.parentElement.clientWidth / 2;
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
