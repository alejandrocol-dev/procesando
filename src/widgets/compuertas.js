// Símbolos de compuertas y un circuito dibujado a partir de una expresión, con sus valores en vivo.

import { s, texto } from '../nucleo/dom.js';
import { aplanar, evaluar } from '../booleano/booleano.js';

const BURBUJA = 5;

// Cuerpo de una compuerta en una caja de ancho w y alto a, con su origen arriba a la izquierda.
export function cuerpo(tipo, w, a) {
  const negada = ['nand', 'nor', 'xnor', 'not'].includes(tipo);
  const exclusiva = tipo === 'xor' || tipo === 'xnor';
  const wc = negada ? w - BURBUJA * 2 : w;
  const partes = [];
  if (tipo === 'not') partes.push(s('path', { d: `M0,${a * 0.15} L${wc},${a / 2} L0,${a * 0.85} Z` }));
  else if (tipo === 'and' || tipo === 'nand') partes.push(s('path', { d: `M0,0 H${wc / 2} A${wc / 2},${a / 2} 0 0 1 ${wc / 2},${a} H0 Z` }));
  else {
    const corrido = exclusiva ? 7 : 0;
    partes.push(s('path', { d: `M${corrido},0 Q${corrido + wc * 0.28},${a / 2} ${corrido},${a} Q${wc * 0.62},${a} ${wc},${a / 2} Q${wc * 0.62},0 ${corrido},0 Z` }));
    if (exclusiva) partes.push(s('path', { class: 'trasera', d: `M0,0 Q${wc * 0.28},${a / 2} 0,${a}`, fill: 'none' }));
  }
  if (negada) partes.push(s('circle', { cx: wc + BURBUJA, cy: a / 2, r: BURBUJA }));
  return partes;
}

// Dónde termina un cable de entrada: en las OR y XOR, el borde de atrás es curvo.
export function bordeEntrada(tipo, a, y, w = 50) {
  if (!/or/.test(tipo)) return 0;
  const wc = ['nor', 'xnor'].includes(tipo) ? w - BURBUJA * 2 : w;
  const t = y / a;
  return 2 * t * (1 - t) * 0.28 * wc + (tipo === 'xor' || tipo === 'xnor' ? 7 : 0);
}

export function simbolo(tipo, { w = 50, a = 40, clase = '' } = {}) {
  return s('g', { class: `compuerta ${clase}` }, cuerpo(tipo, w, a));
}

const NOMBRE = { and: 'AND', or: 'OR', xor: 'XOR', not: 'NOT' };

// Dibuja el árbol de la expresión: entradas a la izquierda, salida F a la derecha.
export function circuito(arbol, valores, { salida = 'F' } = {}) {
  const raiz = aplanar(arbol);
  const FILA = 36;
  const COL = 96;
  const IZQ = 34;
  const ARR = 14;
  const prof = (n) => (n.hijos ? 1 + Math.max(...n.hijos.map(prof)) : 0);
  const P = prof(raiz);
  let hojas = 0;
  const cables = [];
  const piezas = [];

  function ubicar(n, d) {
    const valor = evaluar(n, valores);
    if (!n.hijos) {
      const y = ARR + hojas++ * FILA + FILA / 2;
      piezas.push(s('g', { class: `entrada v${valor}` }, texto(IZQ - 10, y + 5, n.t === 'var' ? n.n : n.v, { 'text-anchor': 'end' }), s('circle', { cx: IZQ, cy: y, r: 3.5 })));
      return { x: IZQ, y, valor };
    }
    const entradas = n.hijos.map((c) => ubicar(c, d + 1));
    const columna = P - d;
    const ancho = n.t === 'not' ? 36 : 50;
    const alto = n.t === 'not' ? 28 : Math.max(36, entradas.length * 15 + 8);
    const y = (entradas[0].y + entradas[entradas.length - 1].y) / 2;
    const x0 = IZQ + (columna - 1) * COL + (COL - ancho) - 8;
    const y0 = y - alto / 2;
    entradas.forEach((e, i) => {
      const py = n.t === 'not' ? y : y0 + ((i + 1) * alto) / (entradas.length + 1);
      const xm = x0 - 10 - (entradas.length > 1 ? i * 5 : 0);
      const fin = x0 + (n.t === 'not' ? 0 : bordeEntrada(n.t, alto, py - y0));
      cables.push(s('path', { class: `cable v${e.valor}`, d: `M${e.x},${e.y} H${xm} V${py} H${fin}` }));
    });
    piezas.push(s('g', { class: `compuerta v${valor}`, transform: `translate(${x0},${y0})` }, cuerpo(n.t, ancho, alto),
      s('title', {}, `${NOMBRE[n.t]}: sale ${valor}`)));
    return { x: x0 + ancho, y, valor };
  }

  const fin = ubicar(raiz, 0);
  const ancho = IZQ + Math.max(P, 1) * COL + 40;
  const alto = ARR * 2 + hojas * FILA;
  cables.push(s('path', { class: `cable v${fin.valor}`, d: `M${fin.x},${fin.y} H${ancho - 26}` }));
  piezas.push(s('g', { class: `salida v${fin.valor}` }, s('circle', { cx: ancho - 22, cy: fin.y, r: 4 }), texto(ancho - 12, fin.y + 5, `${salida} = ${fin.valor}`)));
  return s('svg', { class: 'circuito', viewBox: `0 0 ${ancho + 40} ${alto}`, width: ancho + 40, role: 'img', 'aria-label': `Circuito con salida ${salida} = ${fin.valor}` }, cables, piezas);
}
