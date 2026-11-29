// TP 7: memorias ROM y RAM, ALU de 1 bit y multiplexores de ARCH-32.

import { h, vaciar, resaltar } from '../nucleo/dom.js';
import { seccion, r, lista, confusion, tabla, nota, irAlPlano } from './redaccion.js';

const alternar = (etiqueta, valor, alCambiar) => {
  const b = h('button', { type: 'button', class: 'bit-boton', 'aria-pressed': String(Boolean(valor)), 'aria-label': `${etiqueta} = ${valor}` }, h('span', { class: 'bit-nombre' }, etiqueta), h('span', { class: 'bit-valor' }, String(valor)));
  b.addEventListener('click', () => alCambiar());
  return b;
};

function romEjemplo() {
  const contenido = ['011', '100', '111', '010'];
  let dir = 0;
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const a = dir >> 1;
    const b = dir & 1;
    vaciar(salida,
      h('div', { class: 'fila-bits' }, alternar('A', a, () => { dir ^= 2; pintar(); }), alternar('B', b, () => { dir ^= 1; pintar(); })),
      tabla(['Registro', 'Línea del decodificador', 'Contenido S0 S1 S2'], contenido.map((c, i) => [`R${i}`, i === dir ? '1 (seleccionado)' : '0', h('code', { class: i === dir ? 'activo' : '' }, c)])),
      h('p', { class: 'cod-resumen' }, resaltar(`Con AB = ${a}${b} se activa R${dir}: la ROM entrega S0 S1 S2 = ${contenido[dir]}.`)),
      h('p', {}, 'Las salidas son compuertas OR de las líneas que tienen un 1 en esa columna: S0 = R1 + R2, S1 = R0 + R2 + R3, S2 = R0 + R2.'));
  };
  pintar();
  return h('div', { class: 'widget' }, h('p', { class: 'widget-titulo' }, 'La ROM de 4 × 3 del TP, por dentro'), salida);
}

function calculadoraRam() {
  const m = h('input', { type: 'number', min: 2, value: 32, 'aria-label': 'Cantidad de registros (m)' });
  const n = h('input', { type: 'number', min: 1, value: 4, 'aria-label': 'Bits por registro (n)' });
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const vm = Number(m.value);
    const vn = Number(n.value);
    const k = Math.log2(vm);
    if (!Number.isInteger(k) || vn < 1) { vaciar(salida, h('p', { class: 'instr-error' }, 'm tiene que ser una potencia de 2 (2, 4, 8, 16, 32…) y n al menos 1.')); return; }
    vaciar(salida, tabla(['Pregunta', 'Respuesta'], [
      ['¿Cuántos registros tiene?', `${vm} (m = 2^k con k = ${k})`],
      ['¿Cuántos bits tiene cada registro?', `${vn}`],
      ['¿Cuántas celdas básicas usa?', `${vm} × ${vn} = ${vm * vn}`],
      ['¿Qué decodificador necesita?', `uno de ${k} × ${vm}: ${k} líneas de dirección`],
      ['¿Cuántas compuertas OR de salida?', `${vn}, una por bit`],
    ]));
  };
  m.addEventListener('input', pintar);
  n.addEventListener('input', pintar);
  pintar();
  return h('div', { class: 'widget' }, h('p', { class: 'widget-titulo' }, 'RAM de m × n (como el ejercicio 5)'),
    h('div', { class: 'fila-campos' }, h('label', { class: 'widget-campo' }, h('span', {}, 'm (registros)'), m), h('label', { class: 'widget-campo' }, h('span', {}, 'n (bits)'), n)), salida);
}

