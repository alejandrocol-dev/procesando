// Modo Explorar: fichas de cada bloque y cada cable, con sus vecinos en el plano.

import { h, s, vaciar } from '../nucleo/dom.js';
import { BLOQUES, CABLES, TIPOS_DE_CABLE, bloque, cable, entradasDe, salidasDe } from './modelo.js';
import { PRESETS, recorrido } from './recorridos.js';
import { leyenda, muestraDeCable } from './piezas.js';
import { ensamblar } from '../arch32/isa.js';
import { crearEstado, ejecutar } from '../arch32/ciclo.js';
import { senalesDe, TIPOS } from '../arch32/control.js';

const esControl = (c) => c.tipo === 'ctrl' || c.tipo === 'aluctl';

let usos = null;
function recorridosDeEjemplo() {
  usos ??= PRESETS.map((p) => {
    const t = ejecutar(ensamblar(p.texto).instr, crearEstado(p.estado));
    return { p, rec: recorrido(t) };
  });
  return usos;
}

function dondeAparece(tipo, id) {
  return recorridosDeEjemplo().map(({ p, rec }) => {
    const i = rec.pasos.findIndex((q) => (tipo === 'bloque' ? q.bloques.includes(id) : q.cables.includes(id)));
    if (i < 0) return null;
    if (tipo === 'cable' && !esControl(cable(id)) && !rec.camino.includes(id)) return null;
    return { p, i };
  }).filter(Boolean);
}

const FORMATO_DE_TIPO = { R: 'R', I: 'I', LDW: 'M', STW: 'M', B: 'B', CMP: 'R' };

