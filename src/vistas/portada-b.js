// Propuesta B de la portada (#/portada-b): la misma guía contada como un viaje de escala,
// del bit al sistema. Vive aparte de la portada para poder compararlas; reutiliza la vitrina,
// el temario, la estación del plano y el avance guardado.

import { h, s, icono, reducido } from '../nucleo/dom.js';
import { TRAMOS, UNIDADES, LECCIONES, unidad, claveDe } from '../temario/temario.js';
import { vitrina } from '../vitrina/vitrina.js';
import { estacionPlano } from './estacion.js';
import { DIBUJO_TRAMO } from './inicio.js';
import * as avance from '../nucleo/progreso.js';
import { clavesDe, cuenta, estadoDe, rangoTp, dos, datosPortada, textoPortada, seccionEstudio } from './portada-piezas.js';

// Una oblea de silicio vista desde arriba: la grilla de dados, el borde plano y algunos dados encendidos.
function oblea(clase = '') {
  const C = 200;
  const R = 190;
  const L = 20;
  const plano = C + R - 16;
  let dados = '';
  const luces = [];
  let i = 0;
  for (let y = C - R; y < C + R; y += L) {
    for (let x = C - R; x < C + R; x += L) {
      const lejos = Math.max(...[[x, y], [x + L, y], [x, y + L], [x + L, y + L]].map(([px, py]) => Math.hypot(px - C, py - C)));
      if (lejos > R - 5 || y + L > plano - 4) continue;
      dados += `M${x + 1.5} ${y + 1.5}h${L - 3}v${L - 3}h${3 - L}z`;
      if ((i * 7919) % 17 === 3) luces.push(s('rect', { class: 'pb-oblea-luz', x: x + 1.5, y: y + 1.5, width: L - 3, height: L - 3, rx: 1.5, style: `--d:${(i * 13) % 9}` }));
      i += 1;
    }
  }
  const media = Math.sqrt(R ** 2 - (plano - C) ** 2);
  const borde = `M${C - media} ${plano}A${R} ${R} 0 1 1 ${C + media} ${plano}Z`;
  return s('svg', { class: `pb-oblea ${clase}`.trim(), viewBox: '0 0 400 400', 'aria-hidden': 'true', focusable: 'false' },
    s('path', { class: 'pb-oblea-borde', d: borde }),
    s('path', { class: 'pb-oblea-iris', d: borde }),
    s('path', { class: 'pb-oblea-dados', d: dados }),
    ...luces);
}

function portada(datos) {
  return h('section', { class: 'pb-portada' },
    textoPortada(datos),
    h('div', { class: 'pb-escenario' }, oblea(), vitrina()));
}

function tarjetaTp(u) {
  const c = cuenta(u.lecciones.map((l) => claveDe(u.n, l.id)));
  const estado = estadoDe(c);
  const rotulo = { pendiente: 'En preparación', completa: 'Completo', empezada: `${c.vistas} de ${c.total}`, nueva: `${c.total} ${c.total === 1 ? 'lección' : 'lecciones'}` }[estado];
  return h('li', { class: 'pb-tp', dataset: { estado } },
    h('p', { class: 'pb-tp-cabeza' }, h('span', { class: 'pb-tp-n' }, h('small', {}, 'TP'), dos(u.n)), h('span', { class: 'pb-tp-estado' }, rotulo)),
    h('h4', { class: 'pb-tp-titulo' }, h('a', { href: `#/tp/${u.n}` }, u.titulo)),
    h('p', { class: 'pb-tp-detalle' }, u.detalle),
    u.lecciones.length ? h('ol', { class: 'pb-tp-lecciones', 'aria-label': `Lecciones del TP ${u.n}` }, u.lecciones.map((l) => {
      const vista = avance.vista(claveDe(u.n, l.id));
      return h('li', {}, h('a', { href: `#/tp/${u.n}/${l.id}`, class: vista ? 'pb-leida' : '' },
        h('span', { class: `marca-vista${vista ? ' si' : ''}`, 'aria-hidden': 'true' }), l.titulo, vista ? h('span', { class: 'sr-only' }, ' (vista)') : null));
    })) : null,
    u.lecciones.length ? h('span', { class: 'pb-tp-segmentos', 'aria-hidden': 'true' }, u.lecciones.map((l) => h('i', { class: avance.vista(claveDe(u.n, l.id)) ? 'si' : '' }))) : null);
}

