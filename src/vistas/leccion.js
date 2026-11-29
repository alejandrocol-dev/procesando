// Una lección: de dónde viene, qué vas a poder hacer, la teoría con sus gráficos y la comprobación.

import { h, reducido } from '../nucleo/dom.js';
import { LECCIONES, leccionPorClave, tramoDe } from '../temario/temario.js';
import * as avance from '../nucleo/progreso.js';

const LETRAS = 'abcd';

function comprobacion(l) {
  const preguntas = l.comprobar ?? [];
  const resultado = h('p', { class: 'comprobar-resultado', 'aria-live': 'polite' });
  let respondidas = 0;
  let bien = 0;
  const lista = h('ol', { class: 'comprobar-lista' });

  const armar = () => {
    respondidas = 0; bien = 0; resultado.textContent = '';
    lista.replaceChildren(...preguntas.map((q, i) => {
      const devolucion = h('p', { class: 'comprobar-devolucion', 'aria-live': 'polite' });
      const opciones = q.o.map((texto, j) => h('button', {
        type: 'button', class: 'opcion',
        onclick: (e) => {
          const acierto = j === q.c;
          opciones.forEach((b, k) => { b.disabled = true; if (k === q.c) b.classList.add('correcta'); });
          if (!acierto) e.currentTarget.classList.add('incorrecta');
          devolucion.replaceChildren(h('strong', {}, acierto ? 'Bien. ' : 'No. '), q.e);
          devolucion.className = `comprobar-devolucion ${acierto ? 'ok' : 'mal'}`;
          respondidas += 1; if (acierto) bien += 1;
          if (respondidas === preguntas.length) {
            avance.registrarAciertos(l.clave, bien, preguntas.length);
            avance.marcarVista(l.clave);
            resultado.replaceChildren(h('strong', {}, `${bien} de ${preguntas.length}. `),
              bien === preguntas.length ? 'Listo para seguir.' : 'Repasá las explicaciones y, si querés, volvé a intentar.',
              ' ', h('button', { type: 'button', class: 'boton-texto', onclick: armar }, 'Volver a intentar'));
          }
        },
      }, h('span', { class: 'opcion-letra', 'aria-hidden': 'true' }, LETRAS[j]), h('span', {}, texto)));
      return h('li', { class: 'comprobar-pregunta' }, h('p', { class: 'comprobar-texto' }, h('span', { class: 'sr-only' }, `Pregunta ${i + 1}: `), q.p),
        h('div', { class: 'opciones', role: 'group', 'aria-label': `Opciones de la pregunta ${i + 1}` }, opciones), devolucion);
    }));
  };
  armar();
  const previo = avance.aciertos(l.clave);
  return h('section', { class: 'comprobar', id: 's-comprobar', 'aria-labelledby': 't-comprobar' },
    h('h2', { id: 't-comprobar' }, 'Comprobá lo que viste'),
    h('p', { class: 'bajada-chica' }, 'Respondé antes de seguir: cada pregunta se corrige al instante.',
      previo ? ` La última vez: ${previo[0]} de ${previo[1]}.` : ''),
    lista, resultado);
}

function riel(cuerpo) {
  const secciones = [...cuerpo.querySelectorAll(':scope > section')];
  const enlaces = secciones.map((sec) => {
    const titulo = sec.querySelector('h2');
    return h('li', {}, h('a', {
      href: `#${sec.id}`, dataset: { para: sec.id },
      onclick: (e) => { e.preventDefault(); sec.scrollIntoView({ behavior: reducido() ? 'auto' : 'smooth', block: 'start' }); titulo.setAttribute('tabindex', '-1'); titulo.focus({ preventScroll: true }); },
    }, titulo.textContent));
  });
  const nav = h('nav', { class: 'riel', 'aria-label': 'En esta lección' }, h('p', {}, 'En esta lección'), h('ol', {}, enlaces));
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => {
      if (!en.isIntersecting) return;
      nav.querySelectorAll('a').forEach((a) => a.classList.toggle('activa', a.dataset.para === en.target.id));
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  secciones.forEach((sec) => observador.observe(sec));
  return { nav, destruir: () => observador.disconnect() };
}

const enlaceLeccion = (l, rotulo, clase) => (l
  ? h('a', { href: l.href, class: `enlace-tema ${clase}` }, h('span', {}, rotulo), `TP ${l.unidad.n} · ${l.titulo}`)
  : h('span'));

export function montarLeccion(raiz, l) {
  const u = l.unidad;
  const tramo = tramoDe(u.n);
  const anterior = LECCIONES[l.global - 2];
  const siguiente = LECCIONES[l.global];
  const previas = (l.previas ?? []).map(leccionPorClave).filter(Boolean);
  avance.registrarVisita(l.clave);

  const cuerpo = h('div', { class: 'leccion-cuerpo' }, l.contenido(), l.comprobar?.length ? comprobacion(l) : null);
  // El «§ 01» de cada sección va escrito en el título: con content-visibility, un contador de CSS se reiniciaría en cada sección.
  cuerpo.querySelectorAll('.leccion-seccion > h2').forEach((t, i) => { t.dataset.n = String(i + 1).padStart(2, '0'); });
  const { nav, destruir: destruirRiel } = riel(cuerpo);
  const fin = h('nav', { class: 'navegacion-temas', 'aria-label': 'Otras lecciones' },
    enlaceLeccion(anterior, 'Anterior', 'anterior'), enlaceLeccion(siguiente, 'Siguiente', 'siguiente'));

  raiz.append(
    h('header', { class: 'leccion-cabeza' },
      h('p', { class: 'migas' },
        h('a', { class: 'migas-tp', href: `#/tp/${u.n}` }, `TP ${u.n}`),
        h('a', { href: `#/tp/${u.n}` }, u.corto),
        h('span', { class: 'migas-tramo' }, `Tramo ${tramo.numero} · ${tramo.titulo}`)),
      h('h1', {}, l.titulo),
      h('p', { class: 'leccion-meta' }, `Lección ${l.enUnidad} de ${u.lecciones.length} del TP ${u.n} · ${l.global} de ${LECCIONES.length} de la materia`),
      h('p', { class: 'bajada' }, l.resumen),
      h('div', { class: 'leccion-antes' },
        h('div', { class: 'leccion-objetivos' }, h('p', {}, 'Al terminar vas a poder'), h('ul', {}, l.objetivos.map((o) => h('li', {}, o)))),
        previas.length ? h('div', { class: 'leccion-previas' }, h('p', {}, 'Te conviene haber visto'),
          h('ul', {}, previas.map((p) => h('li', {}, h('a', { href: p.href }, h('span', { class: `marca-vista${avance.vista(p.clave) ? ' si' : ''}`, 'aria-hidden': 'true' }), `TP ${p.unidad.n} · ${p.titulo}`))))) : null)),
    h('div', { class: 'leccion' }, cuerpo, nav),
    fin);

  // Llegar al final de la lección la marca como vista.
  const alFinal = new IntersectionObserver((entradas) => {
    if (entradas.some((e) => e.isIntersecting)) { avance.marcarVista(l.clave); alFinal.disconnect(); }
  });
  alFinal.observe(fin);
  return { destruir: () => { destruirRiel(); alFinal.disconnect(); } };
}
