// TP 8: flujo de datos y Unidad de Control de ARCH-32.

import { h } from '../nucleo/dom.js';
import { seccion, r, lista, confusion, tabla, nota, irAlPlano } from './redaccion.js';
import { SENALES, DESCRIPCION_SENAL, TIPOS, senalesDe } from '../arch32/control.js';
import { OPERACIONES, bitsSel } from '../arch32/alu.js';
import { estacionPlano } from '../vistas/estacion.js';

const EJEMPLO_DE_TIPO = {
  R: { formato: 'R', ruta: '#/plano/add', texto: 'ADD R4, R12, R5' },
  I: { formato: 'I', ruta: '#/plano/subi', texto: 'SUBI R5, R9, #1600' },
  LDW: { formato: 'M', ruta: '#/plano/ldw', texto: 'LDW R9, [R0+#24000]' },
  STW: { formato: 'M', ruta: '#/plano/stw', texto: 'STW R10, [R1+#32000]' },
  B: { formato: 'B', ruta: '#/plano/beq', texto: 'BEQ #3' },
  J: { formato: 'J', ruta: '#/plano/jal', texto: 'J #4' },
  JAL: { formato: 'J', ruta: '#/plano/jal', texto: 'JAL #4' },
  JR: { formato: 'Rj', ruta: '#/plano/ret', texto: 'RET' },
  JALR: { formato: 'Rj', ruta: '#/plano/ret', texto: 'JALR R15, R1' },
  CMP: { formato: 'R', ruta: '#/plano/cmp', texto: 'CMP R4, R6' },
};

