// TP 2: sistemas de numeración posicional, operaciones, complementos y códigos.

import { h, vaciar } from '../nucleo/dom.js';
import { seccion, r, lista, confusion, clave, tabla, nota, widget, ayuda, definiciones, formula } from './redaccion.js';
import { segmentado, campo, numero, pasos, sup, sub } from '../widgets/comunes.js';
import { ochoBits, ascii } from '../widgets/byte.js';
import {
  DIGITOS, valorDe, divisionesSucesivas, agrupar, sumaEnColumna, restaEnColumna,
  sumarComplementos, bitsParaSigno, complemento1, complemento2, multiplicarBinario, bcd, desdeBcd,
} from '../numeros/numeros.js';

const entero = (t) => (/^\s*\d+\s*$/.test(t) ? Number(t) : NaN);
const conSigno = (n) => String(n).replace('-', '−');

// ——— Lección 1: posicional y cambios de base ———

function desarmador() {
  const valor = numero('*@#@*', { 'aria-label': 'Número' });
  const base = numero('3', { 'aria-label': 'Base', inputmode: 'numeric' });
  const simbolos = numero('@#*', { 'aria-label': 'Símbolos, de menor a mayor' });
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const b = entero(base.value);
    const sim = simbolos.value.trim() || DIGITOS;
    if (!(b >= 2 && b <= 16)) { vaciar(salida, h('p', { class: 'instr-error' }, 'La base va de 2 a 16.')); return; }
    if (sim.length < b) { vaciar(salida, h('p', { class: 'instr-error' }, `Una base ${b} necesita ${b} símbolos distintos.`)); return; }
    const res = valorDe(valor.value, b, sim);
    if (!res.ok) { vaciar(salida, h('p', { class: 'instr-error' }, res.error)); return; }
    vaciar(salida,
      h('div', { class: 'pesos' }, res.terminos.map((t) => h('div', { class: 'peso' },
        h('span', { class: 'peso-simbolo' }, t.simbolo),
        h('span', { class: 'peso-digito' }, `vale ${t.digito}`),
        h('span', { class: 'peso-pos' }, `pos. ${conSigno(t.posicion)}`),
        h('span', { class: 'peso-valor' }, `${t.digito} × ${b}${sup(t.posicion)}`)))),
      h('p', { class: 'cod-resumen' }, `${res.terminos.map((t) => `${t.digito} × ${b}${sup(t.posicion)}`).join(' + ')} = ${String(res.valor).replace('.', ',')}${sub(10)}`));
  };
  [valor, base, simbolos].forEach((x) => x.addEventListener('input', pintar));
  const ejemplo = (v, bb, s) => h('button', { type: 'button', class: 'chip-boton', onclick: () => { valor.value = v; base.value = bb; simbolos.value = s; pintar(); } }, `${v} (base ${bb})`);
  pintar();
  return widget('Dígito × base elevada a la posición',
    ayuda('Escribí un número en cualquier base de 2 a 16. Los símbolos van de menor a mayor: el primero vale 0. Con @#* armás el sistema del ejercicio 1.'),
    h('div', { class: 'fila-campos' }, campo('Número', valor), campo('Base', base), campo('Símbolos', simbolos)),
    h('div', { class: 'chips' }, ejemplo('*@#@*', '3', '@#*'), ejemplo('010110101', '2', '01'), ejemplo('B5', '16', DIGITOS), ejemplo('2D', '16', DIGITOS), ejemplo('0,101', '2', '01')),
    salida);
}

function divisiones() {
  let base = 2;
  const valor = numero('1502', { 'aria-label': 'Número decimal', inputmode: 'numeric' });
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const n = entero(valor.value);
    if (!Number.isFinite(n) || n > 2 ** 31) { vaciar(salida, h('p', { class: 'instr-error' }, 'Escribí un entero positivo.')); return; }
    const { pasos: ps, resultado } = divisionesSucesivas(n, base);
    vaciar(salida,
      h('div', { class: 'divisiones' },
        h('table', { class: 'tabla mono centrada' },
          h('thead', {}, h('tr', {}, ['Dividendo', `÷ ${base}`, 'Resto'].map((c) => h('th', { scope: 'col' }, c)))),
          h('tbody', {}, ps.map((p) => h('tr', {}, h('td', {}, String(p.dividendo)), h('td', {}, String(p.cociente)), h('td', { class: 'resto' }, DIGITOS[p.resto]))))),
        h('p', { class: 'divisiones-flecha' }, 'Los restos se leen de abajo hacia arriba ↑')),
      h('p', { class: 'cod-resumen' }, `${n}${sub(10)} = ${base === 2 ? '0' : ''}${resultado}${sub(base)}`),
      base === 2 ? h('p', { class: 'nota-caja' }, 'Se agrega un 0 adelante: es el bit de signo de un número positivo, como pide la cátedra.') : null);
  };
  valor.addEventListener('input', pintar);
  pintar();
  return widget('De decimal a otra base: divisiones sucesivas',
    segmentado([[2, 'A binario'], [8, 'A octal'], [16, 'A hexadecimal']], base, (b) => { base = b; pintar(); }, 'Base de destino'),
    campo('Número decimal', valor), salida);
}