export function montarExplorar(ctx) {
  const { st, plano, panel, barra, pie } = ctx;

  function vecinosDe(x) {
    if (!x) return [];
    if (x.tipo === 'cable') { const c = cable(x.id); return [c.de[0], c.a[0]]; }
    const cables = CABLES.filter((c) => c.de[0] === x.id || c.a[0] === x.id);
    const bloques = cables.flatMap((c) => [c.de[0], c.a[0]]).filter((b) => b !== x.id);
    return [...new Set([...cables.map((c) => c.id), ...bloques])];
  }

  // Tres consejos con un dibujito cada uno, con los colores del plano.
  const figura = (...hijos) => s('svg', { class: 'consejo-figura', viewBox: '0 0 150 40', 'aria-hidden': 'true' }, ...hijos);
  const tecla = (x, rotulo) => s('g', { class: 'f-tecla' }, s('rect', { x, y: 10, width: 40, height: 22, rx: 4 }), s('text', { x: x + 20, y: 25 }, rotulo));
  vaciar(barra, h('ul', { class: 'consejos', 'aria-label': 'Cómo se explora' },
    h('li', {}, figura(s('rect', { class: 'f-bloque', x: 2, y: 6, width: 78, height: 30, rx: 4 }), s('rect', { class: 'f-banda', x: 2, y: 6, width: 78, height: 8, rx: 3 }), s('path', { class: 'f-control', d: 'M41 36V40' }), s('path', { class: 'f-cable', d: 'M80 21H148' })),
      h('strong', {}, 'Tocá un bloque'), h('span', {}, 'Qué recibe, qué entrega y qué señal lo controla.')),
    h('li', {}, figura(s('path', { class: 'f-cable', d: 'M2 32H52V10H142' }), s('path', { class: 'f-cable', d: 'M136 4l7 6-7 6' }), s('circle', { class: 'f-dato', cx: 52, cy: 21, r: 4.5 })),
      h('strong', {}, 'Tocá un cable'), h('span', {}, 'Qué lleva, de dónde sale y adónde va.')),
    h('li', {}, figura(tecla(2, 'Tab'), tecla(52, 'Enter'), tecla(102, 'Esc')),
      h('strong', {}, 'Con el teclado'), h('span', {}, 'Tab recorre los bloques, Enter abre la ficha y Esc la cierra.'))));

  const elegir = (x) => { st.elegido = x; pintar(); panel.focus({ preventScroll: true }); };
  const botonBloque = (id) => h('button', { type: 'button', class: 'enlace-pieza', onclick: () => elegir({ tipo: 'bloque', id }) }, bloque(id).nombre);
  const botonCable = (c, detalle) => h('li', {}, h('button', { type: 'button', class: 'enlace-pieza', onclick: () => elegir({ tipo: 'cable', id: c.id }) }, muestraDeCable(c.tipo), c.nombre), detalle ? h('span', { class: 'detalle' }, detalle) : null);
  const verEnRecorrido = (lista) => (lista.length ? h('div', { class: 'aparece' }, h('h3', {}, 'Aparece en los recorridos'),
    h('ul', { class: 'chips' }, lista.map(({ p, i }) => h('li', {}, h('button', {
      type: 'button', class: 'chip-boton',
      onclick: () => ctx.irA('recorrer', { texto: p.texto, estado: p.estado, preset: p.id, paso: i }),
    }, h('code', {}, p.texto)))))) : null);

  function intro() {
    return [
      h('h2', {}, 'Explorá el plano'),
      h('p', {}, 'Es el camino de datos de ARCH-32 en el nivel 3 del TP 8: ciclo único, sin pipeline. Tocá un bloque o un cable y vas a ver qué recibe, qué entrega y quién lo controla.'),
      h('p', { class: 'nota-caja' }, 'Las líneas continuas llevan datos, direcciones o campos de la instrucción. Las punteadas son señales de control: no llevan datos, le dicen a un circuito qué hacer.'),
      h('h3', {}, 'Bloques'),
      h('ul', { class: 'lista-piezas' }, BLOQUES.map((b) => h('li', {}, botonBloque(b.id), h('span', { class: 'detalle' }, b.sub)))),
      h('details', { class: 'caja' }, h('summary', {}, `Cables (${CABLES.length})`),
        Object.keys(TIPOS_DE_CABLE).map((tipo) => {
          const lista = CABLES.filter((c) => c.tipo === tipo);
          return lista.length ? [h('h4', {}, TIPOS_DE_CABLE[tipo].nombre), h('ul', { class: 'lista-piezas' }, lista.map((c) => botonCable(c)))] : null;
        })),
      h('details', { class: 'caja' }, h('summary', {}, 'Referencias'), leyenda()),
    ];
  }

  function fichaBloque(b) {
    const entradas = entradasDe(b.id);
    const datos = entradas.filter((c) => !esControl(c));
    const controles = entradas.filter(esControl);
    return [
      h('p', { class: 'ficha-tipo' }, 'Bloque'),
      h('h2', {}, b.nombre),
      h('p', { class: 'ficha-sub' }, b.sub),
      h('p', {}, b.que),
      h('h3', {}, 'Recibe'),
      datos.length ? h('ul', { class: 'lista-piezas' }, datos.map((c) => botonCable(c, `desde ${bloque(c.de[0]).nombre}`))) : h('p', { class: 'nota-caja' }, 'No recibe datos por cables del plano.'),
      h('h3', {}, 'Entrega'),
      salidasDe(b.id).length ? h('ul', { class: 'lista-piezas' }, salidasDe(b.id).map((c) => botonCable(c, `hacia ${bloque(c.a[0]).nombre}`))) : h('p', { class: 'nota-caja' }, 'No tiene salidas en este nivel.'),
      h('h3', {}, 'Lo controla'),
      controles.length
        ? h('ul', { class: 'lista-piezas' }, controles.map((c) => botonCable(c, c.lleva)))
        : h('p', { class: 'nota-caja' }, b.id === 'uc' ? 'Nadie: la UC es la que controla. Solo mira el opcode.' : 'Ninguna señal: trabaja en todos los ciclos. Si su resultado se usa o no, lo decide un MUX más adelante.'),
      h('h3', {}, 'En el material'),
      h('p', {}, b.tp),
      verEnRecorrido(dondeAparece('bloque', b.id)),
    ];
  }

  function fichaCable(c) {
    const tablaControl = esControl(c) && c.senal ? h('table', { class: 'tabla' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Tipo de instrucción'), h('th', { scope: 'col' }, c.senal))),
      h('tbody', {}, Object.entries(TIPOS).map(([tipo, nombre]) => h('tr', {}, h('th', { scope: 'row' }, nombre), h('td', { class: 'mono' }, senalesDe({ tipo, formato: FORMATO_DE_TIPO[tipo] })[c.senal]))))) : null;
    return [
      h('p', { class: 'ficha-tipo' }, muestraDeCable(c.tipo), TIPOS_DE_CABLE[c.tipo].nombre),
      h('h2', {}, c.nombre),
      h('p', { class: 'ficha-sub' }, `${c.bits} bit${c.bits === 1 ? '' : 's'}`),
      h('p', {}, c.lleva),
      h('p', { class: 'de-a' }, h('span', {}, 'Sale de '), botonBloque(c.de[0]), h('span', {}, ' y llega a '), botonBloque(c.a[0]), '.'),
      tablaControl ? [h('h3', {}, 'Qué valor pone la UC'), tablaControl, h('p', { class: 'nota-caja' }, 'X significa que no importa: su valor no cambia el resultado. Tabla de señales por tipo de instrucción del TP 8.')] : null,
      verEnRecorrido(dondeAparece('cable', c.id)),
    ];
  }

  function pintar() {
    const x = st.elegido;
    const vecinos = vecinosDe(x);
    plano.aplicar({ elegido: x?.id, vecinos, datos: ctx.datosReposo() });
    if (!x) { vaciar(panel, intro()); return; }
    vaciar(panel,
      h('button', { type: 'button', class: 'boton-texto volver', onclick: () => elegir(null) }, '← Todas las piezas'),
      x.tipo === 'bloque' ? fichaBloque(bloque(x.id)) : fichaCable(cable(x.id)));
    if (st.sigue) ctx.encuadrar([x.id, ...vecinos]);
  }

  return {
    entrar() {
      vaciar(pie);
      pintar();
    },
    pintar,
    tocar: (x) => { st.elegido = x; pintar(); },
    teclado(e) { if (e.key === 'Escape' && st.elegido) { st.elegido = null; pintar(); } },
  };
}
