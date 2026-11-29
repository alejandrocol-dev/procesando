// Piezas de la portada que comparten la portada y la propuesta B: el texto del hero
// (con el bit que se voltea, la tarjeta para seguir y la escala de la materia) y «Cómo se estudia acá».

import { h, icono } from '../nucleo/dom.js';
import { LECCIONES, unidad, claveDe, leccionPorClave, tramoDe } from '../temario/temario.js';
import * as avance from '../nucleo/progreso.js';

// La escala de la materia: cada nivel se arma con el anterior.
export const ESCALA = [
  { nombre: 'Bit', tps: [1, 2], dibujo: 'M5 7.5L7.5 5v14M5 19h5M15.5 5a3 3 0 0 1 3 3v8a3 3 0 0 1-6 0V8a3 3 0 0 1 3-3z' },
  { nombre: 'Compuerta', tps: [3], dibujo: 'M6 5h6a7 7 0 0 1 0 14H6zM2 9h4M2 15h4M19 12h3' },
  { nombre: 'Programa', tps: [4, 5], dibujo: 'M6 3h9l3 3v15H6zM15 3v3h3M9 10h6M9 14h6M9 18h3' },
  { nombre: 'Circuito', tps: [6, 7], dibujo: 'M2 17h4V7h5v10h5V7h6' },
  { nombre: 'CPU', tps: [8], dibujo: 'M7 7h10v10H7zM10 10h4v4h-4zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4' },
  { nombre: 'Sistema', tps: [9, 10, 11], dibujo: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3' },
];

const PASOS = [
  { titulo: 'Una lección, una idea', texto: 'Cada lección dice qué vas a poder hacer al terminarla y qué conviene haber visto antes. Se lee en diez o quince minutos.' },
  { titulo: 'Tocá antes de memorizar', texto: 'Los gráficos responden: cambiá un bit, una entrada o una dirección y mirá qué pasa. Probá con estos cuatro.' },
  { titulo: 'Comprobá y seguí', texto: 'Cada lección cierra con preguntas que se corrigen al instante, y cada TP dice qué lección cubre cada problema.' },
];

export const clavesDe = (ns) => ns.map(unidad).flatMap((u) => u.lecciones.map((l) => claveDe(u.n, l.id)));
export const cuenta = (claves) => ({ vistas: claves.filter((c) => avance.vista(c)).length, total: claves.length });
export const estadoDe = ({ vistas, total }) => (!total ? 'pendiente' : vistas === total ? 'completa' : vistas ? 'empezada' : 'nueva');
export const rangoTp = (ns) => (ns.length > 1 ? `TP ${ns[0]}–${ns.at(-1)}` : `TP ${ns[0]}`);
export const dos = (n) => String(n).padStart(2, '0');

// Lo que la portada necesita saber del avance: cuántas viste y cuál te toca.
export function datosPortada() {
  const ultima = leccionPorClave(avance.ultima());
  const vistas = LECCIONES.filter((l) => avance.vista(l.clave)).length;
  const proxima = LECCIONES.find((l) => !avance.vista(l.clave)) ?? LECCIONES[0];
  return {
    vistas, total: LECCIONES.length,
    seguir: ultima && !avance.vista(ultima.clave) ? ultima : proxima,
    preguntas: LECCIONES.reduce((a, l) => a + (l.comprobar?.length ?? 0), 0),
  };
}

function tarjetaSeguir({ seguir, vistas, total }) {
  const p = Math.round((100 * vistas) / total);
  return h('a', { class: 'ini-seguir', href: seguir.href, style: `--p:${p}` },
    h('span', { class: 'ini-anillo', 'aria-hidden': 'true' }, h('b', {}, `${p}%`)),
    h('span', { class: 'ini-seguir-texto' },
      h('span', { class: 'ini-seguir-rotulo' }, vistas ? 'Seguí donde dejaste' : 'Empezá por acá'),
      h('span', { class: 'ini-seguir-titulo' }, seguir.titulo),
      h('span', { class: 'ini-seguir-detalle' }, `TP ${seguir.unidad.n} · ${seguir.unidad.corto}`)),
    h('span', { class: 'ini-seguir-flecha', 'aria-hidden': 'true' }, '→'));
}

function escala(seguir) {
  const aqui = Math.max(0, ESCALA.findIndex((e) => e.tps.includes(seguir.unidad.n)));
  return h('nav', { class: 'ini-escala', 'aria-label': 'La escala de la materia, del bit al sistema' },
    h('p', { class: 'ini-escala-rotulo' }, 'Del bit al sistema', h('span', {}, ` · estás en ${ESCALA[aqui].nombre}`)),
    h('ol', { style: `--hasta:${aqui}` }, h('li', { class: 'ini-escala-viaje', 'aria-hidden': 'true' }, h('i')), ESCALA.map((e, i) => {
      const estado = i === aqui ? 'aqui' : estadoDe(cuenta(clavesDe(e.tps)));
      return h('li', { style: `--i:${i}`, dataset: { estado, tramo: tramoDe(e.tps[0]).id } }, h('a', { href: `#/tp/${e.tps[0]}`, 'aria-current': i === aqui ? 'step' : null },
        h('span', { class: 'ini-escala-nodo' }, icono(e.dibujo)),
        h('span', { class: 'ini-escala-nombre' }, e.nombre),
        h('span', { class: 'ini-escala-tp' }, rangoTp(e.tps))));
    })));
}

// La columna de texto del hero: entra escalonada, pieza por pieza.
export function textoPortada(datos) {
  const piezas = [
    h('h1', { class: 'ini-titulo' },
      h('span', { class: 'ini-linea' }, 'Del bit', h('span', { class: 'ini-bit', 'aria-hidden': 'true' }, h('span', {}, '0'), h('span', {}, '1'))),
      ' ', h('span', { class: 'ini-linea ini-acento' }, 'al procesador.')),
    h('p', { class: 'ini-bajada' }, 'Once trabajos prácticos en el orden de la cátedra: empezás contando bits y terminás siguiendo un dato por adentro de ARCH-32. Teoría corta, gráficos para tocar y preguntas que se corrigen solas.'),
    h('div', { class: 'ini-acciones' },
      tarjetaSeguir(datos),
      h('a', { class: 'boton secundario grande ini-plano', href: '#/plano' }, icono(ESCALA[4].dibujo), 'Plano de ARCH-32')),
    escala(datos.seguir),
  ];
  piezas.forEach((el, i) => el.style.setProperty('--i', i));
  return h('div', { class: 'ini-texto' }, piezas);
}

// Las figuritas de «Cómo se estudia»: una hoja, cuatro bits que se pueden tocar y una pregunta corregida.
function figura(i) {
  if (i === 0) {
    return h('span', { class: 'ini-fig ini-fig-hoja', 'aria-hidden': 'true' },
      h('b', {}, 'TP 02 · 12 min'), h('i', { class: 'ini-fig-larga' }), h('i'), h('i', { class: 'ini-fig-clave' }), h('i', { class: 'ini-fig-corta' }));
  }
  if (i === 1) {
    let n = 0b1011;
    const decimal = h('output', { class: 'ini-fig-decimal' });
    const bits = [3, 2, 1, 0].map((pos) => h('button', {
      type: 'button', class: 'ini-fig-bit', 'aria-label': `Bit de peso ${2 ** pos}`,
      onclick: () => { n ^= 1 << pos; pintar(); },
    }));
    const pintar = () => {
      bits.forEach((b, j) => { const v = (n >> (3 - j)) & 1; b.textContent = String(v); b.setAttribute('aria-pressed', String(Boolean(v))); });
      decimal.textContent = `= ${n}`;
    };
    pintar();
    return h('span', { class: 'ini-fig ini-fig-bits' }, h('span', { class: 'ini-fig-fila' }, bits), decimal);
  }
  return h('span', { class: 'ini-fig ini-fig-test', 'aria-hidden': 'true' },
    h('b', {}, '¿Cuánto vale 1011₂?'), h('span', { class: 'ini-fig-mal' }, '13'), h('span', { class: 'ini-fig-bien' }, '11'), h('em', {}, '3/3'));
}

// El material que comparten quienes colaboran con la guía. Para sumar algo, agregá { titulo, detalle, href } a la lista que corresponda;
// mientras una lista esté vacía, su casilla avisa que se va a mostrar acá.
const MATERIAL = [
  { id: 'resumenes', titulo: 'Resúmenes', texto: 'Síntesis de cada TP para repasar antes del parcial.', dibujo: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 15h5M10 18h3', items: [] },
  { id: 'archivos', titulo: 'Archivos', texto: 'Guías, enunciados y apuntes para descargar.', dibujo: 'M3 6h6l2 2h10v11H3zM12 11v5M9.5 13.5 12 16l2.5-2.5', items: [] },
  { id: 'adicional', titulo: 'Material adicional', texto: 'Lecturas, videos y enlaces que valga la pena sumar.', dibujo: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', items: [] },
];

export function seccionMaterial(numero = '03') {
  return h('section', { class: 'ini-estudio ini-material', id: 'material', 'aria-labelledby': 'ini-material-titulo' },
    h('header', { class: 'ini-estudio-cabeza' },
      h('p', { class: 'ini-ojo' }, h('span', {}, numero), 'Material compartido'),
      h('h2', { id: 'ini-material-titulo' }, 'Resúmenes, archivos y material adicional'),
      h('p', { class: 'ini-estudio-bajada' }, 'Material que suman quienes colaboran con la guía. Cuando alguien aporte algo, se va a mostrar acá.')),
    h('ul', { class: 'ini-pasos ini-materiales' }, MATERIAL.map((m) => h('li', { class: 'ini-paso ini-material-caja', dataset: { material: m.id } },
      h('h3', {}, icono(m.dibujo), m.titulo),
      h('p', {}, m.texto),
      m.items.length
        ? h('ul', { class: 'ini-material-lista' }, m.items.map((it) => h('li', {}, h('a', { href: it.href, target: '_blank', rel: 'noopener' }, h('b', {}, it.titulo), it.detalle ? h('small', {}, it.detalle) : null))))
        : h('p', { class: 'ini-material-vacio' }, h('b', {}, 'Todavía no hay nada cargado'), 'Cuando haya, aparece acá.')))));
}

export function seccionEstudio(numero = '02') {
  return h('section', { class: 'ini-estudio', 'aria-labelledby': 'ini-estudio-titulo' },
    h('header', { class: 'ini-estudio-cabeza' },
      h('p', { class: 'ini-ojo' }, h('span', {}, numero), 'Cómo se estudia acá'),
      h('h2', { id: 'ini-estudio-titulo' }, 'Leer poco, tocar mucho, comprobar siempre'),
      h('p', { class: 'ini-estudio-bajada' }, 'La guía no reemplaza la bibliografía: la ordena y la vuelve tocable. Así se aprovecha mejor.')),
    h('ol', { class: 'ini-pasos' }, PASOS.map((p, i) => h('li', { class: 'ini-paso' },
      figura(i), h('h3', {}, h('small', {}, dos(i + 1)), p.titulo), h('p', {}, p.texto)))));
}