function agrupador() {
  let k = 4;
  const valor = numero('010110101', { 'aria-label': 'Número binario' });
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const b = valor.value.trim();
    if (!/^[01]+$/.test(b)) { vaciar(salida, h('p', { class: 'instr-error' }, 'Solo ceros y unos.')); return; }
    const grupos = agrupar(b, k);
    vaciar(salida,
      h('div', { class: 'grupos' }, grupos.map((g) => h('div', { class: 'grupo' }, h('span', { class: 'grupo-bits' }, g.bits), h('span', { class: 'grupo-digito' }, g.digito)))),
      h('p', { class: 'cod-resumen' }, `${b}${sub(2)} = ${grupos.map((g) => g.digito).join('').replace(/^0+(?=.)/, '')}${sub(k === 4 ? 16 : 8)}`));
  };
  valor.addEventListener('input', pintar);
  pintar();
  return widget('De binario a hexadecimal u octal: agrupar',
    segmentado([[4, 'Grupos de 4 → hexadecimal'], [3, 'Grupos de 3 → octal']], k, (x) => { k = x; pintar(); }, 'Tamaño de los grupos'),
    campo('Número binario', valor), salida,
    h('p', { class: 'nota-caja' }, 'Se agrupa de derecha a izquierda; si al último grupo le faltan bits, se completa con ceros a la izquierda.'));
}

// ——— Lección 2: operaciones en columna ———

function enColumna() {
  let base = 2;
  let op = 'suma';
  const a = numero('011011', { 'aria-label': 'Primer número' });
  const b = numero('010101', { 'aria-label': 'Segundo número' });
  const error = h('p', { class: 'instr-error', 'aria-live': 'polite' });
  const contenedor = h('div');

  function armar() {
    const ta = a.value.trim().toUpperCase();
    const tb = b.value.trim().toUpperCase();
    const valido = (t) => t.length && [...t].every((c) => DIGITOS.indexOf(c) >= 0 && DIGITOS.indexOf(c) < base);
    if (!valido(ta) || !valido(tb)) { error.textContent = `Usá solo dígitos de la base ${base}.`; contenedor.replaceChildren(); return; }
    if (op === 'resta' && parseInt(ta, base) < parseInt(tb, base)) { error.textContent = 'Para restar en columna, el primero tiene que ser mayor o igual (los negativos van con complementos).'; contenedor.replaceChildren(); return; }
    error.textContent = '';
    const res = op === 'suma' ? sumaEnColumna(ta, tb, base) : restaEnColumna(ta, tb, base);
    const n = res.a.length;
    const lista = [];
    for (let i = n - 1; i >= 0; i--) {
      const x = DIGITOS.indexOf(res.a[i]);
      const y = DIGITOS.indexOf(res.b[i]);
      if (op === 'suma') {
        const c = res.acarreos[i + 1];
        const s = x + y + c;
        lista.push({ col: i, titulo: `Columna ${n - i}: ${res.a[i]} + ${res.b[i]}${c ? ` + ${c} que me llevaba` : ''} = ${s}`,
          texto: s >= base ? `${s} es mayor o igual que la base (${base}): resto la base, escribo ${DIGITOS[s - base]} y me llevo 1.` : `${s} es menor que la base: escribo ${DIGITOS[s]} y no me llevo nada.` });
      } else {
        const debe = i < n - 1 && res.prestamos[i + 1] ? 1 : 0;
        const xx = x - debe;
        lista.push({ col: i, titulo: `Columna ${n - i}: ${res.a[i]}${debe ? ' (prestó 1)' : ''} − ${res.b[i]}`,
          texto: res.prestamos[i] ? `${xx} − ${y} no se puede: pido la base, ${xx} + ${base} = ${xx + base}, y ${xx + base} − ${y} = ${xx + base - y}. El de la izquierda queda con uno menos.` : `${xx} − ${y} = ${xx - y}.` });
      }
    }
    if (op === 'suma' && res.acarreoFinal) lista.push({ col: -1, titulo: 'Acarreo final', texto: 'Sobra un 1 de la última columna: el resultado tiene un dígito más.' });
    lista.push({ col: null, titulo: `Resultado: ${op === 'suma' ? res.resultado : res.digitos}${sub(base)}`, texto: `En decimal: ${parseInt(ta, base)} ${op === 'suma' ? '+' : '−'} ${parseInt(tb, base)} = ${parseInt(op === 'suma' ? res.resultado : res.digitos, base)}. Comprobalo pasando a decimal, como sugiere el TP.` });

    // Una columna está hecha si el recorrido ya pasó por ella (se va de derecha a izquierda).
    const pintar = (k, lienzo, p) => {
      const hecha = (i) => p.col === null || p.col === -1 || i >= p.col;
      const celda = (i, contenido, extra = '') => h('span', { class: `columna-celda${i === p.col ? ' actual' : ''}${extra}` }, contenido);
      const fila = (rotulo, celdas, clase = '') => h('div', { class: `columna-fila ${clase}` }, h('span', { class: 'columna-rotulo' }, rotulo), celdas);
      const finalVisible = op === 'suma' && res.acarreoFinal && hecha(0);
      const marcas = op === 'suma'
        ? [celda(-1, finalVisible ? '1' : '', ' marca'), ...Array.from({ length: n }, (_, i) => celda(i, i < n - 1 && hecha(i + 1) && res.acarreos[i + 1] ? '1' : '', ' marca'))]
        : [celda(-1, '', ' marca'), ...Array.from({ length: n }, (_, i) => celda(i, hecha(i) && res.prestamos[i] ? `+${base}` : '', ' marca'))];
      lienzo.replaceChildren(h('div', { class: 'columna', style: `--n:${n + 1}` },
        fila(op === 'suma' ? 'me llevo' : 'pido', marcas, 'acarreos'),
        fila('', [celda(-1, ''), ...[...res.a].map((d, i) => celda(i, d))]),
        fila(op === 'suma' ? '+' : '−', [celda(-1, ''), ...[...res.b].map((d, i) => celda(i, d))], 'segundo'),
        fila('=', [celda(-1, finalVisible ? DIGITOS[res.acarreoFinal] : ''), ...[...res.digitos].map((d, i) => celda(i, hecha(i) ? d : ''))], 'resultado')));
    };
    contenedor.replaceChildren(pasos({ pasos: lista, pintar }));
  }
  const rearmar = armar;
  a.addEventListener('input', rearmar);
  b.addEventListener('input', rearmar);
  const ejemplos = [['011011', '010101', 2, 'suma'], ['0110', '0101', 2, 'suma'], ['FF0', '1457', 16, 'suma'], ['5C7', 'B2', 16, 'suma'], ['011011', '010101', 2, 'resta'], ['81A', '10F', 16, 'resta']];
  const selBase = segmentado([[2, 'Base 2'], [16, 'Base 16']], base, (x) => { base = x; rearmar(); }, 'Base');
  const selOp = segmentado([['suma', 'Sumar'], ['resta', 'Restar']], op, (x) => { op = x; rearmar(); }, 'Operación');
  armar();
  return widget('Sumar y restar en columna, paso a paso',
    h('div', { class: 'fila-segmentos' }, selBase, selOp),
    h('div', { class: 'fila-campos' }, campo('Primer número', a), campo('Segundo número', b)),
    h('div', { class: 'chips' }, ejemplos.map(([x, y, bb, o]) => h('button', {
      type: 'button', class: 'chip-boton',
      onclick: () => { a.value = x; b.value = y; base = bb; op = o; [...selBase.children].forEach((c, i) => c.setAttribute('aria-pressed', String([2, 16][i] === bb))); [...selOp.children].forEach((c, i) => c.setAttribute('aria-pressed', String(['suma', 'resta'][i] === o))); rearmar(); },
    }, `${x} ${o === 'suma' ? '+' : '−'} ${y}`))),
    error, contenedor);
}

