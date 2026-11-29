// Decodificador n × 2ⁿ: para cada combinación de entradas, una sola salida en 1.

import { h } from '../nucleo/dom.js';
import { bit } from './comunes.js';
import { widget } from '../temario/redaccion.js';

export function decodificador({ n = 3, titulo, salida = (i) => `S${i}`, ayuda: texto } = {}) {
  const entradas = Array(n).fill(0);
  const bits = h('div', { class: 'fila-bits' });
  const salidas = h('ol', { class: 'deco-salidas', start: '0' });
  const resumen = h('p', { class: 'cod-resumen', 'aria-live': 'polite' });
  const letras = 'ABCDEFGH'.slice(0, n).split('');
  function pintar() {
    const k = parseInt(entradas.join(''), 2);
    bits.replaceChildren(...letras.map((L, i) => bit(L, entradas[i], () => { entradas[i] ^= 1; pintar(); })));
    salidas.replaceChildren(...Array.from({ length: 2 ** n }, (_, i) => h('li', { class: i === k ? 'activa' : '' },
      h('span', { class: 'deco-lampara', 'aria-hidden': 'true' }), h('span', { class: 'deco-nombre' }, salida(i)), h('span', { class: 'deco-valor' }, i === k ? '1' : '0'))));
    resumen.textContent = `Entradas ${entradas.join('')} = ${k}: solo ${salida(k)} vale 1.`;
  }
  pintar();
  return widget(titulo ?? `Decodificador ${n} × ${2 ** n}`, texto ? h('p', { class: 'widget-ayuda' }, texto) : null, bits, salidas, resumen);
}