function secciones() {
  const columnas = SENALES.filter((s) => s !== 'RegDst');
  return [
    seccion('que', 'Bajar un nivel',
      r('En el TP 5 viste ARCH-32 desde afuera: qué instrucciones tiene y cómo se codifican. Ahora se mira el hardware que las ejecuta: el flujo de datos (camino de datos o datapath) y la Unidad de Control.'),
      h('blockquote', {}, h('p', {}, '“El camino de datos de un procesador consiste en los elementos funcionales que realizan las operaciones aritméticas y manipulan los datos, junto con los elementos que mantienen el estado del procesador, tales como el contador de programa y los registros.”'), h('footer', {}, 'Patterson y Hennessy, citado en el TP 8')),
      r('Cada pieza está porque el repertorio la pide: la ALU tiene 10 operaciones porque las 38 instrucciones las necesitan; el banco tiene dos puertos de lectura porque ADD R3, R1, R2 lee dos operandos a la vez; y existe el MUX MemToReg porque LDW escribe en el registro un dato de memoria y no el resultado de la ALU.')),

    seccion('niveles', 'Los cuatro niveles del TP',
      tabla(['Nivel', 'Nombre', 'Agrega'], [
        ['1', 'Vista funcional básica', 'Bloques: registros, ALU, UC, memoria. El flujo conceptual.'],
        ['2', 'Ciclo fetch-decode-execute', 'PC visible, memoria de instrucciones, extensor de signo, MUX ALUSrc, MUX MemToReg.'],
        ['3', 'Datapath completo con MUX', 'MUX WA, Control de ALU, Shift Left 2, flag Zero. Ciclo único.'],
        ['4', 'Implementación completa', 'IR explícito, sumadores +4 y de branch, MUX PCSrc × 4, PSR separado, FlagWr.'],
      ]),
      r('El laboratorio dibuja el nivel 3, con la corrección de las salidas de la memoria de instrucciones que trae el TP 8 v4.'),
      irAlPlano('Abrir el plano', '#/plano/explorar', 'Explorá cada bloque y cada cable del nivel 3')),

    seccion('componentes', 'Los componentes',
      tabla(['Componente', 'Entradas', 'Salidas', 'Control'], [
        ['Memoria', 'Address [31:0], WriteData [31:0]', 'ReadData [31:0]', 'MemRead, MemWrite'],
        ['Banco de registros', 'ReadRegister1 [3:0], ReadRegister2 [3:0], WriteReg [3:0], WriteData [31:0]', 'DataA [31:0], DataB [31:0]', 'RegWrite'],
        ['ALU', 'A [31:0], B [31:0]', 'Resultado [31:0], estado N Z C V', 'ALU_op [3:0]'],
      ]),
      tabla(['ALU Sel', 'Operación', 'Resultado'], OPERACIONES.map((o) => [h('code', {}, bitsSel(o.sel)), o.nombre, o.rtl]), { titulo: 'Operaciones de la ALU (tabla 4-17)' }),
      nota('Las banderas N, Z, C, V se actualizan solo en CMP y CMPI.'),
      tabla(['Señal', 'Bits', 'Qué hace'], SENALES.map((s) => [h('code', {}, s), String(DESCRIPCION_SENAL[s].bits), DESCRIPCION_SENAL[s].texto]), { titulo: 'Señales de la Unidad de Control' })),

    seccion('tabla', 'Señales por tipo de instrucción',
      r('La misma tabla del TP 8. Cada fila es un recorrido en el plano: abrilo y fijate qué abre y qué cierra cada señal.'),
      h('div', { class: 'tabla-envoltura' }, h('table', { class: 'tabla tabla-senales' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Tipo'), columnas.map((c) => h('th', { scope: 'col' }, c)), h('th', { scope: 'col' }, h('span', { class: 'sr-only' }, 'Recorrido')))),
        h('tbody', {}, Object.entries(TIPOS).map(([tipo, nombre]) => {
          const ej = EJEMPLO_DE_TIPO[tipo];
          const fila = senalesDe({ tipo, formato: ej.formato });
          return h('tr', {}, h('th', { scope: 'row' }, nombre), columnas.map((c) => h('td', { class: 'mono' }, fila[c])), h('td', {}, h('a', { href: ej.ruta, class: 'chip-boton' }, h('code', {}, ej.texto))));
        })))),
      nota('X: no importa. ALUOp se muestra con los 2 bits del nivel 3 (00 suma, 01 resta, 10 según funct5); la tabla del TP lo escribe como ADD, SUB o func5.'),
      confusion('X no es lo mismo que 0',
        r('En STW, MemToReg = X porque RegWrite = 0: no se escribe ningún registro, así que da igual qué deje pasar el MUX WD. Si fuera 0 o 1, el resultado sería el mismo.'))),

    seccion('ejemplo', 'El ejercicio resuelto: LDW R9, [R0, #24000]',
      r('Está en la dirección #8000 y en la memoria, en #24000, hay un #20. El TP lo explica con una tabla por paso; el laboratorio lo hace con el plano.'),
      tabla(['Paso', 'Qué pasa', 'Señales'], [
        ['1 · IF', 'El PC (#8000) apunta a la instrucción, que se carga en el IR. PC Siguiente calcula #8004.', 'PCSrc = 00'],
        ['2 · ID', 'La UC reconoce LDW (000010). El banco lee la base R0; el extensor extiende off18 = #24000. El MUX WA elige Rd = R9.', 'MemRead = 1, MemToReg = 1, RegWrite = 1, ALUSrc = 1'],
        ['3 · EX', 'El MUX B deja pasar el inmediato y la ALU suma 0 + 24000 = 24000: una dirección.', 'ALUOp = 00 (suma)'],
        ['4 · MEM', 'La memoria de datos recibe #24000 con MemRead = 1 y entrega #20.', 'MemRead = 1'],
        ['5 · WB', 'El MUX WD elige el dato de memoria y el banco escribe #20 en R9. El PC queda en #8004.', 'MemToReg = 1, RegWrite = 1'],
      ]),
      irAlPlano('Seguí este mismo ejemplo en el plano', '#/plano/ldw', 'Con preguntas antes de cada decisión')),

    seccion('problemas', 'Los problemas del TP 8, y dónde practicarlos',
      lista([
        h('span', {}, 'Ej. 1, 2 y 3 (los 5 pasos, qué es el flujo de datos, los niveles): esta lección y el modo ', h('a', { href: '#/plano/ldw' }, 'Recorrer'), '.'),
        h('span', {}, 'Ej. 4 a 7 (orígenes y destinos de memoria, ALU, banco, PC Siguiente, extensor y Shift Left 2): las fichas del modo ', h('a', { href: '#/plano/explorar' }, 'Explorar'), ', secciones Recibe y Entrega.'),
        h('span', {}, 'Ej. 8 (LDW R9, R0, #24000 y ADD R4, R12, R5 en 8000 y 8004): los recorridos ', h('a', { href: '#/plano/ldw' }, 'LDW'), ' y ', h('a', { href: '#/plano/add' }, 'ADD'), '. Con “Seguir desde este estado” podés encadenarlas.'),
        h('span', {}, 'Ej. 9 y 10 (MUX de la memoria, ALU, Shift Left 2, MUX del banco): las fichas de cada bloque y la lección del ', h('a', { href: '#/tema/tp7' }, 'TP 7'), '.'),
        h('span', {}, 'Ej. 11 a 13 (tablas con PC, registros, offset y señales): los recorridos de ', h('a', { href: '#/plano/stw' }, 'STW'), ', ', h('a', { href: '#/plano/subi' }, 'SUBI'), ' y ', h('a', { href: '#/plano/beq' }, 'BEQ'), ', y el desafío ', h('a', { href: '#/plano/desafiar' }, 'Configurá la UC'), '.'),
      ]),
      nota('En el ej. 12, SUBI R5, R9, #16000 no entra en imm13 (de −4096 a 4095): el recorrido usa #1600. Lo explicamos en ', h('a', { href: '#/notas' }, 'Notas'), '.')),
  ];
}

const elegir = (...indices) => () => { const s = secciones(); return indices.map((i) => s[i]); };


export const lecciones = [
  {
    id: 'componentes', titulo: 'El camino de datos, nivel por nivel',
    resumen: 'Los cuatro niveles del TP agregan bloques y cables de a poco, desde la ALU y la memoria hasta el camino completo con multiplexores. Cada componente tiene orígenes y destinos que conviene saber de memoria.',
    objetivos: ['Explicar qué es el flujo de datos y para qué sirve.', 'Describir los cuatro niveles de abstracción del TP.', 'Dar los orígenes y destinos de las líneas de la memoria, la ALU y el banco de registros.'],
    previas: ['tp5/instrucciones', 'tp7/alu-mux'],
    contenido: () => [...elegir(0, 1, 2)(), estacionPlano()],
    comprobar: [
      { p: 'En LDW, ¿qué entrega la ALU a la memoria de datos?', o: ['El dato a guardar', 'La dirección', 'El opcode'], c: 1, e: 'La ALU suma base + desplazamiento: el resultado es una dirección, no un dato.' },
      { p: '¿Qué hace el bloque Shift Left 2?', o: ['Multiplica el desplazamiento por 4', 'Divide el PC por 2', 'Corre los registros'], c: 0, e: 'Los saltos cuentan palabras; al correr dos bits a la izquierda se pasa a bytes.' },
      { p: '¿Para qué está el extensor de signo?', o: ['Para llevar un inmediato corto a 32 bits sin cambiar su valor', 'Para cambiar el signo de un número', 'Para elegir entre dos registros'], c: 0, e: 'Copia el bit de signo hacia la izquierda: −3 en 13 bits sigue siendo −3 en 32.' },
    ],
  },
  {
    id: 'senales', titulo: 'Las señales de la Unidad de Control',
    resumen: 'Para cada tipo de instrucción la Unidad de Control pone valores en RegWrite, ALUSrc, MemRead, MemWrite, MemToReg, PCSrc y ALUOp. Con la tabla y el ejemplo resuelto se completan los ejercicios 8 a 13.',
    objetivos: ['Completar la tabla de señales para una instrucción dada.', 'Seguir el ejemplo resuelto LDW R9, [R0, #24000] con sus valores.', 'Resolver los ejercicios 8 a 13 en el plano.'],
    previas: ['tp8/componentes'],
    contenido: elegir(3, 4, 5),
    comprobar: [
      { p: 'En STW, ¿cuánto vale RegWrite?', o: ['1', '0', 'X'], c: 1, e: 'STW escribe en memoria, no en el banco de registros.' },
      { p: 'En ADD, ¿qué selecciona MemToReg?', o: ['El resultado de la ALU', 'El dato leído de memoria', 'El PC + 4'], c: 0, e: 'Solo LDW necesita el dato de memoria; en ADD vuelve el resultado de la ALU.' },
      { p: 'BEQ 12 está en la dirección 4000 y Z = 1. ¿Cuál es el próximo PC?', o: ['4012', '4016', '4052'], c: 2, e: '4000 + 4 + 12 × 4 = 4052.' },
    ],
  },
];
