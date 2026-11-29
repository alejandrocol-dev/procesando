// TP 4: del programa al código máquina, la máquina de Von Neumann y la computadora IAS.

import { h, s, texto, vaciar } from '../nucleo/dom.js';
import { seccion, r, lista, confusion, clave, tabla, nota, widget, ayuda, definiciones, formula } from './redaccion.js';
import { segmentado, campo, numero, pasos } from '../widgets/comunes.js';
import { decodificador } from '../widgets/decodificador.js';
import { ensamblar, simular, palabraHex, INSTRUCCIONES, bin, hex } from '../ias/ias.js';

// ——— Lección 1: del programa a los bits ———

const ETAPAS = [
  { id: 'alto', nombre: 'Alto nivel', contenido: 'c = a + b;' },
  { id: 'asm', nombre: 'Assembler', contenido: 'LOAD M(867)\nADD M(562)\nSTOR M(778)' },
  { id: 'maq', nombre: 'Código máquina', contenido: '00000001 001101100011\n00000101 001000110010\n00100001 001100001010' },
  { id: 'disco', nombre: 'Ejecutable', contenido: 'programa en disco' },
  { id: 'mem', nombre: 'Memoria', contenido: '0: 01363 05232\n1: 2130A 00000' },
  { id: 'cpu', nombre: 'CPU', contenido: 'una instrucción\npor vez' },
];
const RECORRIDO_PROGRAMA = [
  { etapa: 0, titulo: 'Escribís el programa en un lenguaje de alto nivel', texto: 'c = a + b no dice nada de registros ni de direcciones: es independiente de la arquitectura.' },
  { etapa: 1, titulo: 'Momento de compilado', texto: 'El compilador lo traduce a assembler, que ya depende de la CPU: en la IAS, cargar a en el acumulador, sumarle b y guardar el resultado en c.' },
  { etapa: 2, titulo: 'Momento de ensamblado', texto: 'El ensamblador traduce cada instrucción a su código máquina: a cada instrucción en assembler le corresponde un único código. En la IAS, 8 bits de código de operación y 12 de dirección.' },
  { etapa: 3, titulo: 'Momento de enlace', texto: 'El programa se une con lo que necesite (bibliotecas, otros módulos) y queda un ejecutable guardado en el disco.' },
  { etapa: 4, titulo: 'Momento de la carga', texto: 'El sistema operativo copia el programa en lenguaje máquina del disco a la memoria. En la IAS entran dos instrucciones por palabra.' },
  { etapa: 5, titulo: 'Momento de la ejecución', texto: 'La CPU trae de memoria una instrucción por vez, junto con los datos que necesita, y los resultados vuelven a memoria. Es el ciclo de instrucción.' },
];

function delProgramaALaMemoria() {
  return widget('Del programa en alto nivel a la CPU', pasos({
    pasos: RECORRIDO_PROGRAMA,
    pintar: (i, lienzo, p) => {
      lienzo.replaceChildren(h('ol', { class: 'etapas' }, ETAPAS.map((e, k) => h('li', { class: k === p.etapa ? 'actual' : k < p.etapa ? 'hecha' : '' },
        h('span', { class: 'etapa-nombre' }, e.nombre), h('pre', {}, k <= p.etapa ? e.contenido : '·')))));
    },
  }));
}

const MEMORIAS = [['64 KB', 2 ** 16], ['1 MB', 2 ** 20], ['128 MB', 2 ** 27], ['4 GB', 2 ** 32]];

