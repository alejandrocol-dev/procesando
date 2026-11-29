// Ocho bits y sus lecturas: los mismos bits significan cosas distintas según quién los lea.

import { h } from '../nucleo/dom.js';

const CONTROL = ['NUL', 'SOH', 'STX', 'ETX', 'EOT', 'ENQ', 'ACK', 'BEL', 'BS', 'HT', 'LF', 'VT', 'FF', 'CR', 'SO', 'SI', 'DLE', 'DC1', 'DC2', 'DC3', 'DC4', 'NAK', 'SYN', 'ETB', 'CAN', 'EM', 'SUB', 'ESC', 'FS', 'GS', 'RS', 'US'];
export const ascii = (n) => {
  if (n > 127) return { texto: 'fuera de ASCII', detalle: 'ASCII usa 7 bits: llega hasta 127' };
  if (n === 127) return { texto: 'DEL', detalle: 'carácter de control' };
  if (n < 32) return { texto: CONTROL[n], detalle: 'carácter de control, no se imprime' };
  return { texto: n === 32 ? '␣ (espacio)' : `“${String.fromCharCode(n)}”`, detalle: 'carácter imprimible' };
};
export const sumaDePesos = (n) => {
  const pesos = [128, 64, 32, 16, 8, 4, 2, 1].filter((p) => n & p);
  return pesos.length ? pesos.join(' + ') : '0';
};

export function ochoBits({ inicial = 0b01000001, ejemplos = true, enlaces = true } = {}) {
  let n = inicial;
  const botones = [7, 6, 5, 4, 3, 2, 1, 0].map((pos) => h('button', {
    type: 'button', class: 'byte-bit', 'aria-label': `Bit ${pos}, peso ${2 ** pos}`,
    onclick: () => { n ^= 1 << pos; pintar(); },
  }, h('span', { class: 'byte-bit-valor' }), h('span', { class: 'byte-bit-peso', 'aria-hidden': 'true' }, String(2 ** pos))));
  const lecturas = h('dl', { class: 'byte-lecturas', 'aria-live': 'polite' });
  const tp = (texto, href) => (enlaces ? h('a', { class: 'byte-tp', href }, texto) : h('span', { class: 'byte-tp' }, texto));

  // Cada lectura tiene siempre la misma forma (valor arriba, detalle abajo, TP a la derecha),
  // así el cuadro no cambia de alto al tocar un bit.
  function fila(nombre, valor, detalle, etiqueta) {
    return h('div', { class: 'byte-lectura' }, h('dt', {}, nombre),
      h('dd', {}, h('span', { class: 'byte-valor' }, valor), h('span', { class: 'byte-detalle', title: detalle }, detalle), etiqueta));
  }

  function pintar() {
    botones.forEach((b, i) => {
      const bit = (n >> (7 - i)) & 1;
      b.setAttribute('aria-pressed', String(Boolean(bit)));
      b.querySelector('.byte-bit-valor').textContent = bit;
    });
    const alto = n >> 4;
    const bajo = n & 15;
    const c = ascii(n);
    const conSigno = n >= 128 ? n - 256 : n;
    lecturas.replaceChildren(
      fila('Sin signo', String(n), sumaDePesos(n), tp('TP 2', '#/tp/2/posicional')),
      fila('Complemento a 2', String(conSigno).replace('-', '−'), n >= 128 ? 'el bit de signo es 1: es negativo' : 'el bit de signo es 0: es positivo', tp('TP 2', '#/tp/2/complementos')),
      fila('Hexadecimal', `${n.toString(16).toUpperCase().padStart(2, '0')}₁₆`, `${alto.toString(2).padStart(4, '0')} → ${alto.toString(16).toUpperCase()}, ${bajo.toString(2).padStart(4, '0')} → ${bajo.toString(16).toUpperCase()}`, tp('TP 2', '#/tp/2/posicional')),
      fila('BCD', alto <= 9 && bajo <= 9 ? `${alto}${bajo}` : 'no es BCD', alto <= 9 && bajo <= 9 ? 'cada tétrada es un dígito decimal' : 'hay una pseudotétrada (mayor que 9)', tp('TP 2', '#/tp/2/codigos')),
      fila('ASCII', c.texto, c.detalle, tp('TP 2', '#/tp/2/codigos')),
      fila('Dirección', `celda ${n}`, 'de una memoria de 2⁸ = 256 celdas', tp('TP 1', '#/tp/1/unidades')));
  }

  const presets = [['“A”', 0b01000001], ['130', 130], ['−70', 256 - 70], ['“7”', 0x37], ['todo en 1', 255]];
  pintar();
  return h('figure', { class: 'byte' },
    h('figcaption', { class: 'byte-titulo' }, h('span', { class: 'byte-serigrafia', 'aria-hidden': 'true' }, 'U1 · 8 bits'), 'Un byte, seis lecturas. ', h('span', { class: 'byte-pista' }, 'Tocá los bits.')),
    h('div', { class: 'byte-bits', role: 'group', 'aria-label': 'Ocho bits, del 7 al 0' }, botones),
    ejemplos ? h('div', { class: 'byte-ejemplos' }, presets.map(([t, v]) => h('button', { type: 'button', class: 'chip-boton', onclick: () => { n = v; pintar(); } }, t))) : null,
    lecturas);
}
