// TP 3: álgebra de Boole, compuertas, formas canónicas y mapas de Karnaugh.

import { h, s, vaciar } from '../nucleo/dom.js';
import { seccion, r, lista, confusion, clave, tabla, nota, widget, ayuda, definiciones, formula } from './redaccion.js';
import { segmentado, bit, campo } from '../widgets/comunes.js';
import { cuerpo, bordeEntrada, circuito } from '../widgets/compuertas.js';
import { analizar, tablaDe, asignacion, minimizar, literalesDe, textoDe, disposicionKarnaugh } from '../booleano/booleano.js';

const LETRAS = ['A', 'B', 'C', 'D'];

// Literales con la barra de negación arriba, como en el pizarrón.
const literal = (l) => h('span', { class: l.neg ? 'lit neg' : 'lit' }, l.v);
export function expresion(implicantes, variables, tipo = 'sp', constante = null) {
  if (constante !== null) return h('span', { class: 'expr' }, String(constante));
  const terminos = implicantes.map((p) => {
    const ls = literalesDe(p.bits ?? p, variables, tipo);
    if (tipo === 'sp') return h('span', { class: 'termino' }, ls.map(literal));
    return h('span', { class: 'termino' }, ls.length > 1 ? ['(', ls.flatMap((l, i) => [i ? ' + ' : '', literal(l)]), ')'] : literal(ls[0]));
  });
  return h('span', { class: 'expr', 'aria-label': textoDe(implicantes.map((p) => (p.bits ? p : { bits: p })), variables, tipo) }, terminos.flatMap((t, i) => [i && tipo === 'sp' ? ' + ' : '', t]));
}
const bitsDe = (i, n) => i.toString(2).padStart(n, '0');

// ——— Lección 1: compuertas ———

const COMPUERTAS = [
  ['and', 'AND', 'Producto lógico', (v) => v.every(Boolean), 'Sale 1 solo si todas las entradas valen 1.', (n) => LETRAS.slice(0, n).join('·')],
  ['or', 'OR', 'Suma lógica', (v) => v.some(Boolean), 'Sale 1 si al menos una entrada vale 1.', (n) => LETRAS.slice(0, n).join(' + ')],
  ['not', 'NOT', 'Negación o inversor', (v) => !v[0], 'Invierte su única entrada.', () => 'A̅'],
  ['nand', 'NAND', 'Negación de AND', (v) => !v.every(Boolean), 'Sale 0 solo si todas valen 1.', (n) => `(${LETRAS.slice(0, n).join('·')})̅`],
  ['nor', 'NOR', 'Negación de OR', (v) => !v.some(Boolean), 'Sale 1 solo si todas valen 0.', (n) => `(${LETRAS.slice(0, n).join(' + ')})̅`],
  ['xor', 'XOR', 'OR exclusivo', (v) => v.filter(Boolean).length % 2 === 1, 'Sale 1 si hay una cantidad impar de unos.', (n) => LETRAS.slice(0, n).join(' ⊕ ')],
  ['xnor', 'XNOR', 'NOR exclusivo', (v) => v.filter(Boolean).length % 2 === 0, 'Sale 1 si hay una cantidad par de unos.', (n) => `(${LETRAS.slice(0, n).join(' ⊕ ')})̅`],
];

function dibujoCompuerta(tipo, entradas, salida) {
  const k = entradas.length;
  const a = Math.max(40, k * 14 + 10);
  const x0 = 26;
  const pines = entradas.map((v, i) => {
    const y = tipo === 'not' ? a / 2 : ((i + 1) * a) / (k + 1);
    return s('path', { class: `cable v${v}`, d: `M4,${y + 6} H${x0 + bordeEntrada(tipo, a, y)}` });
  });
  return s('svg', { class: 'compuerta-dibujo', viewBox: `0 0 120 ${a + 12}`, 'aria-hidden': 'true' },
    pines, s('g', { class: `compuerta v${salida}`, transform: `translate(${x0},6)` }, cuerpo(tipo, 56, a)),
    s('path', { class: `cable v${salida}`, d: `M${x0 + 56},${a / 2 + 6} H104` }),
    s('circle', { class: `lampara v${salida}`, cx: 109, cy: a / 2 + 6, r: 7 }));
}