function multiplicador() {
  const a = numero('01000101', { 'aria-label': 'Multiplicando' });
  const b = numero('01011', { 'aria-label': 'Multiplicador' });
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const x = a.value.trim();
    const y = b.value.trim();
    if (!/^[01]+$/.test(x) || !/^[01]+$/.test(y)) { vaciar(salida, h('p', { class: 'instr-error' }, 'Solo ceros y unos.')); return; }
    const { parciales, resultado } = multiplicarBinario(x, y);
    const ancho = Math.max(resultado.length, ...parciales.map((p) => p.length), x.length) + 1;
    const renglon = (t, clase = '') => h('span', { class: `mult-renglon ${clase}` }, t.padStart(ancho, ' '));
    vaciar(salida,
      h('pre', { class: 'mult' }, renglon(x), renglon(`× ${y}`.padStart(ancho, ' '), 'linea'), parciales.map((p, i) => renglon(p, i === parciales.length - 1 ? 'linea' : '')), renglon(resultado, 'total')),
      h('p', { class: 'cod-resumen' }, `${parseInt(x, 2)} × ${parseInt(y, 2)} = ${parseInt(resultado, 2)}`));
  };
  [a, b].forEach((x) => x.addEventListener('input', pintar));
  pintar();
  return widget('Multiplicar en binario (ejercicio 8)', ayuda('Por cada 1 del multiplicador se copia el multiplicando, corrido una posición más a la izquierda; por cada 0, una fila de ceros. Después se suma todo.'),
    h('div', { class: 'fila-campos' }, campo('Multiplicando', a), campo('Multiplicador', b)), salida);
}

// ——— Lección 3: complementos ———

