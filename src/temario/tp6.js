// TP 6: circuitos combinacionales (sumadores, decodificador, MUX, DEMUX) y secuenciales (biestables, flip-flops, registros).

import { h, s, texto, vaciar } from '../nucleo/dom.js';
import { seccion, r, lista, confusion, clave, tabla, nota, widget, ayuda, definiciones, formula } from './redaccion.js';
import { segmentado, bit } from '../widgets/comunes.js';
import { circuitosVivos } from '../widgets/circuitos.js';
import { decodificador } from '../widgets/decodificador.js';

// ——— Lección 1: sumadores ———

function sumador4() {
  const A = [0, 1, 1, 0];
  const B = [0, 0, 1, 1];
  let restar = false;
  const bitsA = h('div', { class: 'fila-bits' });
  const bitsB = h('div', { class: 'fila-bits' });
  const dibujo = h('div', { class: 'circuito-marco' });
  const resumen = h('p', { class: 'cod-resumen', 'aria-live': 'polite' });

  function pintar() {
    bitsA.replaceChildren(h('span', { class: 'fila-rotulo' }, 'A'), ...A.map((v, i) => bit(`A${3 - i}`, v, () => { A[i] ^= 1; pintar(); }, { chico: true })));
    bitsB.replaceChildren(h('span', { class: 'fila-rotulo' }, 'B'), ...B.map((v, i) => bit(`B${3 - i}`, v, () => { B[i] ^= 1; pintar(); }, { chico: true })));
    // Índice 0 = bit menos significativo.
    const a = [...A].reverse();
    const b = [...B].reverse().map((x) => (restar ? 1 - x : x));
    const c = [restar ? 1 : 0];
    const sum = [];
    for (let i = 0; i < 4; i++) {
      sum[i] = a[i] ^ b[i] ^ c[i];
      c[i + 1] = (a[i] & b[i]) | (c[i] & (a[i] ^ b[i]));
    }
    const piezas = [];
    for (let i = 0; i < 4; i++) {
      const x = 470 - i * 140;
      piezas.push(
        s('path', { class: `cable v${a[i]}`, d: `M${x + 22},34 V90` }), texto(x + 22, 26, `A${i}=${a[i]}`, { 'text-anchor': 'middle' }),
        s('path', { class: `cable v${b[i]}`, d: `M${x + 68},34 V90` }), texto(x + 68, 26, restar ? `B̅${i}=${b[i]}` : `B${i}=${b[i]}`, { 'text-anchor': 'middle' }),
        s('g', { class: 'sumador-bloque' }, s('rect', { x, y: 90, width: 90, height: 66 }), texto(x + 45, 128, 'SC', { 'text-anchor': 'middle' })),
        s('path', { class: `cable v${sum[i]}`, d: `M${x + 45},156 V200` }), texto(x + 45, 220, `S${i}=${sum[i]}`, { 'text-anchor': 'middle', class: `etiqueta-salida v${sum[i]}` }),
        s('path', { class: `cable acarreo v${c[i]}`, d: `M${x + 90 + (i === 0 ? 40 : 50)},123 H${x + 90}` }));
    }
    piezas.push(s('path', { class: `cable acarreo v${c[4]}`, d: 'M50,123 H14' }), texto(14, 112, `C4=${c[4]}`, { class: `etiqueta-salida v${c[4]}` }), texto(608, 112, `C0=${c[0]}`, { 'text-anchor': 'end' }));
    vaciar(dibujo, s('svg', { class: 'sumador', viewBox: '0 0 620 236', role: 'img', 'aria-label': `Sumador de 4 bits: sale ${sum.slice().reverse().join('')} con acarreo ${c[4]}` }, piezas));
    const va = parseInt(A.join(''), 2);
    const vb = parseInt(B.join(''), 2);
    const res = sum.slice().reverse().join('');
    if (!restar) resumen.textContent = `${A.join('')} + ${B.join('')} = ${c[4]}${res}: ${va} + ${vb} = ${va + vb}${c[4] ? ' (el acarreo C4 es el quinto bit)' : ''}.`;
    else {
      const signo = (bits) => (bits[0] === '1' ? parseInt(bits, 2) - 16 : parseInt(bits, 2));
      resumen.textContent = `Restar = sumar el complemento a 2: ${A.join('')} + ${b.slice().reverse().join('')} + 1 = ${res} (C4 = ${c[4]} se descarta). Con signo: ${signo(A.join(''))} − ${signo(B.join(''))} = ${signo(res)}${signo(A.join('')) - signo(B.join('')) !== signo(res) ? ', pero hay overflow: no entra en 4 bits' : ''}.`;
    }
  }
  pintar();
  return widget('Sumador de 4 bits con sumadores completos (ejercicio 3)',
    ayuda('El acarreo de cada sumador completo (SC) entra al siguiente. En modo restar, cada bit de B pasa invertido y C0 = 1: es sumar el complemento a 2, como en el TP 2.'),
    segmentado([[false, 'Sumar'], [true, 'Restar (A − B)']], restar, (v) => { restar = v; pintar(); }, 'Operación'),
    bitsA, bitsB, dibujo, resumen);
}