function aluDeUnBit() {
  const e = { a: 0, b: 1, cin: 0, f0: 1, f1: 1 };
  const salida = h('div', { 'aria-live': 'polite' });
  const OPS = ['A AND B', 'A OR B', 'NOT B', 'A + B (suma)'];
  const pintar = () => {
    const linea = e.f0 * 2 + e.f1;
    const resultados = [e.a & e.b, e.a | e.b, e.b ? 0 : 1, e.a ^ e.b ^ e.cin];
    const cout = (e.a & e.b) | (e.cin & (e.a ^ e.b));
    const tog = (k, nombre) => alternar(nombre, e[k], () => { e[k] ^= 1; pintar(); });
    vaciar(salida,
      h('div', { class: 'fila-bits' }, tog('a', 'A'), tog('b', 'B'), tog('cin', 'Acarreo de entrada'), h('span', { class: 'separador', 'aria-hidden': 'true' }), tog('f0', 'F0'), tog('f1', 'F1')),
      tabla(['F0 F1', 'Operación', 'Línea del decodificador', 'Resultado de esa unidad'], OPS.map((op, i) => [
        h('code', {}, i.toString(2).padStart(2, '0')), op, i === linea ? '1: deja pasar' : '0: bloquea', h('code', { class: i === linea ? 'activo' : '' }, String(resultados[i])),
      ])),
      h('p', { class: 'cod-resumen' }, resaltar(`Salida = ${resultados[linea]}${linea === 3 ? `, acarreo de salida = ${cout}` : ''}. Solo la unidad de la línea ${linea} llega a la OR final; las otras tres dan 0 sin importar A y B.`)));
  };
  pintar();
  return h('div', { class: 'widget' }, h('p', { class: 'widget-titulo' }, 'ALU de 1 bit: probá el ejercicio 7'), salida);
}

const MUXES = {
  B: { nombre: 'MUX B', senal: 'ALUSrc', cero: { nombre: 'RB (registro)', valor: 12 }, uno: { nombre: 'Imm32 (extensor)', valor: 24000 }, bits: 32, plano: 'muxb' },
  WD: { nombre: 'MUX WD', senal: 'MemToReg', cero: { nombre: 'resultado de la ALU', valor: 24000 }, uno: { nombre: 'dato de memoria', valor: 20 }, bits: 32, plano: 'muxwd' },
  WA: { nombre: 'MUX WA', senal: 'RegDst', cero: { nombre: 'campo Rs2', valor: 5 }, uno: { nombre: 'campo Rd', valor: 9 }, bits: 4, plano: 'muxwa' },
};

function muxPorDentro() {
  let cual = 'B';
  let sel = 1;
  const salida = h('div', { 'aria-live': 'polite' });
  const pintar = () => {
    const m = MUXES[cual];
    const b0 = m.cero.valor.toString(2).padStart(m.bits, '0');
    const b1 = m.uno.valor.toString(2).padStart(m.bits, '0');
    const indices = m.bits === 32 ? [31, 30, 29, null, 2, 1, 0] : [3, 2, 1, 0];
    vaciar(salida,
      h('div', { class: 'fila-bits' },
        Object.keys(MUXES).map((k) => h('button', { type: 'button', class: 'subtab', 'aria-pressed': String(k === cual), onclick: () => { cual = k; pintar(); } }, MUXES[k].nombre)),
        h('span', { class: 'separador', 'aria-hidden': 'true' }),
        alternar(m.senal, sel, () => { sel ^= 1; pintar(); })),
      h('p', {}, resaltar(`${m.nombre} = ${m.bits} MUX 2×1. Todos reciben la misma selección (${m.senal} = ${sel}): con 0 pasa ${m.cero.nombre} (#${m.cero.valor}), con 1 pasa ${m.uno.nombre} (#${m.uno.valor}).`)),
      h('div', { class: 'muxes' }, indices.map((i) => (i === null
        ? h('div', { class: 'mux-mini puntos', 'aria-hidden': 'true' }, '…')
        : h('div', { class: 'mux-mini' },
          h('p', { class: 'mux-mini-titulo' }, `MUX ${i}`),
          h('p', { class: sel === 0 ? 'activo' : '' }, `0: ${b0[m.bits - 1 - i]}`),
          h('p', { class: sel === 1 ? 'activo' : '' }, `1: ${b1[m.bits - 1 - i]}`),
          h('p', { class: 'mux-mini-salida' }, `sale ${(sel ? b1 : b0)[m.bits - 1 - i]}`))))),
      h('p', { class: 'cod-resumen' }, resaltar(`Las ${m.bits} salidas no se unen: juntas forman el valor de ${m.bits} bits que sigue, #${sel ? m.uno.valor : m.cero.valor}.`)),
      h('a', { class: 'boton secundario', href: '#/plano/explorar' }, `Ver el ${m.nombre} en el plano`));
  };
  pintar();
  return h('div', { class: 'widget' }, h('p', { class: 'widget-titulo' }, 'Un MUX de la CPU, armado con MUX 2×1 (ejercicio 8)'), salida);
}