const OPERACIONES = [['ab', 'A + B', 1, 1], ['amb', 'A + (−B)', 1, -1], ['mab', '(−A) + B', -1, 1], ['mamb', '(−A) + (−B)', -1, -1]];

function laboratorioComplementos() {
  let metodo = 'c2';
  let op = 'ab';
  let extra = 0;
  const A = numero('70', { 'aria-label': 'A', inputmode: 'numeric' });
  const B = numero('80', { 'aria-label': 'B', inputmode: 'numeric' });
  const salida = h('div', { 'aria-live': 'polite' });

  function bitsColumna(rotulo, bits, clase = '') {
    return h('div', { class: `comp-fila ${clase}` }, h('span', { class: 'comp-rotulo' }, rotulo), h('span', { class: 'comp-bits' }, [...bits].map((c, i) => h('span', { class: i === 0 ? 'signo' : '' }, c))));
  }

  function pintar() {
    const a = entero(A.value);
    const b = entero(B.value);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a > 100000 || b > 100000) { vaciar(salida, h('p', { class: 'instr-error' }, 'A y B son enteros positivos (el signo lo elegís con la operación).')); return; }
    const [, nombre, sa, sb] = OPERACIONES.find(([id]) => id === op);
    const base = Math.max(bitsParaSigno(a), bitsParaSigno(b));
    const n = base + extra;
    const x = sa * a;
    const y = sb * b;
    const res = sumarComplementos(x, y, n, metodo);
    const nombreC = metodo === 'c1' ? 'complemento a 1' : 'complemento a 2';
    const representacion = (v, letra) => {
      const pos = Math.abs(v).toString(2).padStart(n, '0');
      return v >= 0 ? `+${letra} = ${pos}` : `+${letra} = ${pos} → −${letra} = ${metodo === 'c1' ? complemento1(pos) : complemento2(pos)}`;
    };
    vaciar(salida,
      h('p', { class: 'comp-plan' }, `${nombre} = ${conSigno(x)} + ${y < 0 ? `(${conSigno(y)})` : y} = ${conSigno(x + y)} · ${n} bits con el de signo · ${nombreC}`),
      h('ul', { class: 'comp-repr' }, h('li', {}, representacion(x, 'A')), h('li', {}, representacion(y, 'B'))),
      h('div', { class: 'comp-suma' },
        bitsColumna('acarreos', res.suma.acarreos.slice(1).map((c) => (c ? '1' : ' ')).join(''), 'acarreos'),
        bitsColumna(x < 0 ? '−A' : 'A', res.ra),
        bitsColumna(y < 0 ? '+ (−B)' : '+ B', res.rb),
        h('div', { class: 'comp-fila final' }, h('span', { class: 'comp-rotulo' }, '='), h('span', { class: 'comp-bits' },
          res.suma.acarreoFinal ? h('span', { class: `acarreo-final ${metodo}` }, '1') : null,
          [...res.suma.digitos].map((c, i) => h('span', { class: i === 0 ? 'signo' : '' }, c))))),
      res.suma.acarreoFinal
        ? h('p', { class: `comp-acarreo ${metodo}` }, metodo === 'c1'
          ? `Hubo acarreo de la última columna: en C1 se suma a la columna menos significativa. ${res.suma.digitos} + 1 = ${res.bits}.`
          : 'Hubo acarreo de la última columna: en C2 se descarta.')
        : null,
      res.overflow
        ? h('div', { class: 'devolucion mal' },
          h('p', {}, h('strong', {}, 'Overflow. '), `Sumamos dos números ${res.ra[0] === '0' ? 'positivos y dio negativo' : 'negativos y dio positivo'}: el resultado no entra en ${n} bits.`),
          h('button', { type: 'button', class: 'boton chico', onclick: () => { extra += 1; pintar(); } }, 'Agregar un bit de signo a los dos'))
        : h('div', { class: 'devolucion ok' },
          h('p', {}, res.bits[0] === '0'
            ? [h('strong', {}, `Resultado: ${res.bits} = +${res.valor}. `), 'El bit de signo es 0: es positivo y se lee directo.']
            : [h('strong', {}, `Resultado: ${res.bits}. `), `El bit de signo es 1: está en ${nombreC}. Lo descomplementamos: ${res.positivo} = ${-res.valor}, así que el resultado es ${conSigno(res.valor)}.`])),
      extra > 0 ? h('button', { type: 'button', class: 'boton-texto', onclick: () => { extra = 0; pintar(); } }, `Volver a ${base} bits`) : null);
  }
  const cambiar = () => { extra = 0; pintar(); };
  [A, B].forEach((x) => x.addEventListener('input', cambiar));
  pintar();
  return widget('Laboratorio de complementos',
    ayuda('Elegí A, B y una de las cuatro operaciones del ejemplo de la cátedra. Los bits arrancan en lo justo para el mayor valor más el signo; si hay overflow, lo corregís agregando un bit.'),
    h('div', { class: 'fila-campos' }, campo('A', A), campo('B', B)),
    segmentado(OPERACIONES.map(([id, t]) => [id, t]), op, (x) => { op = x; extra = 0; pintar(); }, 'Operación'),
    segmentado([['c1', 'Complemento a 1'], ['c2', 'Complemento a 2']], metodo, (x) => { metodo = x; pintar(); }, 'Método'),
    salida);
}

