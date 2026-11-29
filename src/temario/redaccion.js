// Ayudantes de redacción para las lecciones.

import { h, resaltar } from '../nucleo/dom.js';

export const seccion = (id, titulo, ...hijos) => h('section', { class: 'leccion-seccion', id: `s-${id}`, 'aria-labelledby': `t-${id}` }, h('h2', { id: `t-${id}` }, titulo), ...hijos);
export const p = (...hijos) => h('p', {}, ...hijos);
export const r = (texto) => h('p', {}, resaltar(texto));
export const lista = (items, ordenada = false) => h(ordenada ? 'ol' : 'ul', {}, items.map((x) => h('li', {}, typeof x === 'string' ? resaltar(x) : x)));
export const confusion = (titulo, ...hijos) => h('aside', { class: 'confusion' }, h('p', { class: 'confusion-titulo' }, h('span', { 'aria-hidden': 'true' }, '!'), titulo), ...hijos);
export const nota = (...hijos) => h('p', { class: 'nota-leccion' }, ...hijos);
export const codigo = (texto) => h('pre', { class: 'bloque-codigo' }, h('code', {}, texto));
export const irAlPlano = (texto, ruta, detalle) => h('a', { class: 'ir-plano', href: ruta }, h('span', { class: 'ir-plano-texto' }, texto), detalle ? h('span', { class: 'ir-plano-detalle' }, detalle) : null);

export function tabla(cabeceras, filas, { clase = '', titulo } = {}) {
  return h('div', { class: 'tabla-envoltura' }, h('table', { class: `tabla ${clase}` },
    titulo ? h('caption', {}, titulo) : null,
    h('thead', {}, h('tr', {}, cabeceras.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', {}, filas.map((f) => h('tr', {}, f.map((c, i) => (i === 0 ? h('th', { scope: 'row' }, c) : h('td', {}, typeof c === 'string' ? resaltar(c) : c))))))));
}

export const clave = (titulo, ...hijos) => h('aside', { class: 'clave' }, h('p', {}, titulo), ...hijos);
export const formula = (texto) => h('p', { class: 'formula' }, texto);
export const definiciones = (pares) => h('dl', { class: 'definiciones' }, pares.map(([t, d]) => h('div', {}, h('dt', {}, t), h('dd', {}, typeof d === 'string' ? resaltar(d) : d))));
export const widget = (titulo, ...hijos) => h('figure', { class: 'widget' }, h('figcaption', { class: 'widget-titulo' }, titulo), ...hijos);
export const ayuda = (texto) => h('p', { class: 'widget-ayuda' }, texto);
