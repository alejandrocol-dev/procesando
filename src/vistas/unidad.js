// Página de un TP: sus lecciones en orden, lo que pide la cátedra y dónde se practica cada problema.

import { h } from '../nucleo/dom.js';
import { UNIDADES, tramoDe, claveDe } from '../temario/temario.js';
import { estacionPlano } from './estacion.js';
import * as avance from '../nucleo/progreso.js';

export function vistaUnidad(u) {
  const tramo = tramoDe(u.n);
  const claves = u.lecciones.map((l) => claveDe(u.n, l.id));
  const vistas = claves.filter(avance.vista).length;
  const proxima = u.lecciones.find((l) => !avance.vista(claveDe(u.n, l.id))) ?? u.lecciones[0];
  const anterior = UNIDADES.find((x) => x.n === u.n - 1);
  const siguiente = UNIDADES.find((x) => x.n === u.n + 1);
  const tituloLeccion = (id) => u.lecciones.find((l) => l.id === id)?.titulo;

  return [
    h('header', { class: 'unidad-cabeza' },
      h('p', { class: 'antetitulo' }, `Tramo ${tramo.numero} · ${tramo.titulo}`),
      h('p', { class: 'unidad-numero', 'aria-hidden': 'true' }, `TP ${u.n}`),
      h('h1', {}, h('span', { class: 'sr-only' }, `TP ${u.n}: `), u.titulo),
      h('p', { class: 'bajada' }, u.detalle),
      u.lecciones.length
        ? h('div', { class: 'unidad-acciones' },
          h('a', { class: 'boton grande', href: `#/tp/${u.n}/${proxima.id}` }, vistas === 0 ? 'Empezar la primera lección' : vistas === claves.length ? 'Repasar desde el principio' : `Seguir: ${proxima.titulo}`),
          h('p', { class: 'unidad-avance' }, `${vistas} de ${claves.length} lecciones vistas`))
        : null),

    h('section', { class: 'unidad-seccion', 'aria-labelledby': 'u-lecciones' },
      h('h2', { id: 'u-lecciones', class: 'rotulo' }, 'Las lecciones, en orden'),
      u.lecciones.length
        ? h('ol', { class: 'lecciones-lista' }, u.lecciones.map((l, i) => {
          const clave = claveDe(u.n, l.id);
          const notas = avance.aciertos(clave);
          return h('li', {}, h('a', { class: `leccion-tarjeta${avance.vista(clave) ? ' vista' : ''}`, href: `#/tp/${u.n}/${l.id}` },
            h('span', { class: 'leccion-tarjeta-numero' }, String(i + 1).padStart(2, '0')),
            h('span', { class: 'leccion-tarjeta-texto' },
              h('span', { class: 'leccion-tarjeta-titulo' }, l.titulo),
              h('span', { class: 'leccion-tarjeta-resumen' }, l.resumen)),
            h('span', { class: 'leccion-tarjeta-estado' }, avance.vista(clave) ? (notas ? `Vista · ${notas[0]}/${notas[1]}` : 'Vista') : `${l.comprobar?.length ?? 0} preguntas`)));
        }))
        : h('p', { class: 'en-preparacion-cuerpo' }, 'Las lecciones de este TP están en preparación.')),

    u.n === 8 ? estacionPlano() : null,

    h('div', { class: 'unidad-columnas' },
      h('section', { class: 'unidad-seccion', 'aria-labelledby': 'u-objetivos' },
        h('h2', { id: 'u-objetivos', class: 'rotulo' }, `Qué pide el TP ${u.n}`),
        h('ul', { class: 'lista-objetivos' }, u.objetivos.map((o) => h('li', {}, o)))),
      h('section', { class: 'unidad-seccion', 'aria-labelledby': 'u-biblio' },
        h('h2', { id: 'u-biblio', class: 'rotulo' }, 'Bibliografía de la cátedra'),
        h('ul', { class: 'lista-biblio' }, u.bibliografia.map((b) => h('li', {}, b))))),

    h('section', { class: 'unidad-seccion', 'aria-labelledby': 'u-problemas' },
      h('h2', { id: 'u-problemas', class: 'rotulo' }, 'Los problemas del TP y dónde practicarlos'),
      h('div', { class: 'tabla-envoltura' }, h('table', { class: 'tabla' },
        h('thead', {}, h('tr', {}, ['Ejercicios', 'Qué piden', 'Lección'].map((c) => h('th', { scope: 'col' }, c)))),
        h('tbody', {}, u.problemas.map(([ej, que, id]) => h('tr', {},
          h('th', { scope: 'row' }, ej), h('td', {}, que),
          h('td', {}, tituloLeccion(id) ? h('a', { href: `#/tp/${u.n}/${id}` }, tituloLeccion(id)) : '—'))))))),

    h('nav', { class: 'navegacion-temas', 'aria-label': 'Otros trabajos prácticos' },
      anterior ? h('a', { href: `#/tp/${anterior.n}`, class: 'enlace-tema anterior' }, h('span', {}, 'TP anterior'), `TP ${anterior.n} · ${anterior.corto}`) : h('a', { href: '#/', class: 'enlace-tema anterior' }, h('span', {}, 'Volver'), 'Al recorrido'),
      siguiente ? h('a', { href: `#/tp/${siguiente.n}`, class: 'enlace-tema siguiente' }, h('span', {}, 'TP siguiente'), `TP ${siguiente.n} · ${siguiente.corto}`) : h('span')),
  ];
}