// ——— Lección 4: códigos ———

function tresCodigos() {
  const valor = numero('8620', { 'aria-label': 'Número decimal', inputmode: 'numeric' });
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const n = entero(valor.value);
    if (!Number.isFinite(n) || n > 99999999) { vaciar(salida, h('p', { class: 'instr-error' }, 'Escribí un entero positivo.')); return; }
    const digitos = String(n).split('');
    vaciar(salida, definiciones([
      ['Binario', h('code', {}, `0${n.toString(2)}`)],
      ['BCD', h('span', { class: 'tetradas' }, bcd(n).map((t, i) => h('span', {}, h('code', {}, t), h('small', {}, digitos[i]))))],
      ['ASCII (7 bits)', h('span', { class: 'tetradas' }, digitos.map((d) => h('span', {}, h('code', {}, d.charCodeAt(0).toString(2).padStart(7, '0')), h('small', {}, `“${d}”`))))],
    ]));
  };
  valor.addEventListener('input', pintar);
  pintar();
  return widget('Un número, tres códigos (ejercicio 9)', campo('Número decimal', valor), salida,
    h('p', { class: 'nota-caja' }, 'En ASCII cada dígito es un carácter: el “8” es 0111000, no 1000.'));
}

function textoAscii() {
  const valor = h('input', { type: 'text', value: 'Ana', maxlength: '24', 'aria-label': 'Texto', spellcheck: 'false' });
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    vaciar(salida, h('div', { class: 'grupos' }, [...valor.value].map((c) => {
      const code = c.charCodeAt(0);
      return h('div', { class: `grupo${code > 127 ? ' malo' : ''}` }, h('span', { class: 'grupo-digito' }, c === ' ' ? '␣' : c), h('span', { class: 'grupo-bits' }, code > 127 ? 'no es ASCII' : code.toString(2).padStart(7, '0')), h('small', {}, code > 127 ? '' : `${code} · ${code.toString(16).toUpperCase()}₁₆`));
    })));
  };
  valor.addEventListener('input', pintar);
  pintar();
  return widget('Texto a ASCII', campo('Escribí algo', valor), salida,
    h('p', { class: 'nota-caja' }, 'Las mayúsculas van de 1000001 (A) a 1011010 (Z); las minúsculas son iguales pero con el bit 5 en 1: “a” es 1100001.'));
}

function bcdADecimal() {
  const valor = numero('100101110010', { 'aria-label': 'Número en BCD' });
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const res = desdeBcd(valor.value);
    if (!res.ok) { vaciar(salida, h('p', { class: 'instr-error' }, res.error)); return; }
    vaciar(salida,
      h('div', { class: 'grupos' }, res.tetradas.map((t) => h('div', { class: 'grupo' }, h('span', { class: 'grupo-bits' }, t), h('span', { class: 'grupo-digito' }, String(parseInt(t, 2)))))),
      definiciones([['Decimal', String(res.valor)], ['Binario', h('code', {}, `0${res.valor.toString(2)}`)], ['Hexadecimal', h('code', {}, `${res.valor.toString(16).toUpperCase()}₁₆`)]]));
  };
  valor.addEventListener('input', pintar);
  pintar();
  return widget('De BCD a decimal, binario y hexadecimal (ejercicio 10)', campo('Número en BCD', valor), salida);
}

function tablaAscii() {
  const detalle = h('p', { class: 'ascii-detalle', 'aria-live': 'polite' }, 'Tocá un carácter.');
  const filas = Array.from({ length: 16 }, (_, fila) => h('tr', {},
    h('th', { scope: 'row' }, fila.toString(2).padStart(4, '0')),
    Array.from({ length: 8 }, (_, col) => {
      const code = col * 16 + fila;
      const c = ascii(code);
      return h('td', {}, h('button', {
        type: 'button', class: `ascii-celda${code < 32 || code === 127 ? ' control' : ''}`,
        onclick: () => vaciar(detalle, h('strong', {}, c.texto), ` = ${code.toString(2).padStart(7, '0')} = ${code} = ${code.toString(16).toUpperCase()}₁₆ · ${c.detalle}`),
      }, code === 32 ? 'SP' : code < 32 || code === 127 ? c.texto : String.fromCharCode(code)));
    })));
  return widget('La tabla ASCII',
    ayuda('Las columnas son los bits B6 B5 B4; las filas, B3 B2 B1 B0. Un carácter se lee columna y después fila.'),
    h('div', { class: 'tabla-envoltura' }, h('table', { class: 'tabla ascii' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'B3–B0'), Array.from({ length: 8 }, (_, c) => h('th', { scope: 'col' }, c.toString(2).padStart(3, '0'))))),
      h('tbody', {}, filas))),
    detalle);
}

