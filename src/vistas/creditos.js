// Los créditos de la guía: quién la hizo, qué es y de dónde salió el material, y el enlace al resto de las guías.
// Van en el pie del sitio (index.html, en HTML suelto) y al final de «Machete y notas»: las dos copias
// tienen la misma estructura y las mismas clases, así que se estilan una sola vez (.creditos en sitio.css).

import { h } from '../nucleo/dom.js';

export const AUTOR = { nombre: 'Aledv', usuario: 'alejandrocol-dev', foto: 'https://avatars.githubusercontent.com/u/270470325?s=96&v=4' };
export const HUB = 'https://utn-ando.github.io/';

export function creditos() {
  return h('div', { class: 'creditos' },
    h('a', { class: 'creditos-autor', href: `https://github.com/${AUTOR.usuario}`, target: '_blank', rel: 'noopener author' },
      h('img', { class: 'creditos-foto', src: AUTOR.foto, alt: '', width: 44, height: 44, loading: 'lazy' }),
      h('span', { class: 'creditos-quien' },
        h('small', {}, 'Hecha por'),
        h('strong', {}, AUTOR.nombre),
        h('small', {}, `@${AUTOR.usuario}`))),
    h('div', { class: 'creditos-cuerpo' },
      h('p', { class: 'creditos-texto' },
        'Procesando es una guía de estudio de Arquitectura de Computadores (UTN-FRT), armada a partir del material 2026 de la cátedra. No reemplaza la bibliografía: la ordena y la vuelve tocable. Ante una diferencia, vale lo que diga la cátedra.'),
      h('p', { class: 'creditos-hubtexto' },
        'Forma parte de ', h('strong', {}, 'UTN Ando'), ', un sitio de guías por materia hecho por estudiantes. No es un sitio oficial de la Universidad Tecnológica Nacional.')),
    h('a', { class: 'boton grande creditos-cta', href: HUB, target: '_blank', rel: 'noopener' },
      'Ver más guías', h('span', { class: 'creditos-flecha', 'aria-hidden': 'true' }, '↗')));
}