// ——— Lección 2: MUX y DEMUX ———

function selector() {
  let modo = 'mux';
  let n = 2;
  let sel = [0, 1, 0];
  let datos = [1, 0, 1, 1, 0, 1, 0, 0];
  let entradaDemux = 1;
  const controles = h('div');
  const dibujo = h('div', { class: 'circuito-marco' });
  const resumen = h('p', { class: 'cod-resumen', 'aria-live': 'polite' });

  function pintar() {
    const m = 2 ** n;
    const k = parseInt(sel.slice(0, n).join(''), 2);
    vaciar(controles,
      h('div', { class: 'fila-bits' }, h('span', { class: 'fila-rotulo' }, 'Selección'), sel.slice(0, n).map((v, i) => bit(String.fromCharCode(65 + i), v, () => { sel[i] ^= 1; pintar(); }, { chico: true }))),
      modo === 'mux'
        ? h('div', { class: 'fila-bits' }, h('span', { class: 'fila-rotulo' }, 'Entradas'), datos.slice(0, m).map((v, i) => bit(`I${i}`, v, () => { datos[i] ^= 1; pintar(); }, { chico: true })))
        : h('div', { class: 'fila-bits' }, h('span', { class: 'fila-rotulo' }, 'Entrada'), bit('I', entradaDemux, () => { entradaDemux ^= 1; pintar(); }, { chico: true })));
    const alto = Math.max(200, m * 34 + 40);
    const paso = (alto - 40) / m;
    const yDe = (i) => 20 + paso * i + paso / 2;
    const piezas = [];
    const x0 = 150; const x1 = 290;
    const forma = modo === 'mux' ? `M${x0},10 L${x1},50 L${x1},${alto - 50} L${x0},${alto - 10} Z` : `M${x0},50 L${x1},10 L${x1},${alto - 10} L${x0},${alto - 50} Z`;
    piezas.push(s('path', { class: 'selector-cuerpo', d: forma }), texto((x0 + x1) / 2, alto / 2 + 5, modo === 'mux' ? `MUX ${m}×1` : `DEMUX 1×${m}`, { 'text-anchor': 'middle', class: 'selector-nombre' }));
    for (let i = 0; i < m; i++) {
      const y = yDe(i);
      const activo = i === k;
      if (modo === 'mux') {
        piezas.push(s('path', { class: `cable v${datos[i]}${activo ? ' elegido' : ''}`, d: `M40,${y} H${x0}` }), texto(32, y + 5, `I${i}=${datos[i]}`, { 'text-anchor': 'end' }));
        if (activo) piezas.push(s('path', { class: `cable interno v${datos[i]}`, d: `M${x0},${y} L${x1},${alto / 2}` }));
      } else {
        const v = activo ? entradaDemux : 0;
        piezas.push(s('path', { class: `cable v${v}${activo ? ' elegido' : ''}`, d: `M${x1},${y} H${x1 + 110}` }), texto(x1 + 118, y + 5, `S${i}=${v}`, { class: activo ? `etiqueta-salida v${v}` : '' }));
        if (activo) piezas.push(s('path', { class: `cable interno v${v}`, d: `M${x0},${alto / 2} L${x1},${y}` }));
      }
    }
    if (modo === 'mux') {
      const v = datos[k];
      piezas.push(s('path', { class: `cable v${v}`, d: `M${x1},${alto / 2} H${x1 + 90}` }), texto(x1 + 98, alto / 2 + 5, `S=${v}`, { class: `etiqueta-salida v${v}` }));
      resumen.textContent = `Selección ${sel.slice(0, n).join('')} = ${k}: la salida copia I${k}, que vale ${v}.`;
    } else {
      piezas.push(s('path', { class: `cable v${entradaDemux}`, d: `M60,${alto / 2} H${x0}` }), texto(52, alto / 2 + 5, `I=${entradaDemux}`, { 'text-anchor': 'end' }));
      resumen.textContent = `Selección ${sel.slice(0, n).join('')} = ${k}: la entrada sale por S${k}; las demás salidas valen 0.`;
    }
    for (let j = 0; j < n; j++) {
      const x = x0 + 30 + j * 32;
      piezas.push(s('path', { class: `cable control v${sel[j]}`, d: `M${x},${alto + 26} V${alto - 18}` }), texto(x, alto + 40, `${String.fromCharCode(65 + j)}=${sel[j]}`, { 'text-anchor': 'middle' }));
    }
    vaciar(dibujo, s('svg', { class: 'selector', viewBox: `0 0 ${x1 + 170} ${alto + 50}`, role: 'img', 'aria-label': resumen.textContent }, piezas));
  }
  pintar();
  return widget('Multiplexor y demultiplexor (ejercicios 7 y 8)',
    ayuda('El multiplexor elige una de 2ⁿ entradas y la copia en su única salida; el demultiplexor hace lo inverso. Las n líneas de selección van a un decodificador interno.'),
    h('div', { class: 'fila-segmentos' },
      segmentado([['mux', 'Multiplexor'], ['demux', 'Demultiplexor']], modo, (v) => { modo = v; pintar(); }, 'Circuito'),
      segmentado([[2, '4 entradas o salidas'], [3, '8']], n, (v) => { n = v; pintar(); }, 'Tamaño')),
    controles, dibujo, resumen);
}

