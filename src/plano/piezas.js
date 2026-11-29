// Piezas de interfaz compartidas por los modos del laboratorio.

import { h } from '../nucleo/dom.js';
import { TIPOS_DE_CABLE } from './modelo.js';

const NS = 'http://www.w3.org/2000/svg';

export function muestraDeCable(tipo) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 40 10');
  svg.setAttribute('class', `muestra tipo-${tipo}`);
  svg.setAttribute('aria-hidden', 'true');
  const l = document.createElementNS(NS, 'line');
  Object.entries({ x1: 1, y1: 5, x2: 39, y2: 5 }).forEach(([k, v]) => l.setAttribute(k, v));
  svg.append(l);
  return svg;
}

export const leyenda = () => h('ul', { class: 'leyenda-lista' },
  Object.entries(TIPOS_DE_CABLE).map(([k, t]) => h('li', {}, muestraDeCable(k), h('span', {}, t.nombre))));
