// Portada: la materia entera. Del bit al procesador, en el orden de los trabajos prácticos.

import { h, icono, reducido } from '../nucleo/dom.js';
import { TRAMOS, unidad, claveDe } from '../temario/temario.js';
import { estacionPlano } from './estacion.js';
import * as avance from '../nucleo/progreso.js';
import { datosPortada, textoPortada, seccionEstudio, seccionMaterial } from './portada-piezas.js';

function estadoDe(u) {
  const vistas = u.lecciones.filter((l) => avance.vista(claveDe(u.n, l.id))).length;
  if (!u.lecciones.length) return { estado: 'pendiente', vistas };
  if (vistas === u.lecciones.length) return { estado: 'completa', vistas };
  return { estado: vistas ? 'empezada' : 'nueva', vistas };
}

// Cada tramo lleva el dibujo de lo que estudia: un registro de bits, una memoria con su programa,
// un procesador y un disco.
export const DIBUJO_TRAMO = {
  informacion: 'M2.5 6.5h19v11h-19zM7.25 6.5v11M12 6.5v11M16.75 6.5v11M4.9 10v4M14.4 10v4',
  programa: 'M6 3h9l3 3v15H6zM15 3v3h3M9 10h6M9 14h6M9 18h3',
  cpu: 'M7 7h10v10H7zM10 10h4v4h-4zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
  sistema: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
};

function cabezaTramo(t) {
  const us = t.unidades.map(unidad);
  const claves = us.flatMap((u) => u.lecciones.map((l) => claveDe(u.n, l.id)));
  const vistas = claves.filter((c) => avance.vista(c)).length;
  const estado = claves.length && vistas === claves.length ? 'completa' : vistas ? 'empezada' : 'nueva';
  return h('header', { class: 'tramo-cabeza', dataset: { estado } },
    h('span', { class: 'tramo-sello', 'aria-hidden': 'true' }, icono(DIBUJO_TRAMO[t.id]), h('span', { class: 'tramo-sello-n' }, t.numero)),
    h('div', {},
      h('p', { class: 'tramo-rotulo' },
        h('span', {}, `Tramo ${t.numero} de ${TRAMOS.length}`),
        h('span', {}, `TP ${us[0].n} a ${us.at(-1).n}`),
        h('span', { class: 'tramo-pips', 'aria-hidden': 'true' }, us.map((u) => h('i', { dataset: { estado: estadoDe(u).estado } }))),
        claves.length ? h('span', { class: 'tramo-cuenta' }, `${vistas}/${claves.length}`) : null),
      h('h3', { id: `tramo-${t.id}` }, h('span', { class: 'sr-only' }, `Tramo ${t.numero}: `), t.titulo),
      h('p', { class: 'tramo-bajada' }, t.bajada)));
}

function filaTp(u) {
  const { estado, vistas } = estadoDe(u);
  const avanceTexto = u.lecciones.length ? `${u.lecciones.length} lecciones${vistas ? ` · ${vistas} vistas` : ''}` : 'En preparación';
  return h('li', { class: 'tp-fila', dataset: { estado } },
    h('span', { class: 'tp-via', 'aria-hidden': 'true' }),
    h('a', { class: 'tp', href: `#/tp/${u.n}` },
      h('span', { class: 'tp-numero' }, h('small', {}, 'TP'), String(u.n).padStart(2, '0')),
      h('span', { class: 'tp-texto' },
        h('span', { class: 'tp-titulo' }, u.titulo),
        h('span', { class: 'tp-detalle' }, u.detalle),
        h('span', { class: 'tp-avance' },
          u.lecciones.length ? h('span', { class: 'tp-segmentos', 'aria-hidden': 'true' }, u.lecciones.map((l) => h('i', { class: avance.vista(claveDe(u.n, l.id)) ? 'si' : '' }))) : null,
          avanceTexto, estado === 'completa' ? h('span', { class: 'sr-only' }, ' (completo)') : null))),
    u.lecciones.length ? h('ol', { class: 'tp-lecciones', 'aria-label': `Lecciones del TP ${u.n}` }, u.lecciones.map((l) => {
      const clave = claveDe(u.n, l.id);
      return h('li', {}, h('a', { href: `#/tp/${u.n}/${l.id}`, class: avance.vista(clave) ? 'vista' : '' },
        h('span', { class: `marca-vista${avance.vista(clave) ? ' si' : ''}`, 'aria-hidden': 'true' }), l.titulo));
    })) : null);
}

// La vitrina (con las demos y el plano que usan) se baja después de pintar el hero. Mientras tanto queda su marco vacío,
// del mismo tamaño, así que nada se corre cuando llega.
function escenario() {
  const caja = h('div', { class: 'ini-escenario' }, h('div', { class: 'vitrina vitrina-espera', 'aria-hidden': 'true' }));
  import('../vitrina/vitrina.js').then(({ vitrina }) => { if (caja.isConnected) caja.replaceChildren(vitrina()); });
  return caja;
}

export function vistaInicio() {
  return [
    h('section', { class: 'portada' },
      textoPortada(datosPortada()),
      escenario(),
      h('button', {
        type: 'button', class: 'portada-bajar',
        onclick: () => document.getElementById('recorrido')?.scrollIntoView({ behavior: reducido() ? 'auto' : 'smooth', block: 'start' }),
      }, 'El recorrido, TP por TP', h('span', { 'aria-hidden': 'true' }, '↓'))),

    h('section', { class: 'recorrido', id: 'recorrido', 'aria-labelledby': 'recorrido-titulo' },
      h('h2', { id: 'recorrido-titulo', class: 'rotulo' }, 'El recorrido: 11 trabajos prácticos en cuatro tramos'),
      h('p', { class: 'bajada-chica recorrido-bajada' }, 'Cada TP se apoya en los anteriores: con los bits del TP 2 se arman las compuertas del TP 3, con ellas los circuitos del TP 6 y con esos circuitos, la CPU del TP 8. Conviene ir en orden; si ya sabés un tema, saltealo.'),
      TRAMOS.map((t) => h('section', { class: 'tramo', 'aria-labelledby': `tramo-${t.id}`, dataset: { tramo: t.id } },
        cabezaTramo(t),
        h('ol', { class: 'tps' }, t.unidades.map(unidad).map(filaTp)),
        t.llegada ? estacionPlano({ compacta: true }) : null))),

    seccionEstudio(),
    seccionMaterial(),
  ];
}