// ——— Lección 3: secuenciales ———

const TIPOS_FF = [
  ['sr', 'Celda biestable SR'], ['ffsr', 'Flip-flop SR'], ['ffd', 'Flip-flop D'], ['me', 'Maestro-esclavo D'],
];

function laboratorioFlipFlops() {
  let tipo = 'sr';
  const e = { S: 0, R: 0, D: 0, CK: 0 };
  let Q = 0;
  let Qm = 0;
  let prohibido = false;
  let historia = [];
  const controles = h('div', { class: 'fila-bits' });
  const estado = h('div', { class: 'ff-estado', 'aria-live': 'polite' });
  const onda = h('div', { class: 'circuito-marco' });

  const senales = () => (tipo === 'sr' ? ['S', 'R', 'Q'] : tipo === 'ffsr' ? ['CK', 'S', 'R', 'Q'] : tipo === 'ffd' ? ['CK', 'D', 'Q'] : ['CK', 'D', 'Qm', 'Q']);

  function evaluarFF() {
    prohibido = false;
    const habilitado = tipo === 'sr' || e.CK === 1;
    if (tipo === 'sr' || tipo === 'ffsr') {
      if (!habilitado) return;
      if (e.S && e.R) { prohibido = true; return; }
      if (e.S) Q = 1; else if (e.R) Q = 0;
    } else if (tipo === 'ffd') {
      if (e.CK) Q = e.D;
    } else {
      if (e.CK) Qm = e.D; else Q = Qm;
    }
  }

  function registrar() { historia.push({ ...e, Q, Qm, prohibido }); if (historia.length > 24) historia.shift(); }

  function pintar() {
    vaciar(controles, senales().filter((x) => !['Q', 'Qm'].includes(x)).map((x) => bit(x, e[x], () => { e[x] ^= 1; evaluarFF(); registrar(); pintar(); })),
      tipo !== 'sr' ? h('button', { type: 'button', class: 'boton chico', onclick: () => { e.CK = 1; evaluarFF(); registrar(); e.CK = 0; evaluarFF(); registrar(); pintar(); } }, 'Pulso de reloj') : null);
    const regla = tipo === 'sr' ? 'S = 1 guarda un 1, R = 1 guarda un 0, con los dos en 0 conserva Q, y S = R = 1 no está permitido.'
      : tipo === 'ffsr' ? 'Igual que la celda biestable, pero solo cambia mientras CK = 1.'
        : tipo === 'ffd' ? 'Mientras CK = 1, lo que hay en D pasa a Q. Con CK = 0, Q no cambia.'
          : 'Con CK = 1 el maestro copia D (Qm) y el esclavo no se mueve; con CK = 0 el esclavo copia al maestro y recién ahí cambia Q.';
    vaciar(estado,
      h('div', { class: 'regs' }, tipo === 'me' ? h('div', { class: 'reg' }, h('span', { class: 'reg-nombre' }, 'Qm (maestro)'), h('span', { class: 'reg-valor' }, String(Qm))) : null,
        h('div', { class: `reg grande${Q ? ' cambia' : ''}` }, h('span', { class: 'reg-nombre' }, 'Q'), h('span', { class: 'reg-valor' }, String(Q))),
        h('div', { class: 'reg' }, h('span', { class: 'reg-nombre' }, 'Q̅'), h('span', { class: 'reg-valor' }, String(1 - Q)))),
      prohibido ? h('p', { class: 'devolucion mal' }, h('strong', {}, 'S = R = 1: '), 'combinación no permitida (X en la tabla). El circuito queda en un estado indefinido.') : null,
      h('p', { class: 'nota-caja' }, regla));
    const filas = senales();
    const W = 26;
    const piezas = [];
    filas.forEach((nombre, f) => {
      const y = 16 + f * 40;
      piezas.push(texto(4, y + 18, nombre, { class: 'onda-nombre' }));
      let d = '';
      historia.forEach((p, t) => {
        const v = p[nombre];
        const yy = y + (v ? 4 : 28);
        d += t === 0 ? `M44,${yy}` : ` V${yy}`;
        d += ` H${44 + (t + 1) * W}`;
      });
      if (d) piezas.push(s('path', { class: `onda ${nombre === 'Q' ? 'q' : nombre === 'CK' ? 'ck' : ''}`, d }));
    });
    vaciar(onda, historia.length
      ? s('svg', { class: 'cronograma', viewBox: `0 0 ${44 + 24 * W + 10} ${16 + filas.length * 40}`, role: 'img', 'aria-label': 'Cronograma de las señales' }, piezas)
      : h('p', { class: 'nota-caja' }, 'Cambiá las entradas: cada cambio se dibuja en el cronograma.'));
  }

  const cambiarTipo = (t) => { tipo = t; Object.assign(e, { S: 0, R: 0, D: 0, CK: 0 }); Q = 0; Qm = 0; historia = []; registrar(); pintar(); };
  registrar();
  pintar();
  return widget('Laboratorio de biestables y flip-flops (ejercicios 9 a 13)',
    ayuda('Elegí un circuito y jugá con sus entradas. El cronograma registra cada cambio: así se ve cuándo cambia Q y cuándo no.'),
    segmentado(TIPOS_FF, tipo, cambiarTipo, 'Circuito'),
    controles, estado, onda,
    h('button', { type: 'button', class: 'boton-texto', onclick: () => { historia = []; registrar(); pintar(); } }, 'Borrar el cronograma'));
}

