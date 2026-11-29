// Varias salidas que dependen de las mismas entradas: cada una con su circuito y una tabla común.

import { h, vaciar } from '../nucleo/dom.js';
import { bit } from './comunes.js';
import { widget, ayuda as textoAyuda } from '../temario/redaccion.js';
import { analizar, evaluar, asignacion } from '../booleano/booleano.js';
import { circuito } from './compuertas.js';

export function circuitosVivos({ titulo, ayuda, variables, salidas, iniciales = {}, tabla = true }) {
  const arboles = salidas.map(([nombre, expr]) => {
    const a = analizar(expr);
    if (!a.ok) throw new Error(`${nombre}: ${a.error}`);
    return [nombre, a.arbol];
  });
  const valores = Object.fromEntries(variables.map((v) => [v, iniciales[v] ?? 0]));
  const bits = h('div', { class: 'fila-bits' });
  const dibujos = h('div', { class: 'circuitos-vivos' });
  const tablaDiv = h('div');

  function pintar() {
    bits.replaceChildren(...variables.map((v) => bit(v, valores[v], () => { valores[v] ^= 1; pintar(); })));
    dibujos.replaceChildren(...arboles.map(([nombre, arbol]) => h('div', { class: 'circuito-marco' }, circuito(arbol, valores, { salida: nombre }))));
    if (!tabla || variables.length > 4) return;
    const actual = parseInt(variables.map((v) => valores[v]).join(''), 2);
    vaciar(tablaDiv, h('div', { class: 'tabla-envoltura' }, h('table', { class: 'tabla mono centrada tabla-verdad' },
      h('thead', {}, h('tr', {}, variables.map((v) => h('th', { scope: 'col' }, v)), arboles.map(([nombre]) => h('th', { scope: 'col', class: 'col-salida' }, nombre)))),
      h('tbody', {}, Array.from({ length: 2 ** variables.length }, (_, i) => {
        const fila = asignacion(variables, i);
        return h('tr', { class: i === actual ? 'actual' : '', onclick: () => { Object.assign(valores, fila); pintar(); } },
          variables.map((v) => h('td', {}, String(fila[v]))),
          arboles.map(([, arbol], k) => h('td', { class: k === 0 ? 'salida' : '' }, String(evaluar(arbol, fila)))));
      })))));
  }
  pintar();
  return widget(titulo, ayuda ? textoAyuda(ayuda) : null, bits, dibujos, tablaDiv);
}