function formatoDeInstruccion() {
  const cantidad = numero('3', { 'aria-label': 'Cantidad de instrucciones', inputmode: 'numeric' });
  let memoria = 2 ** 27;
  const operacion = h('select', { 'aria-label': 'Instrucción' });
  const direccion = numero('900', { 'aria-label': 'Dirección', inputmode: 'numeric' });
  const salida = h('div', { 'aria-live': 'polite' });
  const nombres = ['Sumar', 'Leer de memoria', 'Escribir en memoria'];
  let elegida = 1;
  const pintar = () => {
    const n = Number(cantidad.value);
    if (!(n >= 2 && n <= 256)) { vaciar(salida, h('p', { class: 'instr-error' }, 'Entre 2 y 256 instrucciones.')); return; }
    const bc = Math.ceil(Math.log2(n));
    const bd = Math.log2(memoria);
    if (elegida >= n) elegida = 0;
    const actual = elegida;
    operacion.replaceChildren(...Array.from({ length: n }, (_, i) => h('option', { value: String(i), selected: i === actual }, `${i} = ${bin(i, bc)} · ${nombres[i] ?? `Instrucción ${i}`}`)));
    const d = Number(direccion.value);
    const dirOk = Number.isInteger(d) && d >= 0 && d < memoria;
    vaciar(salida,
      h('p', {}, `${n} instrucciones → 2${'⁰¹²³⁴⁵⁶⁷⁸⁹'[bc]} = ${2 ** bc} ≥ ${n}: el código de operación necesita ${bc} bits. La memoria tiene 2^${bd} bytes: la dirección necesita ${bd} bits.`),
      h('div', { class: 'formato' },
        h('div', { class: 'formato-campo codop', style: `flex-grow:${Math.max(bc, 3)}` }, h('span', {}, 'CODOP'), h('small', {}, `${bc} bits · qué operación`)),
        h('div', { class: 'formato-campo dir', style: `flex-grow:${bd}` }, h('span', {}, 'DIRECCIÓN'), h('small', {}, `${bd} bits · dónde está el dato`))),
      h('p', { class: 'nota-caja' }, `Formato de ${bc + bd} bits, con una dirección por instrucción.`),
      dirOk ? h('p', { class: 'cod-resumen' }, h('code', {}, `${bin(actual, bc)} ${bin(d, bd)}`), actual === 1 ? `  ·  en assembler IAS: LOAD M(${d})` : '')
        : h('p', { class: 'instr-error' }, `La dirección va de 0 a ${(memoria - 1).toLocaleString('es-AR')}.`));
  };
  [cantidad, direccion].forEach((x) => x.addEventListener('input', pintar));
  operacion.addEventListener('change', () => { elegida = Number(operacion.value); pintar(); });
  pintar();
  return widget('Diseñar un formato de instrucción (ejercicio 21)',
    ayuda('Una máquina hipotética con 3 instrucciones (sumar, leer y escribir) y 128 MB de memoria. Cambiá los datos y mirá cómo cambia el formato.'),
    h('div', { class: 'fila-campos' }, campo('Instrucciones', cantidad)),
    segmentado(MEMORIAS.map(([t, v]) => [v, t]), memoria, (v) => { memoria = v; pintar(); }, 'Tamaño de la memoria'),
    h('div', { class: 'fila-campos' }, campo('Codificar la instrucción', operacion), campo('con la dirección', direccion)),
    salida);
}

// ——— Lección 2: la máquina de Von Neumann ———

const FICHAS_VN = {
  mar: ['MAR', 'Registro de dirección de memoria: guarda la dirección de la palabra que se va a leer o escribir.'],
  deco: ['Decodificador', 'Un circuito de n entradas y 2ⁿ salidas: con la dirección del MAR activa una sola salida, la de la palabra elegida.'],
  rom: ['ROM', 'Memoria de solo lectura (TP 9).'],
  ram: ['RAM', 'La memoria de lectura y escritura: palabras identificadas por su dirección, cada una con un dato o una instrucción.'],
  mbr: ['MBR', 'Registro temporal de memoria: guarda la palabra que llega de la memoria o la que se va a escribir.'],
  ir: ['IR', 'Registro de instrucción: guarda la instrucción que se está ejecutando.'],
  decouc: ['Decodificador de la UC', 'Interpreta el código de operación del IR para saber qué hacer.'],
  ctrl: ['Circuitos lógicos de control', 'Generan las señales de control, por el bus de control, para cada paso del ciclo.'],
  pc: ['PC', 'Contador de programa: la dirección de la próxima instrucción.'],
  ac: ['AC', 'Acumulador: guarda un operando y el resultado de la ALU.'],
  alu: ['ALU', 'Unidad aritmético-lógica: procesa los datos.'],
  es: ['E/S', 'Entrada y salida, con sus registros INPR (entrada) y OUTR (salida).'],
  bdir: ['Bus de direcciones', 'Lleva direcciones desde la CPU hacia la memoria. La memoria nunca genera direcciones.'],
  bdat: ['Bus de datos', 'Lleva datos e instrucciones entre la memoria, la CPU y la E/S, en los dos sentidos.'],
  bctrl: ['Bus de control', 'Lleva las órdenes de la Unidad de Control: leer o escribir (R/W), qué operación hace la ALU, etc.'],
};

function bloque(id, x, y, w, a, rotulo, { vertical = false, clase = '' } = {}) {
  const cx = x + w / 2;
  const cy = y + a / 2;
  return s('g', { class: `vn-bloque ${clase}`, 'data-id': id, tabindex: '0', role: 'button', 'aria-label': FICHAS_VN[id]?.[0] ?? rotulo },
    s('rect', { x, y, width: w, height: a }),
    vertical ? texto(cx, cy + 5, rotulo, { 'text-anchor': 'middle', transform: `rotate(-90 ${cx} ${cy})` }) : texto(cx, cy + 5, rotulo, { 'text-anchor': 'middle' }));
}