function bancoDeCompuertas() {
  let n = 2;
  let elegida = 'and';
  const valores = [0, 1, 0, 0];
  const entradas = h('div', { class: 'fila-bits' });
  const banco = h('div', { class: 'banco' });
  const tablaGate = h('div');

  function pintar() {
    entradas.replaceChildren(...LETRAS.slice(0, n).map((L, i) => bit(L, valores[i], () => { valores[i] ^= 1; pintar(); })));
    banco.replaceChildren(...COMPUERTAS.map(([id, nombre, desc, f, regla, expr]) => {
      const ins = id === 'not' ? [valores[0]] : valores.slice(0, n);
      const sale = f(ins) ? 1 : 0;
      return h('button', { type: 'button', class: `banco-compuerta${id === elegida ? ' elegida' : ''}`, 'aria-pressed': String(id === elegida), onclick: () => { elegida = id; pintar(); } },
        dibujoCompuerta(id, ins, sale),
        h('span', { class: 'banco-nombre' }, nombre, h('span', { class: `banco-salida v${sale}` }, `= ${sale}`)),
        h('span', { class: 'banco-desc' }, desc),
        h('span', { class: 'banco-expr' }, expr(n)));
    }));
    const [, nombre, , f, regla] = COMPUERTAS.find(([id]) => id === elegida);
    const k = elegida === 'not' ? 1 : n;
    const actual = parseInt(valores.slice(0, k).join(''), 2);
    vaciar(tablaGate,
      h('p', { class: 'cod-resumen' }, `${nombre}: ${regla}`),
      h('div', { class: 'tabla-envoltura' }, h('table', { class: 'tabla mono centrada tabla-verdad' },
        h('thead', {}, h('tr', {}, LETRAS.slice(0, k).map((L) => h('th', { scope: 'col' }, L)), h('th', { scope: 'col' }, 'F'))),
        h('tbody', {}, Array.from({ length: 2 ** k }, (_, i) => {
          const fila = [...bitsDe(i, k)].map(Number);
          return h('tr', { class: i === actual ? 'actual' : '' }, fila.map((b) => h('td', {}, String(b))), h('td', { class: 'salida' }, f(fila) ? '1' : '0'));
        })))));
  }
  pintar();
  return widget('Banco de compuertas',
    ayuda('Cambiá las entradas y mirá las siete compuertas a la vez. Tocá una para ver su tabla de verdad; la fila resaltada es la de tus entradas.'),
    segmentado([[2, '2 entradas'], [3, '3 entradas'], [4, '4 entradas']], n, (x) => { n = x; pintar(); }, 'Cantidad de entradas'),
    entradas, banco, tablaGate);
}

// ——— Lección 2: postulados y representaciones ———

const IDENTIDADES = [
  ['Invariancia', 'A+0', 'A'], ['Invariancia', 'A.1', 'A'],
  ['Respecto a su negación', "A+A'", '1'], ['Respecto a su negación', "A.A'", '0'],
  ['Anulación', 'A+1', '1'], ['Anulación', 'A.0', '0'],
  ['Idempotencia', 'A+A', 'A'], ['Idempotencia', 'A.A', 'A'],
  ['Doble negación', "A''", 'A'],
  ['De Morgan', "(A+B)'", "A'.B'"], ['De Morgan', "(A.B)'", "A'+B'"],
  ['De Morgan, 3 variables', "(X+Y+Z)'", "X'.Y'.Z'"],
  ['Una simplificación', "XYZ + X'Y + XYZ'", 'Y'],
];

