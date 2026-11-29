// La llegada del tramo III: el plano de ARCH-32, con un dato que recorre un esquema mínimo.

import { h, s, texto } from '../nucleo/dom.js';

const RUTA = 'M70,92 H118 M178,92 H222 M282,80 H318 M378,92 H398 V22 H150 V62';

function miniPlano() {
  const caja = (x, y, w, alto, rotulo, clase) => s('g', { class: `mini-bloque ${clase}` },
    s('rect', { x, y, width: w, height: alto, rx: 3 }), texto(x + w / 2, y + alto / 2 + 5, rotulo, { 'text-anchor': 'middle' }));
  const viajero = s('circle', { class: 'mini-dato', r: 7 }, s('animateMotion', { dur: '4.5s', repeatCount: 'indefinite', path: RUTA }));
  return s('svg', { class: 'mini-plano', viewBox: '0 0 420 200', role: 'img', 'aria-label': 'Esquema simplificado: PC, banco de registros, ALU y memoria, con el dato volviendo al banco.' },
    s('path', { class: 'mini-cable', d: RUTA }),
    s('path', { class: 'mini-control', d: 'M210,170 V120 M300,170 V112 M150,170 V122' }),
    caja(12, 70, 58, 44, 'PC', 'm-pc'), caja(118, 62, 60, 60, 'Banco', 'm-banco'), caja(222, 62, 60, 60, 'ALU', 'm-alu'), caja(318, 62, 60, 60, 'Mem', 'm-mem'),
    caja(110, 160, 220, 32, 'Unidad de Control', 'm-uc'), viajero);
}

export function estacionPlano({ compacta = false } = {}) {
  return h('section', { class: `estacion${compacta ? ' compacta' : ''}`, 'aria-labelledby': 'estacion-titulo' },
    h('div', { class: 'estacion-texto' },
      h('p', { class: 'estacion-antetitulo' }, 'Laboratorio · el plano completo del TP 8'),
      h('h2', { id: 'estacion-titulo' }, 'Seguí el dato'),
      h('p', {}, 'El camino de datos de ARCH-32, nivel 3, para tocar: elegí una instrucción y mirá cada cable con su valor, de la búsqueda a la escritura. Antes de cada decisión, el plano te pregunta.'),
      h('div', { class: 'estacion-acciones' },
        h('a', { class: 'boton', href: '#/plano/explorar' }, 'Explorar el plano'),
        h('a', { class: 'boton secundario', href: '#/plano/ldw' }, 'Recorrer LDW'),
        h('a', { class: 'boton secundario', href: '#/plano/desafiar' }, 'Desafiarme'))),
    h('div', { class: 'estacion-plano' }, miniPlano(),
      h('ol', { class: 'mini-fases', 'aria-label': 'Fases del ciclo de instrucción' }, ['IF', 'ID', 'EX', 'MEM', 'WB'].map((f, i) => h('li', { style: `--i:${i}` }, f)))));
}