function secciones() {
  return [
    seccion('memoria', 'Qué es una memoria',
      r('Una memoria es un conjunto de registros de almacenamiento más los circuitos que llevan la información hacia adentro y hacia afuera. Se describe como m × n: m registros (m = 2^k) de n bits cada uno.'),
      lista([
        'k líneas de dirección eligen uno de los m registros.',
        'n líneas de entrada y n de salida, una por bit.',
        'Líneas de control: lectura/escritura (R/W) y habilitación.',
      ])),

    seccion('rom', 'Memoria ROM',
      r('Solo se lee. Como sus salidas dependen solo de las entradas presentes, es un circuito combinacional: un decodificador elige la línea del registro y compuertas OR arman cada bit de salida. No necesita línea de lectura: las salidas siempre muestran el registro seleccionado.'),
      romEjemplo(),
      tabla(['Subtipo', 'Cómo se programa', 'Se puede cambiar'], [
        ['ROM con conexionado a pedido', 'El usuario define la matriz y el fabricante la conecta.', 'No'],
        ['PROM', 'El usuario (o un servicio) la programa después de fabricada.', 'No'],
        ['EPROM', 'Se borra con luz ultravioleta (unos 15 minutos) y se reprograma.', 'Sí'],
        ['EEPROM', 'Se borra eléctricamente, palabra por palabra, hasta unas 10 000 veces.', 'Sí'],
        ['Flash', 'EEPROM de borrado eléctrico total, sin elegir palabra.', 'Sí'],
      ])),

    seccion('ram', 'Memoria RAM',
      r('Se lee y se escribe. Su bloque básico es la celda binaria, que guarda 1 bit: en la RAM estática es un biestable (S-R o D) y no pierde el dato mientras hay energía; en la dinámica es un capacitor y un transistor.'),
      lista([
        'Escribir: R/W = 0, selector = 1 y el dato en la entrada.',
        'Leer: R/W = 1 y selector = 1: el bit pasa por las OR al bus de salida.',
        'Una RAM de 2^k × N usa un decodificador de k × 2^k, 2^k × N celdas binarias y N compuertas OR.',
      ]),
      calculadoraRam()),

    seccion('alu', 'La ALU',
      r('La ALU hace las operaciones aritméticas y lógicas. Recibe los operandos desde registros, deja el resultado en un registro y puede activar banderas (por ejemplo, desbordamiento). Es combinacional: un decodificador, un sumador completo y compuertas.'),
      r('La ALU de 1 bit del TP tiene un decodificador de 2 × 4 manejado por F0 y F1. Calcula las cuatro operaciones a la vez, pero solo la que elige el decodificador llega a la OR final. Ocho de estas, con los acarreos encadenados, forman una ALU de 8 bits.'),
      aluDeUnBit(),
      confusion('La ALU no decide qué operación hace',
        r('La elección viene de afuera: en la ALU de 1 bit, F0 y F1; en ARCH-32, los 4 bits de ALU Sel que arma el Control de ALU con lo que le pide la UC.')),
      irAlPlano('Ver la ALU de ARCH-32 en el plano', '#/plano/explorar', 'Sus entradas A y B, ALU Sel, el resultado F y las banderas')),

    seccion('muxes', 'Los multiplexores de ARCH-32',
      r('En el nivel 3 del camino de datos hay tres MUX que deciden qué dato sigue. Por dentro son varios MUX 2×1 en paralelo con la misma señal de selección, uno por bit.'),
      tabla(['MUX', 'Entrada 0', 'Entrada 1', 'Selección', 'MUX 2×1'], [
        ['MUX B', 'RB del banco (32 bits)', 'Imm32 del extensor (32 bits)', 'ALUSrc', '32'],
        ['MUX WD', 'Resultado de la ALU', 'Dato leído de memoria', 'MemToReg', '32'],
        ['MUX WA', 'Campo Rs2 (4 bits)', 'Campo Rd (4 bits)', 'RegDst', '4'],
      ]),
      muxPorDentro(),
      nota('El MUX WA tiene 4 MUX 2×1 porque elige un número de registro, que tiene 4 bits (R0 a R15). La tabla de señales del TP 8 lo describe además con 2 bits (WAddrSrc), para JAL y la pila: ver ', h('a', { href: '#/notas' }, 'Notas'), '.')),
  ];
}