function diagramaVN() {
  return s('svg', { class: 'vn', viewBox: '0 0 760 560', role: 'group', 'aria-label': 'Máquina de Von Neumann' },
    s('defs', {}, s('marker', { id: 'vn-flecha', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '4', markerHeight: '4', orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 Z' }))),
    s('rect', { class: 'vn-cpu', x: 452, y: 64, width: 264, height: 342 }), texto(700, 398, 'CPU', { class: 'vn-rotulo', 'text-anchor': 'end' }),
    s('g', { class: 'vn-bus dir', 'data-id': 'bdir', tabindex: '0', role: 'button', 'aria-label': 'Bus de direcciones' },
      s('path', { d: 'M700,150 C750,150 750,36 690,36 H90 C38,36 38,250 66,250', 'marker-end': 'url(#vn-flecha)' }), texto(380, 28, 'BUS DE DIRECCIONES', { 'text-anchor': 'middle' })),
    s('g', { class: 'vn-bus datos', 'data-id': 'bdat', tabindex: '0', role: 'button', 'aria-label': 'Bus de datos' },
      s('path', { d: 'M306,300 H464', 'marker-start': 'url(#vn-flecha)', 'marker-end': 'url(#vn-flecha)' }),
      s('path', { d: 'M385,300 V145 H464', 'marker-end': 'url(#vn-flecha)' }),
      s('path', { d: 'M385,300 V444', 'marker-end': 'url(#vn-flecha)' }),
      texto(392, 230, 'BUS DE DATOS', { transform: 'rotate(90 392 230)' })),
    s('g', { class: 'vn-bus control', 'data-id': 'bctrl', tabindex: '0', role: 'button', 'aria-label': 'Bus de control' },
      [540, 570, 600, 630, 660].map((x) => s('path', { d: `M${x},210 V258` })),
      s('path', { d: 'M480,210 V228 H440 V420 H200 V384' }), s('path', { d: 'M440,420 V448' }),
      texto(706, 238, 'BUS DE CONTROL', { 'text-anchor': 'end' }), texto(208, 412, 'R/W')),
    bloque('mar', 66, 90, 34, 290, 'MAR', { vertical: true }), bloque('deco', 100, 90, 34, 290, 'DECODIFICADOR', { vertical: true }),
    bloque('rom', 134, 90, 134, 60, 'ROM'), bloque('ram', 134, 150, 134, 230, 'RAM', { clase: 'grande' }), bloque('mbr', 268, 90, 34, 290, 'MBR', { vertical: true }),
    bloque('ir', 466, 80, 28, 130, 'IR', { vertical: true }), bloque('decouc', 494, 80, 28, 130, 'DECOD.', { vertical: true }),
    bloque('ctrl', 522, 80, 150, 130, 'CONTROL'), bloque('pc', 672, 80, 28, 130, 'PC', { vertical: true }),
    bloque('ac', 466, 262, 32, 128, 'AC', { vertical: true }), bloque('alu', 498, 262, 202, 128, 'A.L.U.', { clase: 'grande' }),
    bloque('es', 260, 448, 210, 96, 'E/S  ·  INPR  ·  OUTR'));
}

export const REGS_VN = ['PC', 'MAR', 'MBR', 'IR', 'AC'];
export const CICLO_VN = [
  { titulo: 'Arranque: PC = 100', texto: 'En la dirección 100 está LOAD M(500) y en la 101, ADD M(501). En 500 hay un 3 y en 501, un 2.', luz: ['pc'], regs: { PC: 100, MAR: '—', MBR: '—', IR: '—', AC: 0 }, cambia: ['PC'] },
  { titulo: 'Búsqueda: MAR ← PC', texto: 'La dirección de la instrucción viaja por el bus de direcciones hasta el MAR.', luz: ['pc', 'bdir', 'mar'], regs: { MAR: 100 }, cambia: ['MAR'] },
  { titulo: 'Búsqueda: se lee la memoria', texto: 'La UC pide una lectura por el bus de control (R/W); el decodificador activa la palabra 100.', luz: ['ctrl', 'bctrl', 'deco', 'ram'] },
  { titulo: 'Búsqueda: MBR ← M(MAR)', texto: 'La palabra-instrucción sale de la memoria y queda en el MBR.', luz: ['ram', 'mbr'], regs: { MBR: 'LOAD M(500)' }, cambia: ['MBR'] },
  { titulo: 'Búsqueda: IR ← MBR, y PC + 1', texto: 'La instrucción viaja por el bus de datos hasta el IR. El PC pasa a 101 para la próxima.', luz: ['mbr', 'bdat', 'ir', 'pc'], regs: { IR: 'LOAD M(500)', PC: 101 }, cambia: ['IR', 'PC'] },
  { titulo: 'Decodificación', texto: 'El decodificador de la UC interpreta el código de operación: hay que cargar el acumulador con un dato de memoria.', luz: ['ir', 'decouc', 'ctrl'] },
  { titulo: 'Ejecución: MAR ← dirección del IR', texto: 'La parte de dirección de la instrucción, 500, va al MAR por el bus de direcciones.', luz: ['ir', 'bdir', 'mar'], regs: { MAR: 500 }, cambia: ['MAR'] },
  { titulo: 'Ejecución: MBR ← M(500)', texto: 'Otra lectura: ahora sale una palabra-dato, el 3.', luz: ['bctrl', 'deco', 'ram', 'mbr'], regs: { MBR: 3 }, cambia: ['MBR'] },
  { titulo: 'Ejecución: AC ← MBR', texto: 'El dato viaja por el bus de datos hasta el acumulador. Termina el primer ciclo de instrucción.', luz: ['mbr', 'bdat', 'ac'], regs: { AC: 3 }, cambia: ['AC'] },
  { titulo: 'Segundo ciclo: búsqueda de ADD M(501)', texto: 'Se repiten los pasos de búsqueda con PC = 101: MAR ← 101, MBR ← M(101), IR ← MBR y PC ← 102.', luz: ['pc', 'bdir', 'mar', 'ram', 'mbr', 'bdat', 'ir'], regs: { MAR: 101, MBR: 'ADD M(501)', IR: 'ADD M(501)', PC: 102 }, cambia: ['MAR', 'MBR', 'IR', 'PC'] },
  { titulo: 'Ejecución: MBR ← M(501)', texto: 'Se decodifica ADD, la dirección 501 va al MAR y se lee el 2.', luz: ['ir', 'bdir', 'mar', 'ram', 'mbr'], regs: { MAR: 501, MBR: 2 }, cambia: ['MAR', 'MBR'] },
  { titulo: 'Ejecución: la ALU suma', texto: 'El MBR entra a la ALU por el bus de datos y la UC le ordena sumar: AC ← AC + MBR = 3 + 2 = 5.', luz: ['mbr', 'bdat', 'alu', 'ac', 'bctrl', 'ctrl'], regs: { AC: 5 }, cambia: ['AC'] },
];

function maquinaVonNeumann() {
  const svg = diagramaVN();
  const ficha = h('div', { class: 'vn-ficha', 'aria-live': 'polite' }, h('p', { class: 'zoom-ficha-vacia' }, 'Tocá un bloque o un bus para ver qué hace.'));
  const elegir = (id) => {
    svg.querySelectorAll('[data-id]').forEach((g) => g.classList.toggle('elegido', g.dataset.id === id));
    const [t, d] = FICHAS_VN[id];
    vaciar(ficha, h('p', { class: 'zoom-ficha-titulo' }, t), h('p', {}, d));
  };
  svg.querySelectorAll('[data-id]').forEach((g) => {
    g.addEventListener('click', () => elegir(g.dataset.id));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(g.dataset.id); } });
  });
  return widget('La máquina de Von Neumann', ayuda('Redibujada a partir del esquema de la cátedra. Las flechas gruesas son rutas de datos; las finas, rutas de control.'), h('div', { class: 'vn-marco' }, svg, ficha));
}

