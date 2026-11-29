// Piezas compartidas por los gráficos interactivos.

import { h, resaltar } from '../nucleo/dom.js';

// Un grupo de botones donde uno solo está apretado.
export function segmentado(opciones, actual, alCambiar, etiqueta) {
  const botones = opciones.map(([valor, texto]) => h('button', {
    type: 'button', class: 'subtab', 'aria-pressed': String(valor === actual),
    onclick: () => { botones.forEach((b, j) => b.setAttribute('aria-pressed', String(opciones[j][0] === valor))); alCambiar(valor); },
  }, texto));
  return h('div', { class: 'segmentado', role: 'group', 'aria-label': etiqueta }, botones);
}

// Un bit que se prende y se apaga.
export function bit(nombre, valor, alCambiar, { chico = false } = {}) {
  const b = h('button', { type: 'button', class: `bit-boton${chico ? ' chico' : ''}`, 'aria-pressed': String(Boolean(valor)), 'aria-label': `${nombre} = ${valor}` },
    h('span', { class: 'bit-nombre' }, nombre), h('span', { class: 'bit-valor' }, String(valor)));
  b.addEventListener('click', alCambiar);
  return b;
}

export function campo(rotulo, input, extra) {
  return h('label', { class: 'widget-campo' }, h('span', {}, rotulo), input, extra ?? null);
}

export const numero = (valor, attrs = {}) => h('input', { type: 'text', inputmode: 'decimal', value: String(valor), spellcheck: 'false', autocomplete: 'off', ...attrs });

// Un recorrido paso a paso: narración, puntos para saltar y botones. pintar(i, lienzo) dibuja el estado.
export function pasos({ pasos: lista, pintar, alPrincipio = 'Al principio' }) {
  let i = 0;
  let todos = lista;
  const lienzo = h('div', { class: 'pasos-lienzo' });
  const contador = h('span', { class: 'pasos-contador' });
  const titulo = h('p', { class: 'pasos-titulo' });
  const texto = h('p', { class: 'pasos-texto' });
  const puntos = h('div', { class: 'pasos-puntos', role: 'group', 'aria-label': 'Ir a un paso' });
  const anterior = h('button', { type: 'button', class: 'boton secundario chico', onclick: () => ir(i - 1) }, '← Anterior');
  const siguiente = h('button', { type: 'button', class: 'boton chico', onclick: () => ir(i + 1) }, 'Siguiente →');
  const reiniciar = h('button', { type: 'button', class: 'boton-texto', onclick: () => ir(0) }, alPrincipio);

  function ir(k) {
    i = Math.max(0, Math.min(todos.length - 1, k));
    const p = todos[i];
    pintar(i, lienzo, p);
    contador.textContent = `Paso ${i + 1} de ${todos.length}`;
    titulo.replaceChildren(...resaltar(p.titulo));
    texto.replaceChildren(...resaltar(p.texto ?? ''));
    anterior.disabled = i === 0;
    siguiente.disabled = i === todos.length - 1;
    [...puntos.children].forEach((b, j) => { b.setAttribute('aria-current', j === i ? 'step' : 'false'); b.classList.toggle('hecho', j < i); });
  }

  function armarPuntos() {
    puntos.replaceChildren(...todos.map((p, j) => h('button', { type: 'button', class: 'pasos-punto', 'aria-label': `Paso ${j + 1}: ${p.titulo}`, onclick: () => ir(j) })));
  }

  const el = h('div', { class: 'pasos' }, lienzo,
    h('div', { class: 'pasos-narracion', 'aria-live': 'polite' }, contador, titulo, texto),
    h('div', { class: 'pasos-controles' }, anterior, siguiente, puntos, reiniciar));
  el.addEventListener('keydown', (e) => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { ir(i + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { ir(i - 1); e.preventDefault(); }
  });
  el.cambiar = (nueva) => { todos = nueva; armarPuntos(); ir(0); };
  armarPuntos();
  ir(0);
  return el;
}

// Formato argentino: punto de miles, coma decimal.
export const fmt = (x, decimales = 4) => {
  if (!Number.isFinite(x)) return '—';
  const r = Number(x.toFixed(decimales));
  return r.toLocaleString('es-AR', { maximumFractionDigits: decimales });
};
export const sup = (n) => String(n).replace(/[0-9-]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)] ?? '⁻');
export const sub = (n) => String(n).replace(/[0-9]/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[c]);
