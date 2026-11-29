// Índice de la materia: fijo al costado en pantallas anchas (y plegable a un riel con los TP),
// cajón en las angostas.

import { h, icono, ICONOS } from '../nucleo/dom.js';
import { TRAMOS, unidad } from '../temario/temario.js';
import * as avance from '../nucleo/progreso.js';

const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function montarIndice(nav, boton, velo) {
  let marcado = null;
  const buscar = h('input', { type: 'search', placeholder: 'Buscar: Karnaugh, caché, DMA…', autocomplete: 'off', 'aria-label': 'Buscar una lección' });
  const vacio = h('p', { class: 'indice-vacio', hidden: true });
  const lista = h('div', { class: 'indice-lista' });
  const cerrarBoton = h('button', { type: 'button', class: 'boton-icono indice-cerrar', 'aria-label': 'Cerrar el índice' },
    h('span', { 'aria-hidden': 'true' }, '×'));
  const plegarBoton = h('button', { type: 'button', class: 'boton-icono indice-plegar', 'aria-controls': 'indice' });
  const mini = h('ol', { class: 'indice-mini', 'aria-label': 'Trabajos prácticos' });

  nav.append(
    h('div', { class: 'indice-cabeza' }, h('p', {}, 'Índice de la materia'), plegarBoton, cerrarBoton),
    mini,
    h('div', { class: 'indice-completo' },
      h('label', { class: 'indice-buscar' }, buscar),
      lista, vacio,
      h('ul', { class: 'indice-extras' },
        h('li', {}, h('a', { href: '#/plano' }, 'Plano de ARCH-32: Seguí el dato')),
        h('li', {}, h('a', { href: '#/notas' }, 'Machete y notas'))),
      h('a', { class: 'indice-hub', href: 'https://utn-ando.github.io/' }, 'Ver las otras materias en UTN Ando')));

  const estadoDe = (u) => {
    const vistas = u.lecciones.filter((l) => avance.vista(`tp${u.n}/${l.id}`)).length;
    return { vistas, completa: u.lecciones.length > 0 && vistas === u.lecciones.length };
  };

  function pintarMini() {
    mini.replaceChildren(...TRAMOS.map((t) => h('li', { class: 'mini-tramo', dataset: { tramo: t.id } },
      h('span', { class: 'mini-tramo-numero', 'aria-hidden': 'true' }, t.numero),
      h('ol', {}, t.unidades.map(unidad).map((u) => {
        const { vistas, completa } = estadoDe(u);
        const total = u.lecciones.length;
        return h('li', {}, h('a', {
          href: `#/tp/${u.n}`, class: `mini-tp${completa ? ' completa' : ''}`, dataset: { tp: `tp${u.n}` },
          style: `--p:${total ? (100 * vistas) / total : 0}`, title: `TP ${u.n} · ${u.corto} (${vistas} de ${total} vistas)`,
          'aria-label': `TP ${u.n}: ${u.corto}, ${vistas} de ${total} lecciones vistas`,
        }, String(u.n)));
      })))));
  }

  function pintar() {
    lista.replaceChildren(...TRAMOS.map((t) => h('section', { class: 'indice-tramo', dataset: { tramo: t.id } },
      h('p', { class: 'indice-tramo-titulo' }, h('span', {}, `Tramo ${t.numero}`), t.titulo),
      h('ol', {}, t.unidades.map(unidad).map((u) => {
        const { vistas, completa } = estadoDe(u);
        return h('li', { class: 'indice-unidad', dataset: { texto: norm(`${u.titulo} ${u.detalle} ${u.lecciones.map((l) => l.titulo).join(' ')}`) } },
          h('a', { href: `#/tp/${u.n}`, class: 'indice-unidad-enlace', dataset: { clave: `tp${u.n}` } },
            h('span', { class: `indice-tp${completa ? ' completa' : ''}` }, `TP ${u.n}`), h('span', { class: 'indice-unidad-nombre' }, u.corto),
            u.lecciones.length ? h('span', { class: 'indice-unidad-avance', 'aria-hidden': 'true' }, `${vistas}/${u.lecciones.length}`) : null),
          u.lecciones.length ? h('ol', { class: 'indice-lecciones' }, u.lecciones.map((l) => {
            const clave = `tp${u.n}/${l.id}`;
            return h('li', { dataset: { texto: norm(`${l.titulo} ${l.resumen ?? ''}`) } },
              h('a', { href: `#/tp/${u.n}/${l.id}`, dataset: { clave } },
                h('span', { class: `marca-vista${avance.vista(clave) ? ' si' : ''}`, 'aria-hidden': 'true' }),
                l.titulo, avance.vista(clave) ? h('span', { class: 'sr-only' }, ' (vista)') : null));
          })) : null);
      })))));
    pintarMini();
    marcar(marcado);
    filtrar();
  }

  function marcar(clave) {
    marcado = clave;
    nav.querySelectorAll('a[data-clave]').forEach((a) => {
      if (a.dataset.clave === clave) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    nav.querySelectorAll('.indice-unidad').forEach((li) => li.classList.toggle('abierta', Boolean(clave) && li.querySelector(`a[data-clave="${clave}"]`) !== null));
    const tp = clave?.split('/')[0];
    mini.querySelectorAll('.mini-tp').forEach((a) => {
      if (a.dataset.tp === tp) a.setAttribute('aria-current', clave.includes('/') ? 'true' : 'page'); else a.removeAttribute('aria-current');
    });
  }

  // Plegado: solo cambia algo cuando el índice está fijo al costado (pantalla ancha, lección o TP).
  function plegar(si, guardar = true) {
    document.body.classList.toggle('indice-plegado', si);
    plegarBoton.setAttribute('aria-expanded', String(!si));
    plegarBoton.setAttribute('aria-label', si ? 'Desplegar el índice' : 'Plegar el índice');
    plegarBoton.title = si ? 'Desplegar el índice' : 'Plegar el índice';
    plegarBoton.replaceChildren(icono(si ? ICONOS.desplegar : ICONOS.plegar));
    if (guardar) { try { localStorage.setItem('procesando-indice', si ? 'plegado' : 'abierto'); } catch { /* sin almacenamiento */ } }
  }
  plegarBoton.addEventListener('click', () => plegar(!document.body.classList.contains('indice-plegado')));
  let guardado = null;
  try { guardado = localStorage.getItem('procesando-indice'); } catch { /* sin almacenamiento */ }
  plegar(guardado === 'plegado', false);

  function filtrar() {
    const q = norm(buscar.value.trim());
    nav.querySelectorAll('.indice-unidad').forEach((u) => {
      const lecciones = [...u.querySelectorAll('.indice-lecciones li')];
      const coincideUnidad = !q || norm(u.querySelector('.indice-unidad-enlace').textContent).includes(q);
      lecciones.forEach((li) => { li.hidden = !coincideUnidad && !li.dataset.texto.includes(q); });
      u.hidden = Boolean(q) && !coincideUnidad && lecciones.every((li) => li.hidden);
      u.classList.toggle('filtrada', Boolean(q));
    });
    nav.querySelectorAll('.indice-tramo').forEach((t) => { t.hidden = !t.querySelector('.indice-unidad:not([hidden])'); });
    const nada = Boolean(q) && !nav.querySelector('.indice-unidad:not([hidden])');
    vacio.hidden = !nada;
    if (nada) vacio.textContent = `Ninguna lección menciona “${buscar.value.trim()}”.`;
  }

  const abrir = () => { document.body.classList.add('indice-abierto'); velo.hidden = false; boton.setAttribute('aria-expanded', 'true'); buscar.focus(); };
  const cerrar = () => {
    if (!document.body.classList.contains('indice-abierto')) return;
    document.body.classList.remove('indice-abierto'); velo.hidden = true; boton.setAttribute('aria-expanded', 'false');
  };
  boton.addEventListener('click', () => (document.body.classList.contains('indice-abierto') ? cerrar() : abrir()));
  cerrarBoton.addEventListener('click', () => { cerrar(); boton.focus(); });
  velo.addEventListener('click', cerrar);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('indice-abierto')) { cerrar(); boton.focus(); } });
  buscar.addEventListener('input', filtrar);

  pintar();
  return { marcar, cerrar, refrescar: pintar };
}