function cicloVonNeumann() {
  const svg = diagramaVN();
  const regs = h('div', { class: 'regs' });
  let acumulado = {};
  return widget('El ciclo de instrucción, paso a paso', h('div', { class: 'vn-marco solo' }, svg), regs, pasos({
    pasos: CICLO_VN,
    pintar: (i) => {
      acumulado = {};
      CICLO_VN.slice(0, i + 1).forEach((p) => Object.assign(acumulado, p.regs ?? {}));
      const p = CICLO_VN[i];
      svg.querySelectorAll('[data-id]').forEach((g) => g.classList.toggle('activo', p.luz.includes(g.dataset.id)));
      regs.replaceChildren(...REGS_VN.map((nombre) => h('div', { class: `reg${(p.cambia ?? []).includes(nombre) ? ' cambia' : ''}` }, h('span', { class: 'reg-nombre' }, nombre), h('span', { class: 'reg-valor' }, String(acumulado[nombre] ?? '—')))));
    },
  }));
}

const HIPOTETICA = [
  { titulo: 'Paso 1: IR ← M(300)', texto: 'El PC vale 300. Se carga en el IR el contenido de esa dirección, 1940 (en hexadecimal: cada dígito son 4 bits).', pc: '300', ir: '1940', ac: '', mem: {}, marca: '300' },
  { titulo: 'Paso 2: AC ← M(940)', texto: 'El primer dígito, 1 = 0001, dice “cargar el AC desde memoria”. Los 12 bits restantes son la dirección 940. El AC queda en 0003 y el PC pasa a 301.', pc: '301', ir: '1940', ac: '0003', mem: {}, marca: '940' },
  { titulo: 'Paso 3: IR ← M(301)', texto: 'Se capta la siguiente instrucción, 5941.', pc: '301', ir: '5941', ac: '0003', mem: {}, marca: '301' },
  { titulo: 'Paso 4: AC ← AC + M(941)', texto: '5 = 0101: “sumar al AC un dato de memoria”, de la dirección 941. 0003 + 0002 = 0005, y el PC pasa a 302.', pc: '302', ir: '5941', ac: '0005', mem: {}, marca: '941' },
  { titulo: 'Paso 5: IR ← M(302)', texto: 'Se capta la siguiente instrucción, 2941.', pc: '302', ir: '2941', ac: '0005', mem: {}, marca: '302' },
  { titulo: 'Paso 6: M(941) ← AC', texto: '2 = 0010: “almacenar el AC en memoria”, en la 941. Ahí queda 0005 y el PC pasa a 303. Fueron 3 instrucciones y 3 ciclos de instrucción.', pc: '303', ir: '2941', ac: '0005', mem: { 941: '0005' }, marca: '941' },
];