function verificador() {
  const izq = h('input', { type: 'text', value: "(A+B)'", spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Lado izquierdo' });
  const der = h('input', { type: 'text', value: "A'.B'", spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Lado derecho' });
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const a = analizar(izq.value);
    const b = analizar(der.value);
    if (!a.ok || !b.ok) { vaciar(salida, h('p', { class: 'instr-error' }, (a.ok ? b : a).error)); return; }
    const vars = [...new Set([...a.variables, ...b.variables])].sort();
    if (vars.length > 4) { vaciar(salida, h('p', { class: 'instr-error' }, 'Hasta 4 variables.')); return; }
    const ta = tablaDe(a.arbol, vars);
    const tb = tablaDe(b.arbol, vars);
    const iguales = ta.every((x, i) => x === tb[i]);
    vaciar(salida,
      h('div', { class: 'tabla-envoltura' }, h('table', { class: 'tabla mono centrada tabla-verdad' },
        h('thead', {}, h('tr', {}, vars.map((v) => h('th', { scope: 'col' }, v)), h('th', { scope: 'col' }, izq.value), h('th', { scope: 'col' }, der.value))),
        h('tbody', {}, ta.map((x, i) => h('tr', { class: x === tb[i] ? '' : 'distinta' }, [...bitsDe(i, vars.length)].map((c) => h('td', {}, c)), h('td', { class: 'salida' }, String(x)), h('td', { class: 'salida' }, String(tb[i]))))))),
      h('p', { class: `devolucion ${iguales ? 'ok' : 'mal'}` }, iguales
        ? [h('strong', {}, 'Son equivalentes: '), 'las dos columnas coinciden en todas las filas.']
        : [h('strong', {}, 'No son equivalentes: '), 'mirá las filas marcadas.']));
  };
  [izq, der].forEach((x) => x.addEventListener('input', pintar));
  pintar();
  return widget('Verificar una identidad con la tabla de verdad (ejercicio 6)',
    ayuda("Negá con ' o con ! adelante, sumá con + y multiplicá con . o pegando las letras."),
    h('div', { class: 'chips' }, IDENTIDADES.map(([nombre, x, y]) => h('button', { type: 'button', class: 'chip-boton', title: nombre, onclick: () => { izq.value = x; der.value = y; pintar(); } }, `${x} = ${y}`))),
    h('div', { class: 'fila-campos' }, campo('Lado izquierdo', izq), campo('Lado derecho', der)), salida);
}

function circuitoVivo() {
  const entrada = h('input', { type: 'text', value: 'A.(B+C)', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Función' });
  const valores = { A: 1, B: 0, C: 1, D: 0 };
  const bits = h('div', { class: 'fila-bits' });
  const dibujo = h('div', { class: 'circuito-marco' });
  const tablaF = h('div');
  const pintar = () => {
    const a = analizar(entrada.value);
    if (!a.ok) { vaciar(dibujo, h('p', { class: 'instr-error' }, a.error)); bits.replaceChildren(); tablaF.replaceChildren(); return; }
    if (a.variables.length > 4) { vaciar(dibujo, h('p', { class: 'instr-error' }, 'Hasta 4 variables.')); return; }
    const vars = a.variables;
    vars.forEach((v) => { valores[v] ??= 0; });
    bits.replaceChildren(...vars.map((v) => bit(v, valores[v], () => { valores[v] ^= 1; pintar(); })));
    vaciar(dibujo, circuito(a.arbol, valores));
    const t = tablaDe(a.arbol, vars);
    const actual = parseInt(vars.map((v) => valores[v]).join('') || '0', 2);
    vaciar(tablaF, h('div', { class: 'tabla-envoltura' }, h('table', { class: 'tabla mono centrada tabla-verdad' },
      h('thead', {}, h('tr', {}, vars.map((v) => h('th', { scope: 'col' }, v)), h('th', { scope: 'col' }, 'F'))),
      h('tbody', {}, t.map((x, i) => h('tr', { class: i === actual ? 'actual' : '', onclick: () => { Object.assign(valores, asignacion(vars, i)); pintar(); } },
        [...bitsDe(i, vars.length)].map((c) => h('td', {}, c)), h('td', { class: 'salida' }, String(x))))))));
  };
  entrada.addEventListener('input', pintar);
  pintar();
  return widget('Función, circuito y tabla: lo mismo de tres formas',
    ayuda('Escribí una función: se dibuja su circuito y su tabla. Cambiá las entradas (o tocá una fila) y seguí los unos por los cables.'),
    campo('F =', entrada),
    h('div', { class: 'chips' }, ['A.(B+C)', "(A.(B+C))'D", "A'B + AB'", 'AB + AC + BC', "(A+B)'"].map((e) => h('button', { type: 'button', class: 'chip-boton', onclick: () => { entrada.value = e; pintar(); } }, e))),
    bits, dibujo, tablaF);
}

// ——— Lección 3: formas canónicas ———

function tablaEditable() {
  let n = 3;
  let f = [0, 1, 0, 1, 0, 0, 0, 1];
  const contenedor = h('div', { class: 'canonicas' });
  const pintar = () => {
    const vars = LETRAS.slice(0, n);
    const unos = f.flatMap((x, i) => (x ? [i] : []));
    const ceros = f.flatMap((x, i) => (x ? [] : [i]));
    vaciar(contenedor,
      h('div', { class: 'tabla-envoltura' }, h('table', { class: 'tabla mono centrada tabla-verdad' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, '#'), vars.map((v) => h('th', { scope: 'col' }, v)), h('th', { scope: 'col' }, 'F'), h('th', { scope: 'col' }, 'Término'))),
        h('tbody', {}, f.map((x, i) => h('tr', { class: x ? 'uno' : 'cero' },
          h('td', { class: 'indice-fila' }, String(i)), [...bitsDe(i, n)].map((c) => h('td', {}, c)),
          h('td', {}, h('button', { type: 'button', class: `celda-f v${x}`, 'aria-label': `Fila ${i}: F = ${x}. Cambiar`, onclick: () => { f[i] ^= 1; pintar(); } }, String(x))),
          h('td', { class: 'termino-fila' }, x ? expresion([bitsDe(i, n)], vars, 'sp') : expresion([bitsDe(i, n)], vars, 'ps'))))))),
      h('div', { class: 'canonicas-salida' },
        h('p', {}, h('strong', {}, 'Suma de productos (minitérminos, de los 1): '), unos.length ? h('span', {}, `F(${vars.join(',')}) = Σ(${unos.join(', ')}) = `, expresion(unos.map((i) => bitsDe(i, n)), vars, 'sp')) : 'F = 0'),
        h('p', {}, h('strong', {}, 'Producto de sumas (maxitérminos, de los 0): '), ceros.length ? h('span', {}, `F(${vars.join(',')}) = Π(${ceros.join(', ')}) = `, expresion(ceros.map((i) => bitsDe(i, n)), vars, 'ps')) : 'F = 1')));
  };
  pintar();
  return widget('De la tabla a las formas canónicas',
    ayuda('Tocá los valores de F para cambiarlos. Cada fila muestra su minitérmino (si F = 1) o su maxitérmino (si F = 0).'),
    segmentado([[2, '2 variables'], [3, '3 variables'], [4, '4 variables']], n, (x) => { n = x; f = Array(2 ** n).fill(0); pintar(); }, 'Cantidad de variables'),
    contenedor);
}

// ——— Lección 4: mapas de Karnaugh ———

const COLORES = ['#0b8f6e', '#c2410c', '#2350c8', '#a21caf', '#b45309', '#0e7490', '#be123c', '#4d7c0f'];
const PRESETS = [
  ['Diapositiva: Σ(0,1,3,4,5,6,7)', 3, [0, 1, 3, 4, 5, 6, 7]],
  ['Ejercicio 4 del TP', 4, [1, 3, 4, 6, 9, 11, 12, 14]],
  ['Las cuatro esquinas', 4, [0, 2, 8, 10]],
  ['Acarreo del sumador', 3, [3, 5, 6, 7]],
  ['Semisumador: suma', 2, [1, 2]],
];

function mapaKarnaugh() {
  let n = 3;
  let f = Array(8).fill(0);
  [0, 1, 3, 4, 5, 6, 7].forEach((i) => { f[i] = 1; });
  let modo = 'unos';
  const funcion = h('input', { type: 'text', placeholder: "Cargar desde una función: A'B + C", spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Cargar el mapa desde una función' });
  const error = h('p', { class: 'instr-error', 'aria-live': 'polite' });
  const contenedor = h('div', { class: 'karnaugh' });
  const selN = segmentado([[2, '2 variables'], [3, '3 variables'], [4, '4 variables']], n, (x) => { n = x; f = Array(2 ** n).fill(0); pintar(); }, 'Cantidad de variables');

  function pintar() {
    const vars = LETRAS.slice(0, n);
    const { filas, cols, celda } = disposicionKarnaugh(n);
    const objetivo = f.flatMap((x, i) => (x === (modo === 'unos' ? 1 : 0) ? [i] : []));
    const res = minimizar(objetivo, n);
    const grupos = res.implicantes;
    const deCelda = (i) => grupos.flatMap((g, k) => (g.cubre.includes(i) ? [k] : []));
    const filasVars = n === 4 ? 'AB' : 'A';
    const colsVars = n === 4 ? 'CD' : n === 3 ? 'BC' : 'B';
    const grilla = h('table', { class: 'kmapa' },
      h('thead', {}, h('tr', {}, h('th', { class: 'kmapa-esquina', scope: 'col' }, h('span', { class: 'k-cols' }, colsVars), h('span', { class: 'k-filas' }, filasVars)), cols.map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, filas.map((fb, fi) => h('tr', {}, h('th', { scope: 'row' }, fb), cols.map((cb, ci) => {
        const i = celda(fi, ci);
        const mios = deCelda(i);
        const anillos = mios.map((k, j) => `inset 0 0 0 ${3 + j * 4}px ${COLORES[k % COLORES.length]}`).join(', ');
        return h('td', {}, h('button', {
          type: 'button', class: `kcelda v${f[i]}${mios.length ? ' agrupada' : ''}`, style: anillos ? `box-shadow:${anillos}` : '',
          'aria-label': `Celda ${i} (${bitsDe(i, n)}): ${f[i]}. Cambiar`, onclick: () => { f[i] ^= 1; pintar(); },
        }, h('span', { class: 'kcelda-valor' }, String(f[i])), h('span', { class: 'kcelda-indice' }, String(i))));
      })))));
    const tipo = modo === 'unos' ? 'sp' : 'ps';
    vaciar(contenedor, grilla,
      h('div', { class: 'kmapa-resultado' },
        h('p', { class: 'kmapa-titulo' }, modo === 'unos' ? 'Función mínima como suma de productos' : 'Función mínima como producto de sumas'),
        h('p', { class: 'kmapa-funcion' }, 'F = ', expresion(grupos, vars, tipo, res.constante !== null ? (modo === 'unos' ? res.constante : 1 - res.constante) : null)),
        grupos.length && res.constante === null ? h('ol', { class: 'kmapa-grupos' }, grupos.map((g, k) => h('li', { style: `--color:${COLORES[k % COLORES.length]}` },
          expresion([g], vars, tipo), h('span', {}, ` · ${g.cubre.length} ${g.cubre.length === 1 ? 'celda' : 'celdas'}: ${g.cubre.join(', ')}${g.esencial ? ' · esencial' : ''}`)))) : null,
        h('p', { class: 'nota-caja' }, modo === 'unos'
          ? 'Cada grupo de unos da un producto con las variables que no cambian dentro del grupo: 0 negada, 1 sin negar.'
          : 'Cada grupo de ceros da una suma con las variables que no cambian: al revés que con los unos, 0 sin negar y 1 negada.')));
  }

  funcion.addEventListener('change', () => {
    const a = analizar(funcion.value);
    if (!a.ok) { error.textContent = a.error; return; }
    if (a.variables.some((v) => !LETRAS.includes(v))) { error.textContent = 'Usá las variables A, B, C y D.'; return; }
    error.textContent = '';
    n = Math.max(2, LETRAS.indexOf(a.variables.at(-1) ?? 'B') + 1);
    f = tablaDe(a.arbol, LETRAS.slice(0, n));
    [...selN.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i + 2 === n)));
    pintar();
  });
  pintar();
  return widget('Mapa de Karnaugh',
    ayuda('Tocá las celdas para poner 1 o 0. El mapa agrupa solo y escribe la función mínima; cada color es un grupo. El número chico de cada celda es su fila en la tabla de verdad.'),
    selN,
    segmentado([['unos', 'Agrupar unos (FminSP)'], ['ceros', 'Agrupar ceros (FminPS)']], modo, (x) => { modo = x; pintar(); }, 'Qué agrupar'),
    h('div', { class: 'chips' }, PRESETS.map(([nombre, nn, unos]) => h('button', {
      type: 'button', class: 'chip-boton',
      onclick: () => { n = nn; f = Array(2 ** n).fill(0); unos.forEach((i) => { f[i] = 1; }); [...selN.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i + 2 === n))); pintar(); },
    }, nombre))),
    campo('O escribí una función y apretá Enter', funcion), error, contenedor);
}

export const lecciones = [
  {
    id: 'compuertas', titulo: 'Variables lógicas y compuertas',
    resumen: 'El álgebra de Boole trabaja con variables que solo valen 0 o 1. Tres operaciones básicas (OR, AND y NOT) y cuatro combinadas (NAND, NOR, XOR y XNOR) alcanzan para describir cualquier circuito digital.',
    objetivos: ['Definir variable lógica, función lógica y compuerta.', 'Dar la tabla de verdad y la función de las siete compuertas.', 'Generalizar AND, OR y XOR para n variables.'],
    previas: ['tp2/codigos'],
    contenido: () => [
      seccion('boole', 'Un álgebra con dos valores',
        r('El álgebra de Boole representa información digital: expresa con fórmulas las operaciones lógicas que hacen los circuitos y permite calcular cómo responden. Se apoya en un conjunto de postulados que se aceptan como base.'),
        definiciones([
          ['Variable lógica', 'Una variable booleana o binaria: solo vale 0 o 1.'],
          ['Función lógica', 'Variables lógicas relacionadas entre sí por compuertas.'],
          ['Compuerta lógica', 'Un dispositivo electrónico que deja, o no, que el nivel alto o bajo de tensión de su entrada se repita en su salida.'],
        ])),
      seccion('basicas', 'Las siete compuertas',
        r('OR es la suma lógica y AND el producto lógico; NOT invierte. Las combinadas se arman con esas tres: NAND y NOR son AND y OR negadas (la burbuja de la salida es la negación), y XOR vale 1 cuando las entradas son distintas.'),
        bancoDeCompuertas(),
        clave('Para n variables (ejercicio 1)',
          lista(['AND: la salida es 1 si y solo si todas las entradas valen 1.', 'OR: la salida es 1 si al menos una entrada vale 1; es 0 solo si todas valen 0.', 'XOR: la salida es 1 si la cantidad de entradas en 1 es impar.'])),
        nota('Con n variables hay 2ⁿ combinaciones de entrada: 4 con dos, 8 con tres y 16 con cuatro. Por eso la tabla de verdad crece tan rápido.')),
    ],
    comprobar: [
      { p: 'Una AND de 4 entradas recibe 1, 1, 0, 1. ¿Qué sale?', o: ['1', '0', 'Depende del orden'], c: 1, e: 'Alcanza con un 0 para que la AND dé 0.' },
      { p: 'Una XOR de 3 entradas recibe 1, 1, 1. ¿Qué sale?', o: ['0', '1', 'No está definida'], c: 1, e: 'Tres unos es una cantidad impar.' },
      { p: '¿Qué compuerta es la NOR?', o: ['Una OR con la salida negada', 'Una AND negada', 'Una OR exclusiva'], c: 0, e: 'NOR = NOT OR: sale 1 solo si todas las entradas son 0.' },
    ],
  },
  {
    id: 'postulados', titulo: 'Postulados, De Morgan y las tres representaciones',
    resumen: 'Una misma función se puede escribir, dibujar como circuito o listar en una tabla de verdad. Los postulados del álgebra de Boole permiten pasar de una expresión a otra más simple sin cambiar la tabla.',
    objetivos: ['Usar los postulados y los teoremas de De Morgan.', 'Pasar entre función, circuito y tabla de verdad.', 'Verificar una identidad y simplificar una función con álgebra.'],
    previas: ['tp3/compuertas'],
    contenido: () => [
      seccion('postulados', 'Postulados y propiedades',
        r('Cada propiedad tiene dos versiones, una con + y otra con ·: se obtiene una de la otra cambiando + por · y 0 por 1.'),
        tabla(['Propiedad', 'Con +', 'Con ·'], [
          ['Invariancia', 'A + 0 = A', 'A · 1 = A'],
          ['Respecto a su negación', 'A + A̅ = 1', 'A · A̅ = 0'],
          ['Acotamiento o anulación', 'A + 1 = 1', 'A · 0 = 0'],
          ['Idempotencia', 'A + A = A', 'A · A = A'],
          ['Doble negación', 'A̿ = A', ''],
          ['De Morgan', '(A + B)̅ = A̅ · B̅', '(A · B)̅ = A̅ + B̅'],
        ], { clase: 'mono' }),
        r('De Morgan se lee así: negar una suma es multiplicar las negaciones, y negar un producto es sumar las negaciones. Vale para cualquier cantidad de variables.'),
        verificador()),
      seccion('representaciones', 'Formas de representar lo mismo',
        r('Una función lógica, su circuito y su tabla de verdad son la misma cosa escrita de tres formas:'),
        lista([
          'De la función al circuito: cada operación es una compuerta; se dibuja de adentro hacia afuera de los paréntesis.',
          'Del circuito a la función: se escribe la salida de cada compuerta, de las entradas hacia la salida.',
          'De la función a la tabla: con n variables hay 2ⁿ filas; se escriben del 0 al 2ⁿ − 1 en binario y se evalúa la función en cada una.',
        ]),
        circuitoVivo()),
      seccion('simplificar', 'Simplificar con álgebra',
        r('Una función más simple es un circuito con menos compuertas: más barato y más rápido. La técnica es sacar factor común y aplicar las propiedades:'),
        formula("F = XYZ + X'Y + XYZ'"),
        formula("= XY(Z + Z') + X'Y        sacamos XY de común"),
        formula("= XY · 1 + X'Y = XY + X'Y        respecto a su negación, invariancia"),
        formula("= Y(X + X') = Y · 1 = Y        de nuevo"),
        r('Tres términos de tres variables quedaron en un solo cable. Comprobalo en el verificador de arriba con el botón “Una simplificación”. En la lección de Karnaugh vas a llegar al mismo resultado sin álgebra.')),
    ],
    comprobar: [
      { p: '¿Cuánto vale A + A̅?', o: ['A', '0', '1'], c: 2, e: 'Una de las dos siempre vale 1: propiedad respecto a su negación.' },
      { p: 'Por De Morgan, (A · B)̅ es igual a…', o: ['A̅ · B̅', 'A̅ + B̅', 'A + B'], c: 1, e: 'Negar un producto es sumar las negaciones.' },
      { p: '¿Cuántas filas tiene la tabla de verdad de una función de 4 variables?', o: ['8', '16', '4'], c: 1, e: '2⁴ = 16.' },
    ],
  },
  {
    id: 'canonicas', titulo: 'Formas canónicas',
    resumen: 'De cualquier tabla de verdad salen dos funciones equivalentes: la suma de los minitérminos de las filas con 1 y el producto de los maxitérminos de las filas con 0.',
    objetivos: ['Escribir la función canónica como suma de productos a partir de los 1.', 'Escribir la función canónica como producto de sumas a partir de los 0.', 'Usar la notación Σ y Π.'],
    previas: ['tp3/postulados'],
    contenido: () => [
      seccion('minterminos', 'Suma de productos: los minitérminos',
        lista([
          'Se miran las filas donde F vale 1.',
          'En cada fila, las variables que valen 0 van negadas y las que valen 1, sin negar.',
          'Se multiplican (AND) para formar el minitérmino, y se suman (OR) todos los minitérminos.',
        ]),
        r('Para la tabla de las diapositivas, con F = 1 en las filas 1, 3 y 7: F = A̅B̅C + A̅BC + ABC. En notación compacta, F(A,B,C) = Σ(1, 3, 7): la Σ indica la posición de los unos.')),
      seccion('maxiterminos', 'Producto de sumas: los maxitérminos',
        lista([
          'Se miran las filas donde F vale 0.',
          'En cada fila, las variables que valen 0 van sin negar y las que valen 1, negadas: al revés que en los minitérminos.',
          'Se suman (OR) para formar el maxitérmino, y se multiplican (AND) todos.',
        ]),
        r('En la misma tabla, F(A,B,C) = Π(0, 2, 4, 5, 6): la Π indica la posición de los ceros.'),
        confusion('Cada término lleva todas las variables',
          r('Un minitérmino o un maxitérmino tiene siempre todas las variables, negadas o no. Si falta una, ya no es la forma canónica: es una función simplificada.')),
        tablaEditable()),
    ],
    comprobar: [
      { p: 'En la fila A = 1, B = 0, C = 1 hay un 1. ¿Cuál es su minitérmino?', o: ['AB̅C', 'A̅BC̅', 'A + B̅ + C'], c: 0, e: 'B vale 0: va negada; A y C valen 1: van sin negar.' },
      { p: 'En la fila A = 1, B = 0, C = 1 hay un 0. ¿Cuál es su maxitérmino?', o: ['A + B̅ + C', 'A̅ + B + C̅', 'AB̅C'], c: 1, e: 'En los maxitérminos el 1 va negado y el 0 sin negar.' },
      { p: '¿Qué indica F(A,B,C) = Π(2)?', o: ['Que hay un 1 en la fila 2', 'Que el único 0 está en la fila 2', 'Que F tiene dos variables'], c: 1, e: 'Π lista los ceros; Σ, los unos.' },
    ],
  },
  {
    id: 'karnaugh', titulo: 'Simplificar con mapas de Karnaugh',
    resumen: 'Un mapa de Karnaugh acomoda la tabla de verdad para que las celdas vecinas difieran en una sola variable. Agrupando unos (o ceros) vecinos en bloques de 1, 2, 4, 8 o 16, se lee la función mínima sin hacer álgebra.',
    objetivos: ['Pasar una tabla o una función a un mapa de 2, 3 o 4 variables.', 'Agrupar unos para obtener la FminSP y ceros para la FminPS.', 'Reconocer adyacencias en los bordes y los implicantes esenciales.'],
    previas: ['tp3/canonicas'],
    contenido: () => [
      seccion('mapa', 'El mapa',
        r('Con n variables el mapa tiene 2ⁿ celdas, una por fila de la tabla de verdad. Las filas y columnas se numeran en orden de Gray, 00, 01, 11, 10, para que dos celdas vecinas cambien una sola variable.'),
        r('El mapa se puede doblar como un cilindro: la primera y la última columna también son vecinas, y lo mismo pasa con la primera y la última fila. En uno de 4 variables, hasta las cuatro esquinas forman un grupo.')),
      seccion('agrupar', 'Las reglas para agrupar',
        lista([
          'Los grupos tienen 1, 2, 4, 8 o 16 celdas (potencias de 2) y son rectangulares.',
          'Cada grupo tiene que ser lo más grande posible, y tiene que haber la menor cantidad posible de grupos.',
          'Los grupos se pueden superponer. Todos los unos (o los ceros) tienen que quedar en algún grupo.',
          'De cada grupo quedan las variables que no cambian dentro de él.',
        ]),
        mapaKarnaugh(),
        clave('Las cuatro funciones de un mapa',
          r('Desde un mapa salen la canónica como suma de productos (FCSP), la canónica como producto de sumas (FCPS), la mínima como suma de productos (FminSP, agrupando unos) y la mínima como producto de sumas (FminPS, agrupando ceros).')),
        nota('Un implicante es esencial cuando cubre algún uno que ningún otro grupo cubre: tiene que estar sí o sí en la función mínima. Lo pide el problema complementario 2.')),
    ],
    comprobar: [
      { p: '¿En qué orden se numeran las columnas de un mapa de 4 variables?', o: ['00, 01, 10, 11', '00, 01, 11, 10', '0, 1, 2, 3'], c: 1, e: 'En orden de Gray, para que las vecinas difieran en una sola variable.' },
      { p: '¿Puede un grupo tener 6 celdas?', o: ['Sí, si son vecinas', 'No: tiene que ser una potencia de 2', 'Solo en mapas de 4 variables'], c: 1, e: 'Los grupos son de 1, 2, 4, 8 o 16 celdas.' },
      { p: 'Un grupo de 4 unos en un mapa de 4 variables, ¿cuántas variables deja?', o: ['4', '2', '1'], c: 1, e: 'Un grupo de 2ᵏ celdas elimina k variables: 4 − 2 = 2.' },
    ],
  },
];
