// Ayudantes mínimos para armar DOM sin plantillas de texto.

export function h(tag, props = {}, ...hijos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...nodos(hijos));
  return el;
}

export function nodos(hijos) {
  return hijos.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false)
    .map((x) => (typeof x === 'string' || typeof x === 'number' ? document.createTextNode(String(x)) : x));
}

// Resalta números, registros, bits y señales dentro de un texto narrado.
const PATRON = /(#−?\d+|0x[0-9A-F]+|\bR\d{1,2}\b|\b[01]{4,}\b|\b(?:ALUSrc|MemToReg|RegWrite|RegDst|MemRead|MemWrite|PCSrc|ALUOp|FlagWr|ALU Sel) = [01X]+\b|\b[NZCV] = [01]\b)/g;
export function resaltar(texto) {
  const t = String(texto);
  const out = [];
  let i = 0;
  for (const m of t.matchAll(PATRON)) {
    if (m.index > i) out.push(t.slice(i, m.index));
    out.push(h('strong', { class: m[0].includes('=') ? 'v senal' : 'v' }, m[0]));
    i = m.index + m[0].length;
  }
  if (i < t.length) out.push(t.slice(i));
  return out;
}

export const vaciar = (el, ...hijos) => { el.replaceChildren(...nodos(hijos)); return el; };
export const enfocable = (e) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName) || e.target?.isContentEditable;

// SVG: mismo uso que h(), pero en el espacio de nombres de SVG.
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...hijos) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v);
  }
  el.append(...nodos(hijos));
  return el;
}
export const texto = (x, y, contenido, attrs = {}) => s('text', { x, y, ...attrs }, String(contenido));

export const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ícono de trazo (24×24), decorativo: el texto o el aria-label del botón lo nombran.
export const icono = (d, clase = '') => s('svg', { viewBox: '0 0 24 24', class: `icono ${clase}`.trim(), 'aria-hidden': 'true', focusable: 'false' }, s('path', { d }));
export const ICONOS = {
  menos: 'M5 12h14',
  mas: 'M12 5v14M5 12h14',
  encuadre: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  mira: 'M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  lista: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  plegar: 'M15 6l-6 6 6 6M20 4v16',
  desplegar: 'M9 6l6 6-6 6M4 4v16',
  arriba: 'M12 19V5M6 11l6-6 6 6',
  ampliar: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M4 4l6 6M20 4l-6 6M20 20l-6-6M4 20l6-6',
  reducir: 'M9 4v5H4M15 4v5h5M15 20v-5h5M9 20v-5H4',
  izquierda: 'M15 6l-6 6 6 6',
  derecha: 'M9 6l6 6-6 6',
  pausa: 'M9 5v14M15 5v14',
  reproducir: 'M8 5.5v13l10.5-6.5z',
};