function maquinaHipotetica() {
  const base = { 300: '1940', 301: '5941', 302: '2941', 940: '0003', 941: '0002' };
  return widget('La máquina hipotética de Stallings (ejercicio 22)',
    ayuda('Instrucciones de 16 bits: 4 de código (1 = cargar AC, 2 = guardar AC, 5 = sumar al AC) y 12 de dirección.'),
    pasos({
      pasos: HIPOTETICA,
      pintar: (i, lienzo, p) => {
        const mem = { ...base, ...p.mem };
        lienzo.replaceChildren(h('div', { class: 'hipo' },
          h('div', { class: 'hipo-mem' }, h('p', { class: 'hipo-titulo' }, 'Memoria'), h('table', { class: 'tabla mono' }, h('tbody', {}, Object.entries(mem).map(([d, v]) => h('tr', { class: d === p.marca ? 'actual' : '' }, h('th', { scope: 'row' }, d), h('td', {}, v)))))),
          h('div', { class: 'hipo-cpu' }, h('p', { class: 'hipo-titulo' }, 'Registros de la CPU'),
            ['pc', 'ac', 'ir'].map((k) => h('div', { class: 'reg' }, h('span', { class: 'reg-nombre' }, k.toUpperCase()), h('span', { class: 'reg-valor' }, p[k] || '—'))))));
      },
    }));
}

// ——— Lección 3: la IAS ———

function palabraIAS() {
  let vista = 'instr';
  const salida = h('div');
  const pintar = () => {
    const campos = vista === 'instr'
      ? [['codop', 8, 'Código de op.', '0-7'], ['dir', 12, 'Dirección', '8-19'], ['codop', 8, 'Código de op.', '20-27'], ['dir', 12, 'Dirección', '28-39']]
      : [['signo', 1, 'Signo', '0'], ['magnitud', 39, 'Magnitud', '1-39']];
    vaciar(salida,
      h('div', { class: 'palabra40' }, campos.map(([clase, bits, nombre, rango]) => h('div', { class: `palabra-campo ${clase}`, style: `flex-grow:${bits}` }, h('span', {}, nombre), h('small', {}, `${bits} bits · ${rango}`)))),
      vista === 'instr'
        ? h('p', { class: 'nota-caja' }, 'Instrucción izquierda (bits 0 a 19) e instrucción derecha (20 a 39). Con 12 bits de dirección alcanza para 2¹² = 4096 posiciones: sobra para las 1000 palabras.')
        : h('p', { class: 'nota-caja' }, 'Un número: 1 bit de signo y 39 de magnitud.'));
  };
  pintar();
  return widget('La palabra de 40 bits', segmentado([['instr', 'Palabra de instrucciones'], ['dato', 'Palabra de datos']], vista, (v) => { vista = v; pintar(); }, 'Tipo de palabra'), salida);
}

const PROGRAMAS = [
  ['19 A · copiar', 'LOAD M(600)   % AC ← M(600)\nSTOR M(601)   % M(601) ← AC\n600: 7'],
  ['19 B · sumar', 'LOAD M(867)   % AC ← M(867)\nADD M(562)    % AC ← AC + M(562)\nSTOR M(778)   % M(778) ← AC\n867: 25\n562: 17'],
  ['19 C · dividir por 8', 'LOAD M(867)   % AC ← M(867)\nRSH           % AC ← AC ÷ 2\nRSH           % ÷ 4\nRSH           % ÷ 8\nSTOR M(778)\n867: 96'],
  ['Multiplicar', 'LOAD MQ,M(10)  % MQ ← M(10)\nMUL M(11)      % AC, MQ ← MQ × M(11)\nLOAD MQ        % AC ← MQ (la parte baja)\nSTOR M(12)\n10: 6\n11: 7'],
];
const REGS_IAS = [['PC', 12], ['MAR', 12], ['MBR', 40], ['IBR', 20], ['IR', 8], ['AC', 40], ['MQ', 40]];