function registroParalelo() {
  const D = [1, 0, 1, 1];
  let carga = 1;
  let Q = [0, 0, 0, 0];
  const salida = h('div');
  const pintar = () => {
    vaciar(salida,
      h('div', { class: 'fila-bits' }, h('span', { class: 'fila-rotulo' }, 'Entradas'), D.map((v, i) => bit(`D${3 - i}`, v, () => { D[i] ^= 1; pintar(); }, { chico: true })),
        h('span', { class: 'separador' }), bit('Carga', carga, () => { carga ^= 1; pintar(); }, { chico: true }),
        h('button', { type: 'button', class: 'boton chico', onclick: () => { if (carga) Q = [...D]; pintar(); } }, 'Pulso de reloj')),
      h('div', { class: 'registro' }, Q.map((v, i) => h('div', { class: `registro-ff v${v}` }, h('small', {}, `FF ${3 - i}`), h('span', {}, String(v))))),
      h('p', { class: 'nota-caja' }, carga ? 'Carga = 1: en el próximo pulso los cuatro flip-flops copian sus entradas a la vez.' : 'Carga = 0: el pulso no cambia nada, el registro conserva su valor.'));
  };
  pintar();
  return widget('Registro paralelo de 4 bits (ejercicio 14)', salida);
}

export const lecciones = [
  {
    id: 'sumadores', titulo: 'Circuitos combinacionales: los sumadores',
    resumen: 'En un circuito combinacional las salidas dependen solo de las entradas. Se diseña en cuatro pasos, y el primer ejemplo es el que hace todas las cuentas de la CPU: el sumador.',
    objetivos: ['Seguir los cuatro pasos de diseño de un circuito combinacional.', 'Obtener el semisumador y el sumador completo.', 'Armar un sumador de 4 bits y explicar cómo resta con complemento a 2.'],
    previas: ['tp3/karnaugh', 'tp2/complementos'],
    contenido: () => [
      seccion('combinacionales', 'Qué es un circuito combinacional',
        r('Es un arreglo de compuertas lógicas con un conjunto de entradas y de salidas, donde las salidas dependen solo de las entradas de ese momento. Se describe con una tabla de verdad o con una función booleana por cada salida.'),
        h('ol', {},
          h('li', {}, 'Asignar letras a las variables de entrada y de salida.'),
          h('li', {}, 'Armar la tabla de verdad que relaciona entradas y salidas.'),
          h('li', {}, 'Obtener la función simplificada de cada salida.'),
          h('li', {}, 'Dibujar el circuito.')),
        r('Los circuitos combinacionales típicos son el semisumador, el sumador completo, el decodificador, el multiplexor y el demultiplexor.')),
      seccion('semisumador', 'El semisumador',
        r('Suma dos números de 1 bit, A y B, y produce la suma S y el acarreo C. Como cada salida tiene pocos unos, las funciones salen directo de los minitérminos:'),
        formula("S = A'B + AB' = A ⊕ B        C = A · B"),
        circuitosVivos({ titulo: 'El semisumador por dentro (ejercicio 1)', variables: ['A', 'B'], salidas: [['S', 'A^B'], ['C', 'AB']] })),
      seccion('completo', 'El sumador completo',
        r('Suma tres bits: A, B y el acarreo que viene de la columna anterior (C). Es lo que hace falta para sumar números de más de un bit, columna por columna como en el TP 2.'),
        formula('S = A ⊕ B ⊕ C        Cf = AB + AC + BC = AB + C(A ⊕ B)'),
        circuitosVivos({ titulo: 'El sumador completo', variables: ['A', 'B', 'C'], salidas: [['S', 'A^B^C'], ['Cf', 'AB + C(A^B)']] }),
        nota('La segunda forma de Cf es la que se arma con dos semisumadores y una OR (ejercicio 2): el primero suma A y B; el segundo, ese resultado y C; la OR junta los dos acarreos.')),
      seccion('cuatro-bits', 'Un sumador de 4 bits',
        r('Se conectan cuatro sumadores completos en cascada: el acarreo de cada uno entra al siguiente. Es la base de la ALU del TP 7.'),
        sumador4()),
    ],
    comprobar: [
      { p: '¿Qué diferencia al sumador completo del semisumador?', o: ['Tiene una salida más', 'Suma también el acarreo que viene de la columna anterior', 'Usa compuertas NAND'], c: 1, e: 'El semisumador suma 2 bits; el completo, 3.' },
      { p: 'En un semisumador, A = 1 y B = 1. ¿Cuánto valen S y C?', o: ['S = 1, C = 0', 'S = 0, C = 1', 'S = 1, C = 1'], c: 1, e: '1 + 1 = 10₂: escribo 0 y me llevo 1.' },
      { p: '¿Cómo resta un sumador?', o: ['No puede', 'Sumando el complemento a 2: B invertido y acarreo inicial en 1', 'Con un circuito aparte'], c: 1, e: 'Invertir B da su C1; el acarreo inicial en 1 suma el 1 que falta para el C2.' },
    ],
  },
  {
    id: 'selectores', titulo: 'Decodificador, multiplexor y demultiplexor',
    resumen: 'Tres circuitos para elegir: el decodificador activa una sola salida, el multiplexor deja pasar una de varias entradas y el demultiplexor manda una entrada a una de varias salidas.',
    objetivos: ['Diseñar un decodificador n × 2ⁿ y explicar para qué se usa.', 'Explicar cómo un multiplexor elige una entrada.', 'Explicar cómo un demultiplexor distribuye una entrada.'],
    previas: ['tp6/sumadores'],
    contenido: () => [
      seccion('decodificador', 'El decodificador',
        r('Tiene n entradas y 2ⁿ salidas; para cada combinación de las entradas, solo una salida vale 1. Hay de 2 × 4, 3 × 8, 4 × 16 y, en general, n × 2ⁿ. Se usan para armar multiplexores, demultiplexores, la ALU y las memorias ROM y RAM.'),
        circuitosVivos({ titulo: 'Decodificador 2 × 4 por dentro', ayuda: 'Cada salida es un minitérmino: S0 = A̅B̅, S1 = A̅B, S2 = AB̅ y S3 = AB.', variables: ['A', 'B'], salidas: [['S0', "A'B'"], ['S1', "A'B"], ['S2', "AB'"], ['S3', 'AB']] }),
        decodificador({ n: 3, titulo: 'Decodificador octal, 3 × 8 (ejercicio 6)' })),
      seccion('mux', 'Multiplexor y demultiplexor',
        definiciones([
          ['Multiplexor 2ⁿ × 1', '2ⁿ entradas de información, n de selección y una salida. Cada combinación de la selección habilita una sola entrada, que aparece en la salida.'],
          ['Demultiplexor 1 × 2ⁿ', 'Una entrada de información, n de selección y 2ⁿ salidas. La selección elige por cuál salida aparece la entrada.'],
        ]),
        formula("MUX 4×1: S = A'B'·I0 + A'B·I1 + AB'·I2 + AB·I3"),
        r('Cada término es un minitérmino de la selección (una salida del decodificador) multiplicado por su entrada. Por eso la selección se hace con un decodificador.'),
        selector(),
        clave('Lo vas a ver en la CPU',
          r('Los multiplexores son los que deciden por dónde viaja cada dato en el camino de datos de ARCH-32: si a la ALU entra un registro o un inmediato, o si al banco de registros vuelve el resultado de la ALU o un dato de memoria (TP 7 y 8).'))),
    ],
    comprobar: [
      { p: '¿Cuántas salidas tiene un decodificador 4 × 16 en 1 a la vez?', o: ['Una', 'Cuatro', 'Dieciséis'], c: 0, e: 'Para cada combinación de entradas, una sola salida vale 1.' },
      { p: 'Un multiplexor de 8 entradas, ¿cuántas líneas de selección necesita?', o: ['8', '3', '1'], c: 1, e: '2³ = 8.' },
      { p: '¿Qué hace un demultiplexor 1 × 4 con selección 10?', o: ['Copia la entrada en S2 y deja las demás en 0', 'Suma las entradas', 'Copia I2 en la salida'], c: 0, e: 'La última opción describe un multiplexor.' },
    ],
  },
  {
    id: 'secuenciales', titulo: 'Circuitos secuenciales: biestables, flip-flops y registros',
    resumen: 'En un circuito secuencial la salida depende también de lo que pasó antes: la salida se realimenta. Así se guarda un bit, y con varios flip-flops sincronizados por el reloj se arma un registro.',
    objetivos: ['Explicar la celda biestable y su tabla de funcionamiento.', 'Distinguir el flip-flop SR, el D y el maestro-esclavo.', 'Describir un registro paralelo y la diferencia entre combinacional y secuencial.'],
    previas: ['tp6/selectores'],
    contenido: () => [
      seccion('memoria', 'Un circuito que recuerda',
        r('En los circuitos secuenciales las salidas dependen de las entradas y de las salidas en instantes anteriores (el estado interno). Eso implica una realimentación: la salida vuelve a entrar.'),
        r('Una celda biestable puede estar en dos estados, 0 o 1, y en ausencia de entradas recuerda el último: es una memoria de 1 bit. Sus entradas son activar (S, set), desactivar (R, reset) y el estado actual Q; su salida es el estado futuro Q+.'),
        tabla(['S', 'R', 'Q+', 'Qué hace'], [['0', '0', 'Q', 'Conserva el estado anterior'], ['0', '1', '0', 'Almacena un 0 (desactiva)'], ['1', '0', '1', 'Almacena un 1 (activa)'], ['1', '1', 'X', 'No permitido']], { clase: 'mono' }),
        nota('Las diapositivas la arman con compuertas OR y después muestran una forma equivalente con NAND, que es la que se usa para los flip-flops.')),
      seccion('reloj', 'El reloj y los flip-flops',
        r('La señal de reloj es una onda cuadrada que alterna entre 0 y 1. Coordina a los circuitos, en especial a los biestables. Según el diseño, se activan en el flanco ascendente, en el descendente o en ambos: las memorias DDR SDRAM usan los dos.'),
        definiciones([
          ['Flip-flop SR', 'Una celda biestable con entrada de reloj: la misma tabla, pero solo cambia de estado cuando CK = 1.'],
          ['Flip-flop D', 'Un SR con sus entradas unidas por una NOT: una sola entrada D con el valor a guardar. Cuando CK = 1, D pasa a Q.'],
          ['Maestro-esclavo', 'Dos flip-flops: con CK = 1 se habilita el maestro y se deshabilita el esclavo; la salida recién cambia cuando CK = 0 y funciona el esclavo.'],
        ]),
        laboratorioFlipFlops()),
      seccion('registros', 'Registros',
        r('Un flip-flop maestro-esclavo tipo D guarda 1 bit. Un registro es un conjunto de esos flip-flops sincronizados por el reloj, más compuertas que controlan cuándo y cómo se transfiere la información.'),
        r('En un registro paralelo todos los flip-flops se leen o se escriben a la vez: con CK = 1 y Carga = 1 entran los valores a todos los maestros, y con CK = 0 salen por los esclavos. Alcanza un solo pulso de reloj para cargar.'),
        registroParalelo(),
        clave('Combinacional o secuencial (ejercicio 15)',
          r('Un combinacional no tiene memoria: con las mismas entradas da siempre la misma salida. Un secuencial tiene estado: con las mismas entradas puede dar salidas distintas según lo que pasó antes. La ROM y la ALU son combinacionales; los registros y la RAM, secuenciales (TP 7).'))),
    ],
    comprobar: [
      { p: 'En una celda biestable, S = 0 y R = 0. ¿Qué pasa con Q?', o: ['Va a 0', 'Conserva su valor', 'Va a 1'], c: 1, e: 'Es justamente lo que la hace una memoria.' },
      { p: 'En un flip-flop D, ¿cuándo pasa D a Q?', o: ['Siempre', 'Cuando CK = 1', 'Cuando D = 1'], c: 1, e: 'Con CK = 0 el flip-flop ignora a D.' },
      { p: 'En un maestro-esclavo, ¿cuándo cambia la salida Q?', o: ['Cuando CK = 1', 'Cuando CK vuelve a 0', 'Nunca'], c: 1, e: 'Con CK = 1 se carga el maestro; con CK = 0 el esclavo lo copia a la salida.' },
    ],
  },
];