function capa(t) {
  const c = cuenta(clavesDe(t.unidades));
  const p = c.total ? Math.round((100 * c.vistas) / c.total) : 0;
  const suyas = LECCIONES.filter((l) => t.unidades.includes(l.unidad.n));
  const ir = suyas.find((l) => !avance.vista(l.clave)) ?? suyas[0];
  return h('section', { class: 'pb-capa pb-revelar', dataset: { estado: estadoDe(c) }, 'aria-labelledby': `pb-tramo-${t.id}` },
    h('div', { class: 'pb-capa-cabeza' },
      h('span', { class: 'pb-sello', 'aria-hidden': 'true' }, icono(DIBUJO_TRAMO[t.id]), h('b', {}, t.numero)),
      h('p', { class: 'pb-capa-n' }, `Tramo ${t.numero} de ${TRAMOS.length} · ${rangoTp(t.unidades)}`),
      h('h3', { id: `pb-tramo-${t.id}` }, t.titulo),
      h('p', { class: 'pb-capa-bajada' }, t.bajada),
      h('p', { class: 'pb-capa-avance', style: `--p:${p}` }, h('span', { class: 'pb-barra', 'aria-hidden': 'true' }), `${c.vistas} de ${c.total} lecciones`),
      ir ? h('a', { class: 'pb-capa-ir', href: ir.href }, c.vistas === c.total && c.total ? 'Repasar el tramo' : c.vistas ? 'Seguir el tramo' : 'Empezar el tramo', h('span', { 'aria-hidden': 'true' }, '→')) : null),
    h('ol', { class: 'pb-tps' }, t.unidades.map(unidad).map(tarjetaTp)));
}

function cabezaSeccion(numero, ojo, id, titulo, bajada, extra = null) {
  return h('header', { class: 'pb-seccion-cabeza pb-revelar' },
    h('div', {}, h('p', { class: 'ini-ojo' }, h('span', {}, numero), ojo), h('h2', { id }, titulo), h('p', { class: 'pb-seccion-bajada' }, bajada)),
    extra);
}

export function montarPortadaB(raiz) {
  const datos = datosPortada();
  const numero = (n, texto) => h('li', {}, h('strong', {}, String(n)), h('span', {}, texto));

  raiz.classList.add('portada-b');
  if (!reducido()) raiz.classList.add('animada');
  raiz.replaceChildren(
    portada(datos),

    h('section', { class: 'pb-seccion', id: 'recorrido', 'aria-labelledby': 'pb-recorrido-titulo' },
      cabezaSeccion('01', 'El recorrido', 'pb-recorrido-titulo', 'Cuatro tramos, del bit al sistema',
        'Cada TP se apoya en el anterior: con los bits se arman compuertas, con las compuertas circuitos y con los circuitos, la CPU. Conviene ir en orden; si ya sabés un tema, saltealo.',
        h('ul', { class: 'pb-numeros', 'aria-label': 'La guía en números' },
          numero(UNIDADES.length, 'trabajos prácticos'), numero(datos.total, 'lecciones'), numero(datos.preguntas, 'preguntas'))),
      h('div', { class: 'pb-capas' }, TRAMOS.map((t) => [capa(t), t.llegada ? h('div', { class: 'pb-llegada pb-revelar' }, estacionPlano()) : null]))),

    seccionEstudio('02'),

    h('section', { class: 'pb-cierre pb-revelar', 'aria-labelledby': 'pb-cierre-titulo' },
      oblea('pb-oblea-cierre'),
      h('p', { class: 'ini-ojo' }, h('span', {}, '03'), datos.vistas ? 'Tu recorrido' : 'Primer paso'),
      h('h2', { id: 'pb-cierre-titulo' }, 'Todo empieza con un 0 y un 1.'),
      h('p', { class: 'pb-seccion-bajada' }, datos.vistas
        ? `Llevás ${datos.vistas} de ${datos.total} lecciones. La que sigue es «${datos.seguir.titulo}», del TP ${datos.seguir.unidad.n}.`
        : 'La primera lección cuenta qué es una computadora y cómo se organiza por adentro. Son diez minutos.'),
      h('div', { class: 'ini-acciones' },
        h('a', { class: 'boton grande', href: datos.seguir.href }, datos.vistas ? 'Seguir donde dejaste' : 'Empezar por el TP 1', h('span', { class: 'flecha', 'aria-hidden': 'true' }, '→')),
        h('a', { class: 'boton secundario grande', href: '#/plano' }, 'Abrir el plano'))),

    h('a', { class: 'pb-comparar oculta', href: '#/' }, h('span', {}, 'Propuesta B'), 'Ver la portada actual'));

  // Las secciones aparecen al llegar a ellas (sin movimiento reducido).
  const observador = new IntersectionObserver((entradas) => entradas.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visto');
    observador.unobserve(e.target);
  }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  raiz.querySelectorAll('.pb-revelar').forEach((el) => observador.observe(el));

  // La pastilla para comparar aparece al dejar la primera pantalla, para no tapar nada en ella.
  const comparar = raiz.querySelector('.pb-comparar');
  const vigia = new IntersectionObserver(([e]) => comparar.classList.toggle('oculta', e.intersectionRatio > 0.35), { threshold: [0, 0.35, 1] });
  vigia.observe(raiz.querySelector('.pb-portada'));

  // Las tarjetas de TP se iluminan donde está el puntero.
  raiz.addEventListener('pointermove', (e) => {
    const t = e.target.closest?.('.pb-tp');
    if (!t) return;
    const r = t.getBoundingClientRect();
    t.style.setProperty('--x', `${e.clientX - r.left}px`);
    t.style.setProperty('--y', `${e.clientY - r.top}px`);
  }, { passive: true });

  return { destruir: () => { observador.disconnect(); vigia.disconnect(); } };
}