function simuladorIAS() {
  const fuente = h('textarea', { rows: '7', spellcheck: 'false', 'aria-label': 'Programa en assembler IAS' }, PROGRAMAS[1][1]);
  const codigo = h('div', { class: 'ias-codigo' });
  const contenedor = h('div');
  const error = h('p', { class: 'instr-error', 'aria-live': 'polite' });
  const fmtReg = (nombre, v) => {
    if (v === null || v === undefined) return '—';
    if (nombre === 'IR') return bin(v, 8);
    if (nombre === 'IBR') return v.texto;
    if (nombre === 'MBR' && typeof v === 'object') return palabraHex(v);
    return String(v);
  };
  const armar = () => {
    const prog = ensamblar(fuente.value);
    if (!prog.ok) { error.textContent = prog.error; return; }
    error.textContent = '';
    vaciar(codigo, h('table', { class: 'tabla mono' },
      h('thead', {}, h('tr', {}, ['Palabra', 'Izquierda', 'Derecha', 'En hexadecimal'].map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, prog.palabras.map((p, i) => h('tr', {}, h('th', { scope: 'row' }, String(i)),
        h('td', {}, `${p.izq.texto}`, h('br'), h('small', {}, `${bin(p.izq.codop, 8)} ${bin(p.izq.dir, 12)}`)),
        h('td', {}, p.der ? [p.der.texto, h('br'), h('small', {}, `${bin(p.der.codop, 8)} ${bin(p.der.dir, 12)}`)] : '—'),
        h('td', {}, palabraHex(p)))))));
    const lista = simular(prog);
    const dirs = [...new Set(lista.flatMap((p) => [...p.mem.keys()]))].sort((a, b) => a - b);
    contenedor.replaceChildren(pasos({
      pasos: lista.map((p) => ({ titulo: `${p.fase === 'búsqueda' ? 'Búsqueda · ' : p.fase === 'ejecución' ? 'Ejecución · ' : ''}${p.titulo}`, texto: p.texto })),
      pintar: (i, lienzo) => {
        const p = lista[i];
        lienzo.replaceChildren(h('div', { class: 'ias' },
          h('div', { class: 'regs' }, REGS_IAS.map(([n, bits]) => h('div', { class: `reg${p.cambian.has(n) ? ' cambia' : ''}` }, h('span', { class: 'reg-nombre' }, n, h('small', {}, ` ${bits} b`)), h('span', { class: 'reg-valor' }, fmtReg(n, p.regs[n]))))),
          h('table', { class: 'tabla mono ias-mem' }, h('caption', {}, 'Memoria'), h('tbody', {}, dirs.map((d) => {
            const c = p.mem.get(d);
            return h('tr', { class: `${d === p.memCambiada ? 'actual' : ''}${(p.regs.MAR === d && p.fase !== 'inicio') ? ' apuntada' : ''}` }, h('th', { scope: 'row' }, String(d)),
              h('td', {}, c ? (c.tipo === 'instr' ? `${c.izq.texto}${c.der ? ` | ${c.der.texto}` : ''}` : String(c.valor)) : '0'));
          })))));
      },
    }));
  };
  fuente.addEventListener('change', armar);
  armar();
  return widget('Simulador de la IAS (ejercicio 19)',
    ayuda('Escribí un programa (una instrucción por línea; los datos como “dirección: valor”; comentarios después de %). Al salir del cuadro se ensambla y podés seguir cada paso del ciclo.'),
    h('div', { class: 'chips' }, PROGRAMAS.map(([nombre, prog]) => h('button', { type: 'button', class: 'chip-boton', onclick: () => { fuente.value = prog; armar(); } }, nombre))),
    h('label', { class: 'widget-campo' }, h('span', {}, 'Programa'), fuente), error,
    h('details', { class: 'caja', open: true }, h('summary', {}, 'Código máquina'), codigo),
    contenedor);
}

export const lecciones = [
  {
    id: 'programa', titulo: 'Del programa a los bits',
    resumen: 'Antes de llegar a la CPU, un programa pasa por compilado, ensamblado, enlace y carga. Al final, en memoria, solo hay palabras de bits con un código de operación y una dirección.',
    objetivos: ['Distinguir lenguaje de alto nivel, assembler y código máquina.', 'Explicar qué hacen el compilador y el ensamblador.', 'Definir palabra, dirección y decodificador, y diseñar un formato de instrucción.'],
    previas: ['tp1/historia', 'tp2/posicional'],
    contenido: () => [
      seccion('momentos', 'Del alto nivel a la ejecución',
        r('La computadora solo entiende 0 y 1. Un programa escrito en un lenguaje de alto nivel atraviesa varios momentos hasta ejecutarse:'),
        delProgramaALaMemoria(),
        definiciones([
          ['Instrucción', 'Una orden a ejecutar por la CPU.'],
          ['Assembler', 'Lenguaje ensamblador o simbólico: se escribe con letras, símbolos y dígitos. Depende de la arquitectura.'],
          ['Lenguaje de máquina', 'O código objeto: lo que entiende la máquina, ceros y unos. Cada instrucción en assembler tiene un único código máquina.'],
          ['Compilador', 'Traduce de alto nivel, independiente de la arquitectura, a assembler, que sí depende de ella.'],
          ['Ensamblador', 'Traduce de assembler a código binario ejecutable.'],
          ['Conjunto de instrucciones', 'Todas las instrucciones que una CPU sabe ejecutar. Cambia de un procesador a otro.'],
        ])),
      seccion('palabras', 'Palabras y direcciones',
        r('Una palabra es una secuencia de bits; su tamaño depende de la arquitectura. La CPU y la memoria se comunican con palabras que viajan por el bus del sistema.'),
        r('Cada palabra tiene una dirección: el número que la identifica de forma unívoca, como la numeración de una calle. Con n dígitos en base b hay bⁿ direcciones, de 0 a bⁿ − 1. Con 3 dígitos decimales, de 000 a 999; con 12 bits, de 0 a 4095.'),
        r('Para elegir una sola palabra, la memoria usa un decodificador: n entradas (los bits de la dirección) y 2ⁿ salidas, de las que solo una vale 1. Lo vas a construir en el TP 6.'),
        decodificador({ n: 3, salida: (i) => `palabra ${i}`, titulo: 'Un decodificador elige la palabra', ayuda: 'Con 3 bits de dirección, una memoria de 8 palabras. La IAS, con 12 bits, necesitaría un decodificador de 12 × 4096.' })),
      seccion('formato', 'El formato de una instrucción',
        r('Una instrucción con una dirección tiene dos campos: el código de operación (CODOP), que dice qué hacer, y la dirección, que dice dónde está el dato. Con k bits de código hay 2ᵏ operaciones posibles; con m bits de dirección se alcanzan 2ᵐ posiciones.'),
        formatoDeInstruccion(),
        clave('CISC',
          r('Las computadoras CISC (complex instruction set computer) tienen un conjunto de instrucciones grande y complejo. Casi todas son microprogramadas: cada instrucción la interpreta un microprograma guardado en una memoria de control dentro del procesador, y por eso tarda varios ciclos de reloj, al menos uno por microinstrucción. ARCH-32, en el TP 5, es lo contrario: RISC.'))),
    ],
    comprobar: [
      { p: '¿Qué lenguaje depende de la arquitectura?', o: ['El de alto nivel', 'El assembler', 'Ninguno'], c: 1, e: 'El compilador va de un lenguaje independiente de la arquitectura a uno que depende de ella.' },
      { p: 'Una máquina tiene 5 instrucciones. ¿Cuántos bits de código de operación necesita?', o: ['2', '3', '5'], c: 1, e: '2² = 4 no alcanza; 2³ = 8 sí.' },
      { p: 'Una memoria de 128 MB direccionada por bytes, ¿cuántos bits de dirección usa?', o: ['27', '128', '7'], c: 0, e: '128 MB = 2⁷ × 2²⁰ = 2²⁷ bytes.' },
    ],
  },
  {
    id: 'von-neumann', titulo: 'La máquina de Von Neumann',
    resumen: 'Cinco unidades conectadas para siempre y un programa guardado en memoria junto con los datos. La CPU repite un ciclo: buscar la instrucción, interpretarla y ejecutarla.',
    objetivos: ['Nombrar las unidades, los registros y los buses del modelo.', 'Explicar el concepto de programa almacenado.', 'Describir el ciclo de búsqueda y ejecución paso a paso.'],
    previas: ['tp4/programa'],
    contenido: () => [
      seccion('componentes', 'Cinco componentes',
        lista([
          'Unidad de entrada: provee los datos y las instrucciones.',
          'Unidad de memoria: almacena datos e instrucciones.',
          'Unidad aritmético-lógica (ALU): procesa los datos.',
          'Unidad de control (UC): controla y dirige todo.',
          'Unidad de salida: recibe los resultados.',
        ]),
        r('La ALU y la UC forman la CPU. El concepto más importante del modelo es el programa almacenado: las instrucciones y los datos se guardan en la misma memoria de lectura y escritura, en palabras de 40 bits. Una palabra de datos usa el primer bit para el signo; una de instrucción, 8 bits para la operación y 32 para la dirección.'),
        maquinaVonNeumann()),
      seccion('registros', 'Los registros',
        r('Los registros son lugares de almacenamiento de información binaria dentro de la computadora. Pueden tener distintos tamaños según su uso.'),
        tabla(['Registro', 'Nombre', 'Qué guarda'], [
          ['MAR', 'Memory Address Register', 'La dirección de la palabra a leer o escribir'],
          ['MBR', 'Memory Buffer Register', 'La palabra que llega de memoria o que va a ella'],
          ['PC', 'Program Counter', 'La dirección de la próxima instrucción'],
          ['IR', 'Instruction Register', 'La instrucción que se ejecuta'],
          ['AC', 'Accumulator', 'Operandos y resultados de la ALU'],
          ['INPR', 'Input Register', 'El dato que llega de la entrada'],
          ['OUTR', 'Output Register', 'El dato que va a la salida'],
        ])),
      seccion('ciclo', 'El ciclo de instrucción',
        r('La función de una computadora es ejecutar programas, y la CPU lo hace repitiendo el ciclo de instrucción. Se divide en dos subciclos: búsqueda (traer la instrucción de memoria al IR) y ejecución (hacer lo que dice).'),
        cicloVonNeumann(),
        confusion('Dos lecturas por instrucción',
          r('Una instrucción que usa un dato de memoria lee la memoria dos veces: una en la búsqueda, para traer la instrucción, y otra en la ejecución, para traer el dato. Por el mismo bus y con el mismo MAR.'))),
      seccion('hipotetica', 'Un ejemplo con números',
        r('Stallings usa una máquina hipotética con un solo registro de datos (AC), PC e IR, e instrucciones y datos de 16 bits. Es el ejercicio 22 del TP.'),
        maquinaHipotetica()),
    ],
    comprobar: [
      { p: '¿Cuál es el concepto más importante del modelo de Von Neumann?', o: ['Usar binario', 'El programa almacenado en memoria junto con los datos', 'Tener cinco unidades'], c: 1, e: 'Para cambiar de programa ya no hay que recablear.' },
      { p: '¿Qué registro guarda la dirección de la próxima instrucción?', o: ['MAR', 'IR', 'PC'], c: 2, e: 'El MAR guarda la dirección de la palabra que se lee ahora; el PC, la de la próxima instrucción.' },
      { p: 'En la búsqueda, ¿a dónde va la instrucción que sale del MBR?', o: ['Al AC', 'Al IR', 'Al PC'], c: 1, e: 'IR ← MBR, y después se incrementa el PC.' },
    ],
  },
  {
    id: 'ias', titulo: 'La computadora IAS',
    resumen: 'La IAS mejora el modelo de Von Neumann: 1000 palabras de 40 bits, dos instrucciones por palabra y dos registros más, el IBR para la instrucción en espera y el MQ para multiplicar y dividir.',
    objetivos: ['Describir la memoria, los formatos y los registros de la IAS.', 'Clasificar sus 21 instrucciones en cinco grupos.', 'Seguir el ciclo de búsqueda y ejecución y escribir programas en código máquina.'],
    previas: ['tp4/von-neumann'],
    contenido: () => [
      seccion('memoria', 'Memoria y formatos',
        r('La memoria de la IAS tiene 1000 posiciones, de 0 a 999, de 40 bits cada una (5 bytes). Ahí se guardan tanto los datos como las instrucciones. Como cada instrucción ocupa 20 bits, al leer una palabra se traen dos a la vez, aunque no se ejecutan juntas.'),
        palabraIAS()),
      seccion('registros', 'Los registros de la IAS',
        r('Usa los mismos registros que el modelo de Von Neumann y agrega dos: el IBR y el MQ.'),
        tabla(['Registro', 'Bits', 'Qué guarda'], [
          ['PC', '12', 'La dirección de la próxima pareja de instrucciones'],
          ['MAR', '12', 'La dirección de la palabra a leer o escribir en el MBR'],
          ['MBR', '40', 'La palabra que va o viene de la memoria'],
          ['IBR', '20', 'La instrucción derecha, mientras espera su turno'],
          ['IR', '8', 'El código de operación de la instrucción que se ejecuta'],
          ['AC', '40', 'Operandos y resultados de la ALU'],
          ['MQ', '40', 'Multiplicador y cociente: al multiplicar dos números de 40 bits, los 40 más significativos quedan en AC y los otros en MQ'],
        ])),
      seccion('instrucciones', 'Las 21 instrucciones',
        r('Se clasifican en cinco grupos: transferencia de datos, salto incondicional, salto condicional, aritmética y modificación de direcciones. Esta última permite que la ALU calcule direcciones y las inserte en instrucciones guardadas en memoria.'),
        tabla(['Código', 'Instrucción', 'Grupo', 'Qué hace'], INSTRUCCIONES.map((i) => [h('code', {}, bin(i.codop, 8)), i.forma, i.grupo, i.rtl])),
        nota('En las diapositivas, JUMP+M(X,20:39) figura con 00001000, el mismo código que SUB |M(X)|. En Stallings es 00010000; usamos ese. Está anotado en ', h('a', { href: '#/notas' }, 'Machete y notas'), '.')),
      seccion('ciclo', 'El ciclo de la IAS, en el simulador',
        lista([
          'Búsqueda: si la próxima instrucción ya está en el IBR, pasa directo al IR y al MAR, sin ir a memoria, y el PC se incrementa. Si no, MAR ← PC, MBR ← M(MAR), la instrucción izquierda va a IR y MAR y la derecha queda en el IBR.',
          'Ejecución: según el código del IR. Por ejemplo, LOAD M(X) hace MBR ← M(MAR) y AC ← MBR.',
        ]),
        simuladorIAS()),
      seccion('comparar', 'Von Neumann frente a IAS (ejercicio 20)',
        tabla(['', 'Von Neumann', 'IAS'], [
          ['Instrucciones por palabra', 'Una: 8 bits de código y 32 de dirección', 'Dos de 20 bits: 8 de código y 12 de dirección'],
          ['Registros', 'MAR, MBR, PC, IR, AC, INPR, OUTR', 'Los mismos, más IBR y MQ'],
          ['Accesos a memoria para buscar', 'Uno por instrucción', 'Uno cada dos instrucciones'],
          ['Multiplicar y dividir', 'Resultado en un solo registro', 'Resultado de 80 bits en AC y MQ'],
        ])),
    ],
    comprobar: [
      { p: '¿Para qué sirve el IBR?', o: ['Para guardar la instrucción derecha mientras se ejecuta la izquierda', 'Para multiplicar', 'Para guardar la dirección'], c: 0, e: 'Así la segunda instrucción no necesita otro acceso a memoria.' },
      { p: '¿Cuántos bits tiene el campo de dirección de una instrucción IAS?', o: ['8', '12', '20'], c: 1, e: '12 bits alcanzan para 4096 posiciones; la IAS usa 1000.' },
      { p: 'Después de MUL M(X), ¿dónde quedan los 40 bits más significativos del producto?', o: ['En MQ', 'En AC', 'En el MBR'], c: 1, e: 'Los más significativos en AC y los menos significativos en MQ.' },
    ],
  },
];