const elegir = (...indices) => () => { const s = secciones(); return indices.map((i) => s[i]); };


export const lecciones = [
  {
    id: 'memorias', titulo: 'Memorias ROM y RAM por dentro',
    resumen: 'Una ROM es un decodificador más compuertas OR; una RAM es una matriz de celdas con flip-flops. Las dos se describen como m × n.',
    objetivos: ['Describir una memoria como m registros de n bits.', 'Construir una ROM con un decodificador y compuertas OR.', 'Calcular registros, celdas y decodificador de una RAM.'],
    previas: ['tp6/selectores', 'tp6/secuenciales'],
    contenido: elegir(0, 1, 2),
    comprobar: [
      { p: 'Una RAM de 32 × 4, ¿qué decodificador necesita?', o: ['2 × 4', '5 × 32', '4 × 16'], c: 1, e: '32 registros = 2⁵: hacen falta 5 líneas de dirección y un decodificador de 5 × 32.' },
      { p: '¿Por qué una ROM es un circuito combinacional?', o: ['Porque tiene reloj', 'Porque sus salidas dependen solo de la dirección presente', 'Porque se puede escribir'], c: 1, e: 'No guarda estado que cambie: para cada dirección, siempre entrega el mismo contenido.' },
      { p: 'Una RAM de 32 × 4, ¿cuántas celdas básicas usa?', o: ['36', '128', '32'], c: 1, e: 'Una celda por bit: 32 registros × 4 bits = 128.' },
    ],
  },
  {
    id: 'alu-mux', titulo: 'La ALU y los multiplexores de la CPU',
    resumen: 'La ALU calcula todas las operaciones a la vez y un multiplexor elige cuál sale. Los MUX de ARCH-32 eligen operandos, destinos y datos a escribir.',
    objetivos: ['Explicar cómo una ALU de 1 bit elige entre sus operaciones.', 'Armar un MUX de n bits con n MUX 2 × 1.', 'Ubicar el MUX B, el MUX WD y el MUX WA en el plano.'],
    previas: ['tp7/memorias', 'tp6/sumadores'],
    contenido: elegir(3, 4),
    comprobar: [
      { p: 'En la ALU de 1 bit, ¿qué decide cuál resultado sale?', o: ['El acarreo de entrada', 'Las líneas de selección del multiplexor', 'El valor de A'], c: 1, e: 'Todas las operaciones se calculan en paralelo; las líneas de selección eligen cuál llega a la salida.' },
      { p: '¿Cuántos MUX 2 × 1 hacen falta para el MUX B de 32 bits?', o: ['1', '5', '32'], c: 2, e: 'Uno por bit: los 32 comparten la misma señal de selección, ALUSrc.' },
      { p: '¿Qué elige el MUX WD?', o: ['El registro destino', 'El dato que se escribe en el registro destino', 'El segundo operando de la ALU'], c: 1, e: 'WD es write data: el resultado de la ALU o lo leído de memoria (MemToReg). El destino lo elige el MUX WA.' },
    ],
  },
];
