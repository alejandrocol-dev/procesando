// Álgebra de Boole del TP 3: expresiones, tablas de verdad, formas canónicas y simplificación.
// Se escribe A' o !A para negar, + para OR, . * o nada para AND y ^ o ⊕ para XOR.
// Una variable es una letra, con un número opcional: A, I0, I3.

export function analizar(texto) {
  const fuente = texto.replace(/\s+/g, '');
  let i = 0;
  const ver = () => fuente[i];
  const error = (msg) => { throw new Error(msg); };

  function o() {
    let a = xor();
    while (ver() === '+') { i++; a = { t: 'or', hijos: [a, xor()] }; }
    return a;
  }
  function xor() {
    let a = y();
    while (ver() === '^' || ver() === '⊕') { i++; a = { t: 'xor', hijos: [a, y()] }; }
    return a;
  }
  function y() {
    let a = unario();
    for (;;) {
      if (['.', '*', '·'].includes(ver())) { i++; a = { t: 'and', hijos: [a, unario()] }; continue; }
      if (ver() && /[A-Za-z01(!¬~]/.test(ver())) { a = { t: 'and', hijos: [a, unario()] }; continue; }
      return a;
    }
  }
  function unario() {
    if (['!', '¬', '~'].includes(ver())) { i++; return { t: 'not', hijos: [unario()] }; }
    let a = primario();
    while (ver() === "'" || ver() === '’') { i++; a = { t: 'not', hijos: [a] }; }
    return a;
  }
  function primario() {
    const c = ver();
    if (c === undefined) error('La expresión termina de golpe.');
    if (c === '(') { i++; const a = o(); if (ver() !== ')') error('Falta cerrar un paréntesis.'); i++; return a; }
    if (c === '0' || c === '1') { i++; return { t: 'const', v: Number(c) }; }
    if (/[A-Za-z]/.test(c)) {
      i++;
      let nombre = c.toUpperCase();
      while (/\d/.test(ver() ?? '')) nombre += fuente[i++];
      return { t: 'var', n: nombre };
    }
    return error(`No entiendo “${c}”.`);
  }

  try {
    if (!fuente) error('Escribí una expresión.');
    const arbol = o();
    if (i < fuente.length) error(`Sobra “${fuente.slice(i)}”.`);
    return { ok: true, arbol, variables: variablesDe(arbol) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export function variablesDe(arbol) {
  const vistas = new Set();
  const recorrer = (n) => { if (n.t === 'var') vistas.add(n.n); n.hijos?.forEach(recorrer); };
  recorrer(arbol);
  return [...vistas].sort();
}

export function evaluar(n, valores) {
  switch (n.t) {
    case 'const': return n.v;
    case 'var': return valores[n.n] ?? 0;
    case 'not': return 1 - evaluar(n.hijos[0], valores);
    case 'and': return n.hijos.every((x) => evaluar(x, valores)) ? 1 : 0;
    case 'or': return n.hijos.some((x) => evaluar(x, valores)) ? 1 : 0;
    case 'xor': return n.hijos.reduce((acc, x) => acc ^ evaluar(x, valores), 0);
    default: return 0;
  }
}

// Fila i de la tabla: la primera variable es la más significativa.
export const asignacion = (variables, i) => Object.fromEntries(variables.map((v, k) => [v, (i >> (variables.length - 1 - k)) & 1]));
export const tablaDe = (arbol, variables) => Array.from({ length: 2 ** variables.length }, (_, i) => evaluar(arbol, asignacion(variables, i)));

// Junta hijos del mismo tipo: (A.B).C se dibuja como una AND de tres entradas.
export function aplanar(n) {
  if (!n.hijos) return n;
  const hijos = n.hijos.map(aplanar).flatMap((h) => (h.t === n.t && n.t !== 'not' ? h.hijos : [h]));
  return { ...n, hijos };
}

// ——— Quine-McCluskey ———

function combinar(a, b) {
  let distinta = -1;
  for (let k = 0; k < a.length; k++) {
    if (a[k] === b[k]) continue;
    if (a[k] === '-' || b[k] === '-' || distinta >= 0) return null;
    distinta = k;
  }
  return distinta < 0 ? null : `${a.slice(0, distinta)}-${a.slice(distinta + 1)}`;
}

export function primosImplicantes(terminos, n) {
  let grupo = terminos.map((m) => ({ bits: m.toString(2).padStart(n, '0'), cubre: [m] }));
  const primos = new Map();
  while (grupo.length) {
    const usados = new Set();
    const siguiente = new Map();
    for (let i = 0; i < grupo.length; i++) {
      for (let j = i + 1; j < grupo.length; j++) {
        const bits = combinar(grupo[i].bits, grupo[j].bits);
        if (!bits) continue;
        usados.add(i); usados.add(j);
        if (!siguiente.has(bits)) siguiente.set(bits, { bits, cubre: [...new Set([...grupo[i].cubre, ...grupo[j].cubre])].sort((x, y) => x - y) });
      }
    }
    grupo.forEach((g, i) => { if (!usados.has(i) && !primos.has(g.bits)) primos.set(g.bits, g); });
    grupo = [...siguiente.values()];
  }
  return [...primos.values()];
}

const literales = (bits) => [...bits].filter((c) => c !== '-').length;

function combinaciones(lista, k, desde = 0, actual = [], salida = []) {
  if (actual.length === k) { salida.push([...actual]); return salida; }
  for (let i = desde; i < lista.length; i++) { actual.push(lista[i]); combinaciones(lista, k, i + 1, actual, salida); actual.pop(); }
  return salida;
}

// Cobertura mínima: primero los esenciales y después la combinación más chica que cubra el resto.
export function minimizar(terminos, n) {
  const total = 2 ** n;
  if (!terminos.length) return { constante: 0, implicantes: [] };
  if (terminos.length === total) return { constante: 1, implicantes: [{ bits: '-'.repeat(n), cubre: [...Array(total).keys()], esencial: true }] };
  const primos = primosImplicantes(terminos, n);
  const esenciales = new Set();
  for (const m of terminos) {
    const cubren = primos.filter((p) => p.cubre.includes(m));
    if (cubren.length === 1) esenciales.add(cubren[0]);
  }
  const cubiertos = new Set([...esenciales].flatMap((p) => p.cubre));
  const faltan = terminos.filter((m) => !cubiertos.has(m));
  const resto = primos.filter((p) => !esenciales.has(p));
  let extra = [];
  for (let k = 1; faltan.length && k <= resto.length; k++) {
    const candidatas = combinaciones(resto, k).filter((c) => faltan.every((m) => c.some((p) => p.cubre.includes(m))));
    if (candidatas.length) {
      extra = candidatas.sort((a, b) => a.reduce((s, p) => s + literales(p.bits), 0) - b.reduce((s, p) => s + literales(p.bits), 0))[0];
      break;
    }
  }
  const elegidos = [...[...esenciales].map((p) => ({ ...p, esencial: true })), ...extra.map((p) => ({ ...p, esencial: false }))];
  return { constante: null, implicantes: elegidos.sort((a, b) => a.cubre[0] - b.cubre[0]) };
}

// Un implicante como literales: en suma de productos el 0 va negado; en producto de sumas, el 1.
export function literalesDe(bits, variables, tipo = 'sp') {
  return [...bits].flatMap((c, k) => (c === '-' ? [] : [{ v: variables[k], neg: tipo === 'sp' ? c === '0' : c === '1' }]));
}

export function textoDe(implicantes, variables, tipo = 'sp', constante = null) {
  if (constante !== null) return String(constante);
  const lit = (l) => `${l.v}${l.neg ? "'" : ''}`;
  if (tipo === 'sp') return implicantes.map((p) => literalesDe(p.bits, variables, 'sp').map(lit).join('')).join(' + ');
  return implicantes.map((p) => {
    const ls = literalesDe(p.bits, variables, 'ps');
    return ls.length > 1 ? `(${ls.map(lit).join(' + ')})` : lit(ls[0]);
  }).join('');
}

// Orden de Gray del mapa: 00, 01, 11, 10. Filas con las primeras variables, columnas con las últimas.
const GRAY = { 1: ['0', '1'], 2: ['00', '01', '11', '10'] };
export function disposicionKarnaugh(n) {
  const filasBits = n === 4 ? 2 : 1;
  const colsBits = n - filasBits;
  const filas = filasBits === 0 ? [''] : GRAY[filasBits];
  const cols = GRAY[colsBits];
  return { filas, cols, celda: (f, c) => parseInt(filas[f] + cols[c], 2) };
}
