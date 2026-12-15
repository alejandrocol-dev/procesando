// TP 5: ARCH-32 vista por el programador.

import { h, vaciar, resaltar } from '../nucleo/dom.js';
import { seccion, r, lista, confusion, tabla, nota, codigo, irAlPlano } from './redaccion.js';
import { ensamblar, codificar, tieneRecorrido, FORMATOS, CONDICION } from '../arch32/isa.js';

const significado = (instr, c) => {
  if (c.rol === 'opcode') return c.bits;
  if (['rd', 'rs1', 'rs2'].includes(c.rol)) return `R${c.valor}`;
  if (c.rol === 'imm') return `#${String(instr.imm).replace('-', '−')}`;
  if (c.rol === 'cond') return instr.mnem;
  if (c.rol === 'funct5') return `${parseInt(c.bits, 2)}`;
  if (c.rol === 'subcode') return `${c.valor} (${instr.mnem})`;
  return 'sin uso';
};

function codificador() {
  const input = h('input', { type: 'text', value: 'LDW R4, [R0+#2048]', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Instrucción a codificar', 'aria-describedby': 'cod-salida' });
  const salida = h('div', { class: 'cod-salida', id: 'cod-salida', 'aria-live': 'polite' });
  const actualizar = () => {
    const res = ensamblar(input.value);
    if (!res.ok) { vaciar(salida, h('p', { class: 'instr-error' }, res.error)); return; }
    const c = codificar(res.instr);
    vaciar(salida,
      h('div', { class: 'cod-bits', role: 'img', 'aria-label': `Bits: ${c.binario}` }, c.campos.map((x) => h('span', { class: `cod-campo rol-${x.rol}`, style: `flex-grow:${x.ancho}` }, h('span', { class: 'cod-campo-bits' }, x.bits), h('span', { class: 'cod-campo-nombre' }, `${x.nombre} [${x.desde}:${x.hasta}]`)))),
      h('p', { class: 'cod-resumen' }, resaltar(`${res.instr.texto} → ${c.hex}`)),
      tabla(['Campo', 'Bits', 'Binario', 'Valor'], c.campos.map((x) => [x.nombre, `[${x.desde}:${x.hasta}]`, h('code', {}, x.bits), significado(res.instr, x)])),
      tieneRecorrido(res.instr.mnem)
        ? h('a', { class: 'boton secundario', href: `#/plano?i=${encodeURIComponent(res.instr.texto)}` }, 'Seguila en el plano')
        : h('p', { class: 'nota' }, `${res.instr.mnem} se codifica completo acá, aunque todavía no tiene recorrido en el plano.`));
  };
  input.addEventListener('input', actualizar);
  const ejemplos = ['LDW R4, [R0+#2048]', 'STW R4, [R0+#4096]', 'SUB R5, R6, R7', 'ADDI R10, R1, #1000', 'CMPI R3, #7', 'BEQ 12', 'JAL #4', 'LUI R1, #0x1000', 'RET', 'PUSH R1', 'HALT', 'ADDI R10, R0, #5000'];
  actualizar();
  return h('div', { class: 'widget' },
    h('p', { class: 'widget-titulo' }, 'Codificador ARCH-32'),
    h('label', { class: 'widget-campo' }, h('span', {}, 'Escribí una instrucción'), input),
    h('div', { class: 'chips' }, ejemplos.map((e) => h('button', { type: 'button', class: 'chip-boton', onclick: () => { input.value = e; actualizar(); } }, h('code', {}, e)))),
    salida);
}

const PASOS_DOS_PASADAS = [
  {
    pasada: 1, linea: 0, titulo: 'Pasada 1 · Inicio en .org 0x00000800',
    texto: 'El contador de posición (LC) arranca en 0x00000800. La tabla de símbolos todavía está vacía.',
    simbolos: [], salida: {},
  },
  {
    pasada: 1, linea: 1, titulo: 'Pasada 1 · LDW R1, [R0 + #x]',
    texto: 'La instrucción ocupa 4 bytes (va en 0x00000800, LC pasa a 0x00000804). Todavía no sabemos dónde está x: es una referencia hacia adelante.',
    simbolos: [], salida: { 1: 'pendiente (#x)' },
  },
  {
    pasada: 1, linea: 2, titulo: 'Pasada 1 · LDW R2, [R0 + #y]',
    texto: 'Va en 0x00000804 y LC pasa a 0x00000808. #y también queda pendiente.',
    simbolos: [], salida: { 1: 'pendiente (#x)', 2: 'pendiente (#y)' },
  },
  {
    pasada: 1, linea: 3, titulo: 'Pasada 1 · ADD R3, R1, R2',
    texto: 'Va en 0x00000808 y LC pasa a 0x0000080C. No usa etiquetas.',
    simbolos: [], salida: { 1: 'pendiente (#x)', 2: 'pendiente (#y)', 3: 'lista (sin etiquetas)' },
  },
  {
    pasada: 1, linea: 4, titulo: 'Pasada 1 · STW R3, [R0 + #z]',
    texto: 'Va en 0x0000080C y LC pasa a 0x00000810. #z queda pendiente.',
    simbolos: [], salida: { 1: 'pendiente (#x)', 2: 'pendiente (#y)', 3: 'lista (sin etiquetas)', 4: 'pendiente (#z)' },
  },
  {
    pasada: 1, linea: 5, titulo: 'Pasada 1 · HALT',
    texto: 'Va en 0x00000810 y LC pasa a 0x00000814.',
    simbolos: [], salida: { 1: 'pendiente (#x)', 2: 'pendiente (#y)', 3: 'lista (sin etiquetas)', 4: 'pendiente (#z)', 5: 'lista (0xFC000001)' },
  },
  {
    pasada: 1, linea: 6, titulo: 'Pasada 1 · Aparece la etiqueta x',
    texto: 'Se anota x = 0x00000814 en la tabla de símbolos. .word 25 reserva 4 bytes y LC pasa a 0x00000818.',
    simbolos: [['x', '0x00000814']], salida: { 1: 'pendiente (#x)', 2: 'pendiente (#y)', 3: 'lista (sin etiquetas)', 4: 'pendiente (#z)', 5: 'lista (0xFC000001)', 6: '0x00000019 (25)' },
  },
  {
    pasada: 1, linea: 7, titulo: 'Pasada 1 · Aparecen y y z',
    texto: 'Se anotan y = 0x00000818 y z = 0x0000081C. Termina la primera pasada con la tabla de símbolos completa.',
    simbolos: [['x', '0x00000814'], ['y', '0x00000818'], ['z', '0x0000081C']],
    salida: { 1: 'pendiente (#x)', 2: 'pendiente (#y)', 3: 'lista (sin etiquetas)', 4: 'pendiente (#z)', 5: 'lista (0xFC000001)', 6: '0x00000019 (25)', 7: '0x00000011 (17)', 8: '0x00000000 (0)' },
  },
  {
    pasada: 2, linea: 1, titulo: 'Pasada 2 · Resuelve #x = 0x0814 (2068)',
    texto: 'Vuelve al principio con la tabla armada: reemplaza #x por 2068 y codifica LDW R1, [R0 + #2068] en 0x08400814.',
    simbolos: [['x', '0x00000814'], ['y', '0x00000818'], ['z', '0x0000081C']],
    salida: { 1: '0x08400814', 2: 'pendiente (#y)', 3: 'lista (sin etiquetas)', 4: 'pendiente (#z)', 5: '0xFC000001', 6: '0x00000019', 7: '0x00000011', 8: '0x00000000' },
  },
  {
    pasada: 2, linea: 2, titulo: 'Pasada 2 · Resuelve #y = 0x0818 (2072)',
    texto: 'Reemplaza #y por 2072 y codifica LDW R2, [R0 + #2072] en 0x08800818. ADD ya se codifica en 0x00C48000.',
    simbolos: [['x', '0x00000814'], ['y', '0x00000818'], ['z', '0x0000081C']],
    salida: { 1: '0x08400814', 2: '0x08800818', 3: '0x00C48000', 4: 'pendiente (#z)', 5: '0xFC000001', 6: '0x00000019', 7: '0x00000011', 8: '0x00000000' },
  },
  {
    pasada: 2, linea: 4, titulo: 'Pasada 2 · Resuelve #z = 0x081C (2076)',
    texto: 'Reemplaza #z por 2076 y codifica STW R3, [R0 + #2076] en 0x0CC0081C. El programa queda completo en código máquina.',
    simbolos: [['x', '0x00000814'], ['y', '0x00000818'], ['z', '0x0000081C']],
    salida: { 1: '0x08400814', 2: '0x08800818', 3: '0x00C48000', 4: '0x0CC0081C', 5: '0xFC000001', 6: '0x00000019', 7: '0x00000011', 8: '0x00000000' },
  },
];

const LINEAS_EJ16 = [
  ['-', '.org 0x00000800'],
  ['0x0800', 'LDW R1, [R0 + #x]'],
  ['0x0804', 'LDW R2, [R0 + #y]'],
  ['0x0808', 'ADD R3, R1, R2'],
  ['0x080C', 'STW R3, [R0 + #z]'],
  ['0x0810', 'HALT'],
  ['0x0814', 'x: .word 25'],
  ['0x0818', 'y: .word 17'],
  ['0x081C', 'z: .word 0'],
];

function ensambladorDosPasadas() {
  let idx = 0;
  const cuerpo = h('div', { class: 'dos-pasadas-cuerpo' });
  const btnAnt = h('button', { type: 'button', class: 'boton secundario', onclick: () => { if (idx > 0) { idx -= 1; pintar(); } } }, 'Anterior');
  const btnSig = h('button', { type: 'button', class: 'boton', onclick: () => { if (idx < PASOS_DOS_PASADAS.length - 1) { idx += 1; pintar(); } } }, 'Siguiente');
  const btnReset = h('button', { type: 'button', class: 'boton secundario', onclick: () => { idx = 0; pintar(); } }, 'Reiniciar');
  const estado = h('span', { class: 'mono' });

  const pintar = () => {
    const p = PASOS_DOS_PASADAS[idx];
    btnAnt.disabled = idx === 0;
    btnSig.disabled = idx === PASOS_DOS_PASADAS.length - 1;
    estado.textContent = `Paso ${idx + 1} de ${PASOS_DOS_PASADAS.length}`;
    vaciar(cuerpo,
      h('p', { class: 'clave-titulo' }, p.titulo),
      h('p', {}, p.texto),
      tabla(['Dir.', 'Fuente', 'Salida'], LINEAS_EJ16.map(([dir, src], i) => [
        h('code', {}, dir),
        h('code', {}, i === p.linea ? `▶ ${src}` : src),
        h('code', {}, p.salida[i] ?? '-'),
      ])),
      tabla(['Símbolo', 'Dirección'], p.simbolos.length ? p.simbolos.map(([s, d]) => [h('code', {}, s), h('code', {}, d)]) : [['(vacía)', '-']], { titulo: 'Tabla de símbolos' }));
  };
  pintar();
  return h('div', { class: 'widget' },
    h('p', { class: 'widget-titulo' }, 'Simulador paso a paso: ensamblado en dos pasadas (ej. 16)'),
    h('div', { class: 'chips' }, btnAnt, btnSig, btnReset, estado),
    cuerpo);
}

function secciones() {
  return [
    seccion('vision', 'ARCH-32 en una frase',
      r('ARCH-32 es una arquitectura RISC con fines pedagógicos: instrucciones de 32 bits, todas del mismo tamaño, y solo dos que tocan la memoria (LDW y STW). Todo lo demás opera entre registros.'),
      r('El procesador se comunica con el resto del sistema por tres buses: el de datos (32 bits, bidireccional), el de direcciones (32 bits, unidireccional: sale de la CPU) y el de control (lectura, escritura, reconocimiento de interrupciones).')),

    seccion('memoria', 'La memoria',
      lista([
        'Direccionamiento por bytes: cada dirección de 32 bits apunta a un byte. Son 2³² bytes = 4 GiB.',
        'Instrucciones y datos son palabras de 32 bits (4 bytes) y van en direcciones múltiplo de 4.',
        'El espacio está organizado por regiones: RESERVADO desde 0x00000000 (vectores de interrupción), CODE desde 0x00000800 (CODE_BASE), DATA, HEAP (crece hacia arriba), espacio libre, STACK (crece hacia abajo) y MMIO, la E/S mapeada en memoria, arriba de todo hasta 0xFFFFFFFF.',
      ]),
      confusion('Por qué el PC suma 4 y no 1',
        r('La memoria cuenta bytes, pero cada instrucción ocupa 4. La instrucción que sigue a la de #8000 está en #8004.')),
      nota('El dibujo del mapa marca STACK_TOP = 0x00FFF3A0 por debajo de MMIO, que empieza en 0x00FF0000: los números no cierran. Está anotado en ', h('a', { href: '#/notas' }, 'Machete y notas'), '.')),

    seccion('registros', 'Los registros de la CPU',
      lista([
        '16 registros de propósito general de 32 bits, R0 a R15. R0 vale siempre 0 (está cableado), R14 es el Stack Pointer (SP) y R15 el Link Register (LR) para volver de una subrutina.',
        'PSR (registro de estado): 32 bits, de los que interesan las banderas N, Z, V y C que genera la ALU. Solo CMP y CMPI las actualizan.',
        'PC: la dirección de la instrucción que se ejecuta. IR: la instrucción en sí, mientras se decodifica y ejecuta.',
      ]),
      confusion('Registro de la CPU o registro de memoria',
        r('Los registros de la CPU son 16 (más PC, IR y PSR), están dentro del procesador y se nombran R0 a R15. Las posiciones de memoria son millones, están afuera y se nombran con una dirección. La ALU solo opera con registros: por eso hacen falta LDW y STW.'))),

    seccion('ciclo', 'El ciclo de instrucción',
      r('Cada instrucción pasa por cinco fases. En ARCH-32 de ciclo único ocurren todas en el mismo ciclo de reloj; separarlas sirve para entender quién hace qué.'),
      tabla(['Fase', 'Qué pasa', 'Por dónde'], [
        ['1 · IF (búsqueda)', 'Se lee la instrucción de memoria con la dirección del PC.', 'PC → Mem. de instrucciones → IR'],
        ['2 · ID (decodificación)', 'La UC decodifica la instrucción y se leen los registros fuente.', 'IR → UC → Banco de registros'],
        ['3 · EX (ejecución)', 'La ALU hace la operación.', 'Banco de registros → ALU'],
        ['4 · MEM (memoria)', 'Se accede a la memoria de datos, si la instrucción lo pide (LDW, STW).', 'ALU → Mem. de datos'],
        ['5 · WB (escritura)', 'El resultado se escribe en el registro destino.', 'MUX MemToReg → Banco de registros'],
      ]),
      irAlPlano('Miralas pasar en el plano', '#/plano/ldw', 'LDW R9, [R0+#24000], el ejemplo resuelto de Hasbani')),

    seccion('instrucciones', 'El conjunto de instrucciones',
      r('Son 38 instrucciones en 9 formatos. Las categorías del TP:'),
      tabla(['Categoría', 'Instrucciones', 'Para qué'], [
        ['Memoria', 'LDW, STW', 'Transferir con la memoria (load/store)'],
        ['Aritmética', 'ADD, ADDI, SUB, SUBI, CMP, CMPI', 'Operaciones aritméticas'],
        ['Lógica', 'AND, ANDI, OR, ORI, XOR, XORI, NOT', 'Operaciones bit a bit'],
        ['Desplazamiento', 'SHL, SHLI, SHR, SHRI, SAR, SARI', 'Corrimientos lógicos y aritméticos'],
        ['Control de flujo', 'BEQ, BNE, BLT, BGE, BLTU, BGEU, J, JAL, JALR, JR, RET', 'Saltos condicionales e incondicionales'],
        ['Pila', 'PUSH, POP', 'Manejo de la pila'],
        ['Constantes', 'LUI, MOV', 'Cargar valores'],
        ['Sistema', 'NOP, HALT', 'Control del procesador'],
      ]),
      tabla(['Instrucción', 'RTL', 'Qué hace'], [
        ['LDW Rd, [Rb+#off]', 'Rd ← M[Rb + sext(off)]', 'Carga una palabra de memoria'],
        ['STW Rs, [Rb+#off]', 'M[Rb + sext(off)] ← Rs', 'Guarda una palabra en memoria'],
        ['ADD Rd, Ra, Rb', 'Rd ← Ra + Rb', 'Suma dos registros'],
        ['ADDI Rd, Ra, #imm', 'Rd ← Ra + sext(imm13)', 'Suma un inmediato'],
        ['CMP Ra, Rb', 'flags ← Ra − Rb', 'Compara sin guardar: actualiza NZCV'],
        ['BEQ destino', 'PC ← PC + 4 + (sext(off) << 2)', 'Salta si Z = 1'],
      ], { titulo: 'Algunas, con su semántica' })),

    seccion('formatos', 'Formatos y código máquina',
      r('Los 6 bits más significativos son siempre el opcode. El resto se reparte según el formato: así el ensamblador sabe dónde poner cada campo y la UC sabe cómo leerlo.'),
      tabla(['Formato', 'Estructura (32 bits)', 'Lo usan'], FORMATOS.map((f) => [f.nombre, h('code', {}, f.estructura), f.uso])),
      codificador(),
      confusion('funct5 no está siempre en el mismo lugar',
        r('En tipo R, funct5 ocupa los bits [13:9]; en tipo I, los bits [17:13], porque ahí no hay Rs2. Y LDW y STW no tienen funct5: el opcode ya dice qué hacer.')),
      h('details', { class: 'caja' }, h('summary', {}, 'Tablas de opcode, funct5 y cond'),
        tabla(['opcode', 'hex', 'Formato', 'Instrucciones'], [
          ['000000', '0x00', 'R', 'ADD, SUB, AND, OR, XOR, NOT, MOV, SHL, SHR, SAR, CMP'],
          ['000001', '0x01', 'I', 'ADDI, SUBI, ANDI, ORI, XORI, SHLI, SHRI, SARI, CMPI'],
          ['000010', '0x02', 'M', 'LDW'], ['000011', '0x03', 'M', 'STW'],
          ['000100', '0x04', 'B', 'BEQ, BNE, BLT, BGE, BLTU, BGEU…'], ['000101', '0x05', 'J', 'J, JAL'],
          ['000110', '0x06', 'U', 'LUI'], ['000111', '0x07', 'Rj', 'JALR, JR, RET'],
          ['001000', '0x08', 'S', 'PUSH'], ['001001', '0x09', 'S', 'POP'], ['111111', '0x3F', 'SYS', 'NOP (subcode 0), HALT (subcode 1)'],
        ]),
        tabla(['funct5', 'Operación', 'Escribe Rd', 'Actualiza flags'], [
          ['00000', 'ADD / ADDI', 'Sí', 'No'], ['00001', 'SUB / SUBI', 'Sí', 'No'], ['00010', 'AND / ANDI', 'Sí', 'No'],
          ['00011', 'OR / ORI', 'Sí', 'No'], ['00100', 'XOR / XORI', 'Sí', 'No'], ['00101', 'NOT', 'Sí', 'No'],
          ['00110', 'MOV (= ADD Rd, Rs, R0)', 'Sí', 'No'], ['00111', 'SHL / SHLI', 'Sí', 'No'], ['01000', 'SHR / SHRI', 'Sí', 'No'],
          ['01001', 'SAR / SARI', 'Sí', 'No'], ['01010', 'CMP / CMPI', 'No', 'Sí (NZCV)'],
        ]),
        tabla(['cond', 'Mnemónico', 'Salta si'], Object.entries(CONDICION).map(([m, c], i) => [i.toString(2).padStart(4, '0'), m, c])))),

    seccion('ensamblador', 'El lenguaje ensamblador',
      lista([
        'Distingue mayúsculas de minúsculas.',
        'El comentario va después de ; (punto y coma) y las etiquetas terminan en : (dos puntos).',
        'Los operandos se separan con comas y el registro destino va primero.',
        'Un número decimal lleva # adelante (#24000); uno hexadecimal, 0x (0x5DC0).',
      ]),
      r('Las directivas (pseudo-operaciones) no generan código ejecutable: reservan e inicializan datos (.word), organizan el programa en secciones o le indican al ensamblador dónde empieza (.org).'),
      r('El ensamblado en dos pasadas resuelve las referencias hacia adelante, cuando una instrucción usa una etiqueta definida más abajo. En la primera pasada se arma la tabla de símbolos (cada etiqueta con su dirección); en la segunda se genera el binario usando esa tabla.'),
      codigo('.org 0x00000800\nLDW R1, [R0 + #x]\nLDW R2, [R0 + #y]\nADD R3, R1, R2\nSTW R3, [R0 + #z]\nHALT\nx: .word 25\ny: .word 17\nz: .word 0'),
      ensambladorDosPasadas(),
      nota('Es el programa del ejercicio 16. En la primera pasada, x, y y z todavía no tienen dirección cuando aparecen en las LDW: por eso hacen falta dos.')),

    seccion('practica', 'Para el TP: lo que conviene mirar dos veces',
      lista([
        'Ej. 11 A y B: LDW R4, [R0+#2048] y STW R4, [R0+#4096]. Con R0 como base, la dirección es directamente el desplazamiento.',
        'Ej. 11 C: la dirección 1400000 no entra en off18 (va de −131072 a 131071). Pensá qué registro base te conviene usar.',
        'Ej. 11 E: el inmediato #5000 no entra en imm13 (va de −4096 a 4095). Elegí un registro fuente con valor y una constante que sí entre.',
        'Ej. 11 H: BEQ 12 en la dirección 4000 salta, si Z = 1, a 4000 + 4 + 12 × 4 = 4052.',
      ]),
      r('El codificador de arriba te avisa cuando un inmediato no entra en su campo.'),
      irAlPlano('Practicá los formatos con el plano', '#/plano/desafiar', 'Desafío: configurá la Unidad de Control')),
  ];
}

const elegir = (...indices) => () => { const s = secciones(); return indices.map((i) => s[i]); };


export const lecciones = [
  {
    id: 'arquitectura', titulo: 'ARCH-32: memoria y registros',
    resumen: 'Lo que ve el programador de ARCH-32: una memoria de 4 GiB direccionada por bytes, dieciséis registros de 32 bits y un registro de estado con cuatro banderas.',
    objetivos: ['Describir la memoria de ARCH-32: tamaño, rango de direcciones, palabras y mapa.', 'Nombrar los registros de la CPU y la función especial de R0, R14 y R15.', 'Distinguir un registro de la CPU de una posición de memoria.'],
    previas: ['tp4/von-neumann'],
    contenido: elegir(0, 1, 2),
    comprobar: [
      { p: 'Una instrucción de ARCH-32 está en la dirección #8000. ¿Dónde está la siguiente?', o: ['#8001', '#8004', '#8032'], c: 1, e: 'La memoria se direcciona por bytes y cada instrucción ocupa 32 bits, o sea 4 bytes.' },
      { p: '¿Qué tiene de especial R0?', o: ['Es el contador de programa', 'Vale siempre 0', 'Guarda la dirección de retorno'], c: 1, e: 'R0 está cableado a 0. El retorno de subrutina va en R15 (LR) y la pila usa R14 (SP).' },
      { p: '¿Qué instrucciones actualizan las banderas N, Z, V y C del PSR?', o: ['Todas las aritméticas', 'Solo CMP y CMPI', 'Solo los saltos'], c: 1, e: 'En ARCH-32 solo las comparaciones escriben las banderas; ADD o SUB no las tocan.' },
    ],
  },
  {
    id: 'instrucciones', titulo: 'El ciclo y el conjunto de instrucciones',
    resumen: 'Las cinco fases por las que pasa cada instrucción y las categorías de las 38 instrucciones de ARCH-32, con su semántica en RTL.',
    objetivos: ['Enumerar las cinco fases del ciclo de instrucción y quién actúa en cada una.', 'Clasificar las instrucciones de ARCH-32 por categoría.', 'Leer la semántica RTL de LDW, STW, ADD, ADDI, CMP y BEQ.'],
    previas: ['tp5/arquitectura'],
    contenido: elegir(3, 4),
    comprobar: [
      { p: '¿En qué fase se accede a la memoria de datos?', o: ['IF', 'EX', 'MEM'], c: 2, e: 'IF lee la memoria de instrucciones; MEM es la fase de LDW y STW sobre la memoria de datos.' },
      { p: 'LDW y STW son las únicas que…', o: ['acceden a la memoria de datos', 'usan la ALU', 'cambian el PC'], c: 0, e: 'ARCH-32 es load/store: el resto de las instrucciones opera entre registros.' },
      { p: 'CMP R4, R6 calcula R4 − R6. ¿Dónde guarda el resultado?', o: ['En R4', 'En ningún registro: solo actualiza las banderas', 'En el PSR y en R4'], c: 1, e: 'CMP resta para comparar y descarta la diferencia; solo quedan N, Z, C y V.' },
    ],
  },
  {
    id: 'formatos', titulo: 'Formatos, código máquina y ensamblador',
    resumen: 'Cómo se reparten los 32 bits de cada formato, cómo se codifica una instrucción a mano y qué hace el ensamblador de dos pasadas.',
    objetivos: ['Codificar una instrucción en binario y en hexadecimal según su formato.', 'Reconocer cuándo un inmediato o un desplazamiento no entra en su campo.', 'Explicar las dos pasadas del ensamblador.'],
    previas: ['tp5/instrucciones', 'tp2/posicional'],
    contenido: elegir(5, 6, 7),
    comprobar: [
      { p: '¿Cuántos bits ocupa el opcode en todos los formatos?', o: ['4', '6', '8'], c: 1, e: 'Los 6 bits más significativos son siempre el opcode.' },
      { p: '¿Entra #5000 en el campo imm13?', o: ['Sí', 'No: imm13 va de −4096 a 4095', 'Solo si es positivo'], c: 1, e: 'Con 13 bits en complemento a 2 el máximo es 2¹² − 1 = 4095.' },
      { p: '¿Para qué sirve la primera pasada del ensamblador?', o: ['Para generar el binario', 'Para armar la tabla de símbolos', 'Para cargar el programa en memoria'], c: 1, e: 'En la primera pasada cada etiqueta recibe su dirección; con esa tabla, la segunda genera el código.' },
    ],
  },
];