export const lecciones = [
  {
    id: 'posicional', titulo: 'Sistemas posicionales y cambios de base',
    resumen: 'En un sistema posicional cada dígito pesa según su lugar: una potencia de la base. Con esa idea se pasa de cualquier base a decimal, y con divisiones sucesivas o agrupando bits, de decimal o binario a cualquier otra.',
    objetivos: ['Reconocer las características de un sistema posicional.', 'Pasar de cualquier base a decimal y de decimal a cualquier base.', 'Pasar entre binario, octal y hexadecimal agrupando bits.'],
    previas: ['tp1/unidades'],
    contenido: () => [
      seccion('caracteristicas', 'Qué hace posicional a un sistema',
        lista([
          'Usa una cantidad finita de símbolos distintos: la base. El decimal tiene 10; el binario, 2; el octal, 8; el hexadecimal, 16.',
          'Tiene un símbolo para el cero, la ausencia de elementos.',
          'El primer número que se escribe con dos dígitos es la base: 10 en cualquier sistema.',
          'La posición importa: 35 y 53 tienen los mismos dígitos y no valen lo mismo.',
          'Cada posición pesa la base elevada a su número de posición, contando desde 0 a la derecha de la coma.',
        ]),
        r('La computadora usa binario porque sus circuitos tienen dos estados: prendido o apagado, 1 o 0. El octal y el hexadecimal se usan porque se relacionan directo con el binario (8 = 2³ y 16 = 2⁴) y escriben lo mismo con menos dígitos.'),
        tabla(['Base 2', 'Base 8', 'Base 10', 'Base 16'], Array.from({ length: 16 }, (_, i) => [i.toString(2).padStart(4, '0'), i.toString(8), String(i), i.toString(16).toUpperCase()]), { clase: 'mono centrada', titulo: 'Equivalencias de 0 a 15' }),
        nota('Al escribir un número, poné la base como subíndice: 10₂ es dos, 10₁₀ es diez y 10₁₆ es dieciséis.')),
      seccion('a-decimal', 'De cualquier base a decimal',
        formula('dígito × base^posición + dígito × base^posición + … = resultado en base 10'),
        r('Las posiciones empiezan en 0 a la derecha y crecen hacia la izquierda; después de la coma son negativas. Los pesos binarios conviene saberlos: 128, 64, 32, 16, 8, 4, 2, 1, y después de la coma 0,5, 0,25, 0,125 y 0,0625.'),
        desarmador(),
        confusion('2D₁₆ no es 213',
          r('D vale 13, pero no se escribe “13” al lado del 2: 2 × 16¹ + 13 × 16⁰ = 32 + 13 = 45₁₀.'))),
      seccion('desde-decimal', 'De decimal a otra base',
        r('Se divide sucesivamente por la base de destino hasta que el cociente sea 0. Los restos, leídos desde el último hacia el primero, son los dígitos del resultado.'),
        divisiones()),
      seccion('agrupar', 'Entre binario, octal y hexadecimal',
        r('Como 16 = 2⁴, cada dígito hexadecimal son exactamente 4 bits; como 8 = 2³, cada dígito octal son 3. Por eso no hace falta pasar por decimal: alcanza con agrupar.'),
        agrupador(),
        r('El camino inverso es igual de directo: cada dígito hexadecimal se reemplaza por sus 4 bits. 4A6₁₆ = 0100 1010 0110₂.'),
        nota('El decimal, en cambio, no se relaciona directo con el hexadecimal: para ir de uno al otro se usan divisiones sucesivas o se pasa por binario.')),
    ],
    comprobar: [
      { p: '¿Cuánto vale 01001101₂ en decimal?', o: ['77', '154', '1101'], c: 0, e: '64 + 8 + 4 + 1 = 77.' },
      { p: '¿Cómo se escribe 0101101012 en hexadecimal?', o: ['5A1', 'B5', '2D5'], c: 1, e: 'Grupos de 4 desde la derecha: 0000 1011 0101 → 0 B 5.' },
      { p: 'Al pasar 39 a binario por divisiones sucesivas, ¿cómo se leen los restos?', o: ['Del primero al último', 'Del último al primero', 'En cualquier orden'], c: 1, e: 'El último resto es el dígito más significativo: 39 = 100111₂.' },
    ],
  },
  {
    id: 'operaciones', titulo: 'Sumar, restar y multiplicar en otras bases',
    resumen: 'Se suma y se resta igual que en decimal: cuando el resultado llega a la base, me llevo 1; cuando no alcanza, pido la base prestada. En binario, multiplicar es copiar y correr.',
    objetivos: ['Sumar en binario y en hexadecimal con acarreos.', 'Restar en binario y en hexadecimal pidiendo la base.', 'Multiplicar números binarios.'],
    previas: ['tp2/posicional'],
    contenido: () => [
      seccion('sumar', 'Sumar: me llevo la base',
        r('En decimal, 7 + 6 = 13: como 13 es mayor que la base, se resta la base, se escribe 3 y uno se “lleva” 1. En cualquier base es lo mismo, con su base:'),
        tabla(['A', 'B', 'Suma', 'Me llevo'], [['0', '0', '0', '0'], ['0', '1', '1', '0'], ['1', '0', '1', '0'], ['1', '1', '0', '1']], { clase: 'mono centrada', titulo: 'Suma de dos bits' }),
        r('En hexadecimal se piensa en decimal y se traduce: B + 9 = 11 + 9 = 20; 20 − 16 = 4, escribo 4 y me llevo 1.'),
        confusion('Igual cantidad de dígitos',
          r('Para sumar o restar, los números tienen que tener la misma cantidad de dígitos. Si no, se completan con ceros a la izquierda.'))),
      seccion('restar', 'Restar: pido la base',
        r('Cuando el dígito de arriba es menor que el de abajo, se le pide prestado al de la izquierda: el de arriba suma la base y el que prestó queda con uno menos. Si el de al lado no puede prestar, se le pide al siguiente que pueda.'),
        enColumna()),
      seccion('multiplicar', 'Multiplicar en binario',
        r('La tabla es la más corta posible: 0 × 0 = 0 × 1 = 1 × 0 = 0, y 1 × 1 = 1. Por eso cada producto parcial es una copia del multiplicando o una fila de ceros.'),
        multiplicador()),
      seccion('alu', 'La ALU no resta',
        clave('Lo que viene',
          r('La ALU no tiene un circuito de restar: para restar, complementa el número negativo y suma. Por eso la próxima lección es tan importante: en el TP 6 vas a armar el sumador, y con complementos ese mismo sumador también resta.'))),
    ],
    comprobar: [
      { p: '¿Cuánto es 1 + 1 + 1 en binario?', o: ['3', '11', '10'], c: 1, e: '1 + 1 + 1 = 3 = 11₂: escribo 1 y me llevo 1.' },
      { p: 'En hexadecimal, B − F no se puede en una columna. ¿Qué se hace?', o: ['Se pide la base: 11 + 16 − 15 = 12 = C', 'Se escribe un negativo', 'Se pide 10 prestado'], c: 0, e: 'La base que se pide es 16, no 10.' },
      { p: '¿Cuántos productos parciales tiene 01111011 × 010011?', o: ['6, uno por bit del multiplicador', '8, uno por bit del multiplicando', '2'], c: 0, e: 'Un producto parcial por cada bit del multiplicador.' },
    ],
  },
  {
    id: 'complementos', titulo: 'Complementos y la resta como suma',
    resumen: 'Los negativos se guardan complementados: en complemento a 1 se invierten los bits y en complemento a 2, además, se suma 1. Así la resta se convierte en una suma, y el overflow se detecta mirando los signos.',
    objetivos: ['Representar negativos en signo y magnitud, complemento a 1 y complemento a 2.', 'Restar como suma de complementos, con la regla del acarreo de cada método.', 'Detectar el overflow y corregirlo agregando un bit de signo.'],
    previas: ['tp2/operaciones'],
    contenido: () => [
      seccion('signo', 'Signo y magnitud, y por qué no alcanza',
        r('La primera idea es reservar el bit de la izquierda para el signo: 0 es más y 1 es menos. Así +18 = 00010010 y −18 = 10010010.'),
        lista(['Para sumar y restar hay que mirar los signos y comparar magnitudes: el circuito se complica.', 'El cero tiene dos representaciones: +0 = 00000000 y −0 = 10000000.']),
        r('Por eso las computadoras guardan los negativos complementados. En los dos complementos el signo sigue siendo el dígito más significativo.')),
      seccion('c1-c2', 'Complemento a 1 y complemento a 2',
        definiciones([
          ['Complemento a la base menos 1 (C1)', 'Se resta cada dígito de la base menos uno. En binario, cambiar 0 por 1 y 1 por 0. En decimal: el C1 de 022 es 999 − 022 = 977.'],
          ['Complemento a la base (C2)', 'Se resta el número de 10ˣ (x dígitos, con el de signo). En binario: copiar de derecha a izquierda hasta el primer 1 inclusive y después invertir. En decimal: el C2 de 035 es 1000 − 035 = 965.'],
        ]),
        tabla(['Valor', 'Positivo', 'C1', 'C2'], [['3', '011', '100', '101'], ['6', '0110', '1001', '1010'], ['45', '0101101', '1010010', '1010011']], { clase: 'mono centrada' }),
        confusion('Siempre desde un positivo bien escrito',
          r('Para complementar hay que partir del binario positivo con su bit de signo en 0. Complementar 101101 sin el 0 adelante da otro número.'))),
      seccion('por-que', 'Por qué restar es sumar el complemento',
        r('Sean M y S dos números de 4 dígitos y D = M − S. Si se suma 10⁴ a los dos lados:'),
        formula('D + 10000 = M + (10000 − S) = M + C2(S)'),
        formula('D + 10000 = M + (9999 − S) + 1 = M + C1(S) + 1'),
        r('El 10000 que sobra es el acarreo que sale de la última columna. En C2 se descarta y listo. En C1 falta sumar 1, que es justamente ese acarreo: por eso en C1 el acarreo final se suma a la columna menos significativa.')),
      seccion('reglas', 'Las reglas, y el overflow',
        h('ol', {},
          h('li', {}, 'Calcular cuántos bits hacen falta para el mayor valor, más el de signo. Los dos números con la misma cantidad.'),
          h('li', {}, 'Los positivos empiezan en 0. Complementar solo los que se restan; quedan empezando en 1.'),
          h('li', {}, 'Sumar todo, incluido el bit de signo. En C1, si hay acarreo final se suma a la derecha; en C2 se descarta.'),
          h('li', {}, 'Si el resultado empieza en 1 es negativo: se descomplementa para leer su valor.')),
        clave('Overflow',
          r('Si dos positivos dan negativo, o dos negativos dan positivo, el resultado no entra en los bits elegidos. Se corrige agregando a ambos números un nuevo bit de signo y volviendo a sumar.')),
        laboratorioComplementos()),
    ],
    comprobar: [
      { p: '¿Cuál es el C2 de 0110?', o: ['1001', '1010', '0110'], c: 1, e: 'Copio hasta el primer 1 desde la derecha (10) e invierto el resto (01 → 10): 1010.' },
      { p: 'En C1, si la suma deja un acarreo en la última columna…', o: ['se descarta', 'se suma a la columna menos significativa', 'hay overflow'], c: 1, e: 'Es el +1 que falta en M + C1(S) + 1. En C2, en cambio, se descarta.' },
      { p: 'Con 8 bits, 70 + 80 da 10010110. ¿Qué pasó?', o: ['Nada: es 150', 'Overflow: dos positivos dieron negativo', 'Hay que descartar el acarreo'], c: 1, e: 'El bit de signo quedó en 1. Con 9 bits, 001000110 + 001010000 = 010010110 = 150.' },
    ],
  },
  {
    id: 'codigos', titulo: 'Códigos BCD y ASCII',
    resumen: 'No todo es binario puro: BCD guarda cada dígito decimal en 4 bits y ASCII asigna un código de 7 bits a cada letra, número y símbolo. Los mismos bits pueden significar cosas distintas.',
    objetivos: ['Codificar y decodificar números en BCD.', 'Distinguir BCD de binario.', 'Codificar texto en ASCII y leer la tabla.'],
    previas: ['tp2/posicional'],
    contenido: () => [
      seccion('bcd', 'BCD: un dígito, cuatro bits',
        r('El código de tétradas BCD representa solo dígitos decimales, del 0 al 9, cada uno con 4 bits. Las combinaciones de 1010 a 1111 no se usan y se llaman pseudotétradas.'),
        tabla(['Número', 'BCD', 'Binario'], [['130', '0001 0011 0000', '010000010'], ['8620', '1000 0110 0010 0000', '010000110101100']], { clase: 'mono' }),
        confusion('BCD no es binario',
          r('130 en BCD son tres tétradas, una por dígito: 0001 0011 0000. En binario es 10000010. Son patrones distintos para el mismo número.')),
        bcdADecimal()),
      seccion('ascii', 'ASCII: letras con 7 bits',
        r('Muchas aplicaciones necesitan letras, números y símbolos, no solo valores. El código estándar es ASCII (American Standard Code for Information Interchange): usa 7 bits y codifica 128 caracteres. Según el TP, 94 son gráficos (26 mayúsculas, 26 minúsculas, 10 dígitos y 32 símbolos) y 34 son de control, que no se imprimen y sirven para dar formato o controlar la transmisión.'),
        tablaAscii(),
        textoAscii()),
      seccion('juntos', 'Mismos bits, distintas lecturas',
        r('Un mismo número decimal da tres patrones distintos según el código. Y un mismo patrón de bits se puede leer de muchas formas: depende de quién lo interprete.'),
        tresCodigos(),
        ochoBits({ enlaces: false })),
    ],
    comprobar: [
      { p: '¿Qué es 1011 en BCD?', o: ['El 11', 'Una pseudotétrada: no representa un dígito', 'El 1 y el 1'], c: 1, e: 'BCD llega hasta 1001 (9).' },
      { p: '¿Cuántos bits usa ASCII por carácter?', o: ['7', '8', '16'], c: 0, e: '7 bits alcanzan para 2⁷ = 128 caracteres.' },
      { p: 'El carácter “5” en ASCII, ¿es 0000101?', o: ['Sí', 'No: es 0110101', 'No: es 0101'], c: 1, e: 'Los dígitos empiezan en 0110000 (“0”); el 0000101 es un carácter de control.' },
    ],
  },
];
