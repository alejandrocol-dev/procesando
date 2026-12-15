// Machete y notas: los datos de la materia para tener a mano, y las diferencias entre fuentes y cómo las resuelve la guía.

import { h, resaltar } from '../nucleo/dom.js';
import { tabla } from '../temario/redaccion.js';
import { segmentado } from '../widgets/comunes.js';
import { creditos } from './creditos.js';

const NOTAS = [
  {
    titulo: 'TP 1: el terabyte no tiene dieciocho ceros',
    fuentes: 'El TP 1 y las diapositivas dicen que un terabyte es “un uno seguido de dieciocho ceros” (10¹⁸, un trillón), pero en la misma tabla lo igualan a 2⁴⁰ bytes, que es aproximadamente 1,1 × 10¹²: un billón.',
    guia: 'Usa 1 TB = 2⁴⁰ = 1.099.511.627.776 bytes, que es lo que dice la tabla.',
  },
  {
    titulo: 'TP 1: las fechas de las generaciones',
    fuentes: 'Las diapositivas fechan la primera generación en 1940-1955 y la segunda en 1955-1965; el texto del TP, en 1938-1953 y 1952-1963. Pasa lo mismo con la tercera y la cuarta.',
    guia: 'La línea de tiempo usa las fechas de las diapositivas y avisa de la diferencia. Las generaciones se superponen porque se delimitan por la tecnología dominante.',
  },
  {
    titulo: 'TP 4: dos instrucciones IAS con el mismo código',
    fuentes: 'En las diapositivas, JUMP+M(X,20:39) aparece con el código 00001000, el mismo que SUB |M(X)|. En Stallings, JUMP+M(X,20:39) es 00010000.',
    guia: 'El simulador de la IAS usa los códigos de Stallings, que no se repiten.',
  },
  {
    titulo: 'Ancho del inmediato que llega al extensor de signo',
    fuentes: 'El texto del TP 8 dice “inmediato de 13 bits”; la figura del nivel 3 dice imm16 → imm32; el TP 5 define imm13 (tipo I), off18 (LDW, STW) y off22 (saltos).',
    guia: 'Sigue los formatos del TP 5: el extensor recibe 13, 18 o 22 bits según el formato.',
  },
  {
    titulo: 'Campos del IR en la figura del nivel 3',
    fuentes: 'La figura muestra func [13:9] e imm [8:0]. El TP 8 v4 trae una gráfica que rectifica esas salidas: opcode [31:26], Rx-Rd [25:22], Ra-Rs1 [21:18], Rs2 [17:14] e imm13 [12:0] / off18 [17:0] / off22 [21:0].',
    guia: 'Usa la rectificación del TP 8 v4 junto con los formatos del TP 5.',
  },
  {
    titulo: 'La señal del MUX WA',
    fuentes: 'Hasbani (nivel 3) la llama RegDst, de 1 bit: 1 = Rd, 0 = Rs2, y el ejercicio resuelto usa RegDst = 1. La tabla de señales del TP 8 la llama WAddrSrc, de 2 bits: 00 = Rd, 01 = R15 (JAL), 10 = Rs/R14 (pila). El texto del TP 8 además dice “WAddrSrc; alias clásico WAddrSrc”, que parece un error de tipeo por RegDst.',
    guia: 'El plano muestra RegDst como en el ejercicio resuelto. La ficha del MUX WA menciona WAddrSrc.',
  },
  {
    titulo: 'ALUOp: ¿2 o 4 bits?',
    fuentes: 'La tabla de señales del TP 8 da a ALUOp 4 bits (tabla 4-17). En el nivel 3, Hasbani explica que la UC emite solo 2 bits (00 suma, 01 resta, 10 según funct5) y que el Control de ALU genera los 4 bits de ALU Sel.',
    guia: 'Como dibuja el nivel 3, usa ALUOp de 2 bits y ALU Sel de 4.',
  },
  {
    titulo: 'CMP en las tablas de la ALU',
    fuentes: 'Una tabla de operaciones del TP 8 le asigna a CMP ALU_op = 1010; la tabla 4-17 llega hasta 1001 (10 operaciones) y la tabla de señales pone ALUOp = SUB para CMP y CMPI.',
    guia: 'CMP es una resta (ALU Sel 0001) con FlagWr = 1 y RegWrite = 0.',
  },
  {
    titulo: 'Cómo decide un salto condicional',
    fuentes: 'La tabla de señales del TP 8 pone ALUSrc = 0 y ALUOp = SUB para los saltos, pero el formato B no tiene campos de registro y el TP 5 dice que BEQ mira la bandera Z. En el nivel 3, la ALU manda Zero/NZCV a PC Siguiente; el PSR separado aparece en el nivel 4.',
    guia: 'El recorrido de BEQ toma Z de una comparación anterior y muestra la decisión en PC Siguiente, sin inventar qué resta haría la ALU. Las señales se muestran como en la tabla.',
  },
  {
    titulo: 'STW: cómo llega Rx al puerto RB',
    fuentes: 'En STW el dato a guardar es Rx, en los bits [25:22], y sale por el puerto B hacia la memoria (Dato STORE). El nivel 3 conecta RB con el campo Rs2 [17:14] y no muestra cómo llega Rx a ese puerto.',
    guia: 'Lo marca con una línea fantasma durante el recorrido de STW y no la cuenta como cable del plano.',
  },
  {
    titulo: 'TP 8, ejercicio 12: SUBI R5, R9, #16000',
    fuentes: 'En el formato I el inmediato es imm13: con signo va de −4096 a 4095, así que #16000 no entra.',
    guia: 'El recorrido usa SUBI R5, R9, #1600. Si escribís #16000 en el laboratorio, te avisa.',
  },
  {
    titulo: 'TP 5, ejercicio 11: direcciones y constantes grandes',
    fuentes: 'En el 11 C, la dirección 1400000 no entra en off18 (−131072 a 131071). En el 11 E, la constante 5000 no entra en imm13 (−4096 a 4095).',
    guia: 'El codificador de la lección del TP 5 lo avisa; resolverlo (con otro registro base o en dos instrucciones) es parte del ejercicio.',
  },
  {
    titulo: 'El mapa de memoria del TP 5',
    fuentes: 'La figura pone STACK_TOP = 0x00FFF3A0 debajo de MMIO, que empezaría en 0x00FF0000. Pero 0x00FFF3A0 es mayor que 0x00FF0000: algún valor tiene un dígito de más o de menos.',
    guia: 'La lección nombra solo las direcciones seguras: 0x00000000, 0x00000800 (CODE_BASE) y 0xFFFFFFFF. Conviene preguntarlo en clase.',
  },
  {
    titulo: 'Tres maneras de escribir LDW y STW',
    fuentes: 'TP 5: LDW Rd, [Rb+#off]. Hasbani: LDW R9, [R0, #24000]. TP 8: LDW R9, R0, #24000.',
    guia: 'El laboratorio acepta las tres y muestra siempre la del TP 5.',
  },
  {
    titulo: 'La bandera C en una resta',
    fuentes: 'El material no define la bandera C para una resta, pero el TP 5 dice que BLTU salta con C = 0 y BGEU con C = 1.',
    guia: 'Para que esos saltos funcionen, C = 1 si no hubo préstamo (A ≥ B sin signo). Si la cátedra usa otra convención, avisanos.',
  },
  {
    titulo: 'TP 10: RAID 1',
    fuentes: 'El TP 10 pide explicar los niveles 0, 1, 4, 5 y 6 y usar RAID 1 en el ejercicio 8, pero las diapositivas muestran los niveles 0, 3, 4, 5 y 6: RAID 1 no aparece.',
    guia: 'Explica RAID 1 como espejo (cada dato en dos discos, la mitad de la capacidad útil), que es la definición de Stallings.',
  },
  {
    titulo: 'Si estudiás con apuntes de otros años',
    fuentes: 'Hay apuntes y diapositivas con ARC (Murdocca y Heuring): buses A, B y C, MIR, memoria de control y microprograma. Es otra arquitectura.',
    guia: 'Procesando sigue ARCH-32, la que se usa en los TP de 2026.',
  },
];

// El machete: los datos de la materia que conviene tener a mano, un panel por tramo.
const bloque = (titulo, ...hijos) => h('div', { class: 'machete-bloque' }, h('h3', {}, titulo), ...hijos);
const ancho = (el) => { el.classList.add('ancho'); return el; };

const MACHETE = [
  ['1', 'La información', () => [
    bloque('Unidades', tabla(['Unidad', 'Bytes', 'Potencia'], [
      ['1 byte', '1', '2⁰ (8 bits)'], ['1 KB', '1.024', '2¹⁰'], ['1 MB', '1.048.576', '2²⁰'],
      ['1 GB', '1.073.741.824', '2³⁰'], ['1 TB', '1.099.511.627.776', '2⁴⁰'],
    ], { clase: 'mono' }), h('p', { class: 'machete-pie' }, 'De memoria, 2⁰ a 2¹⁰: 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024. Entre bits y bytes el factor es 8; entre las demás, 1024.')),
    bloque('Con n bits', tabla(['Representación', 'Rango'], [
      ['Binario puro', '0 a 2ⁿ − 1'],
      ['Signo y magnitud', '−(2ⁿ⁻¹ − 1) a 2ⁿ⁻¹ − 1 (dos ceros)'],
      ['Complemento a 1', '−(2ⁿ⁻¹ − 1) a 2ⁿ⁻¹ − 1 (dos ceros)'],
      ['Complemento a 2', '−2ⁿ⁻¹ a 2ⁿ⁻¹ − 1 (un cero)'],
    ], { clase: 'mono' }), h('p', { class: 'machete-pie' }, 'Combinaciones distintas: 2ⁿ. Con 8 bits, C2 va de −128 a 127.')),
    bloque('Complementos y resta', tabla(['Paso', 'Cómo'], [
      ['C1 de S', 'Invertir todos los bits'],
      ['C2 de S', 'C1(S) + 1 (o: copiar desde la derecha hasta el primer 1 e invertir el resto)'],
      ['M − S', 'M + C2(S): el acarreo final se descarta'],
      ['Con C1', 'M + C1(S): el acarreo final se vuelve a sumar'],
      ['Overflow', 'Dos operandos del mismo signo y resultado de signo distinto'],
    ])),
    bloque('Códigos', tabla(['Código', 'Qué es'], [
      ['BCD', 'Cada dígito decimal en 4 bits; 1010 a 1111 son pseudotétradas'],
      ['ASCII', '7 bits por carácter; «8» es 0111000, no 1000'],
      ['Hexadecimal', 'Cada dígito, 4 bits; cada dígito octal, 3 bits'],
    ])),
    bloque('Álgebra de Boole', tabla(['Propiedad', 'Con +', 'Con ·'], [
      ['Invariancia', 'A + 0 = A', 'A · 1 = A'],
      ['Negación', 'A + A̅ = 1', 'A · A̅ = 0'],
      ['Anulación', 'A + 1 = 1', 'A · 0 = 0'],
      ['Idempotencia', 'A + A = A', 'A · A = A'],
      ['Distributiva', 'A + B·C = (A + B)·(A + C)', 'A·(B + C) = A·B + A·C'],
      ['Absorción', 'A + A·B = A', 'A·(A + B) = A'],
      ['De Morgan', '(A + B)̅ = A̅ · B̅', '(A · B)̅ = A̅ + B̅'],
    ], { clase: 'mono' }), h('p', { class: 'machete-pie' }, 'Suma de productos: un término por cada 1 de la tabla. Karnaugh: grupos de 1, 2, 4, 8… potencias de 2, lo más grandes posible, y el mapa da la vuelta por los bordes.')),
    bloque('Compuertas lógicas', tabla(['Compuerta', 'Función', 'Salida en 1 cuando…'], [
      ['AND', 'A · B', 'todas las entradas valen 1'],
      ['OR', 'A + B', 'al menos una entrada vale 1'],
      ['NOT', 'A̅', 'la entrada vale 0'],
      ['NAND', '(A · B)̅', 'al menos una entrada vale 0'],
      ['NOR', '(A + B)̅', 'todas las entradas valen 0'],
      ['XOR', 'A ⊕ B', 'cantidad impar de entradas en 1'],
      ['XNOR', '(A ⊕ B)̅', 'cantidad par de entradas en 1'],
    ])),
  ]],
  ['2', 'El programa almacenado', () => [
    bloque('Registros de la IAS', tabla(['Registro', 'Bits', 'Qué guarda'], [
      ['PC', '12', 'Dirección de la próxima pareja de instrucciones'],
      ['MAR', '12', 'Dirección para la memoria'], ['MBR', '40', 'Palabra que va o viene'],
      ['IBR', '20', 'La instrucción derecha, esperando turno'], ['IR', '8', 'El código de operación'],
      ['AC', '40', 'Operandos y resultados'], ['MQ', '40', 'Multiplicador y cociente'],
    ])),
    bloque('Von Neumann', h('p', { class: 'machete-pie' }, 'Programa almacenado: instrucciones y datos en la misma memoria. Palabra de 40 bits = un dato o dos instrucciones de 20 bits (8 de opcode + 12 de dirección). Ciclo: búsqueda (fetch) y ejecución.')),
    ancho(bloque('Registros de ARCH-32', tabla(['Registro', 'Para qué'], [
      ['R0', 'Vale siempre 0 (cableado)'], ['R1 a R13', 'Propósito general'],
      ['R14', 'Stack Pointer (SP)'], ['R15', 'Link Register (LR), para volver de una subrutina'],
      ['PC, IR, PSR', 'Contador de programa, instrucción actual y banderas NZCV'],
    ]), h('p', { class: 'machete-pie' }, '16 registros de 32 bits. Memoria: palabras de 32 bits (4 bytes) en direcciones múltiplo de 4; de 0x00000000 a 0xFFFFFFFF. CODE_BASE = 0x00000800; el stack crece hacia abajo y la E/S está mapeada arriba de todo.'))),
    ancho(bloque('Formatos de instrucción', tabla(['Formato', 'Estructura (32 bits)', 'Lo usan'], [
      ['R', 'opcode[6] | Rd[4] | Rs1[4] | Rs2[4] | funct5[5] | reservado[9]', 'ADD, SUB, AND, OR, XOR, NOT, SHL, SHR, SAR, CMP, MOV'],
      ['I', 'opcode[6] | Rd[4] | Rs1[4] | funct5[5] | imm13[13]', 'ADDI, SUBI, ANDI, ORI, XORI, SHLI, SHRI, SARI, CMPI'],
      ['M', 'opcode[6] | Rx[4] | Rb[4] | offset18[18]', 'LDW, STW'],
      ['B', 'opcode[6] | cond[4] | offset22[22]', 'Saltos condicionales'],
      ['J', 'opcode[6] | Rd[4] | offset22[22]', 'J, JAL'],
      ['U', 'opcode[6] | Rd[4] | imm22[22]', 'LUI'],
      ['Rj', 'opcode[6] | Rd[4] | Rs[4] | offset18[18]', 'JALR, JR, RET'],
      ['S', 'opcode[6] | Rg[4] | reservado[22]', 'PUSH, POP'],
      ['SYS', 'opcode[6] | subcode[26]', 'NOP, HALT'],
    ], { clase: 'mono' }), h('p', { class: 'machete-pie' }, 'Rangos con signo: imm13 de −4096 a 4095; off18 de −131.072 a 131.071; off22 de −2.097.152 a 2.097.151. funct5 está en [13:9] en tipo R y en [17:13] en tipo I.'))),
  ]],
  ['3', 'Adentro de la CPU', () => [
    bloque('Circuitos combinacionales', tabla(['Circuito', 'Qué hace'], [
      ['Semisumador', 'Suma 2 bits: S y acarreo'],
      ['Sumador completo', 'Suma 2 bits y el acarreo que entra'],
      ['Decodificador', 'n entradas → activa 1 de 2ⁿ salidas'],
      ['Multiplexor', 'Elige 1 de 2ⁿ entradas con n líneas de selección'],
      ['Demultiplexor', 'Manda la entrada a 1 de 2ⁿ salidas'],
    ])),
    bloque('Secuenciales', tabla(['Elemento', 'Qué hace'], [
      ['Celda biestable SR', 'Guarda un bit; S = R = 1 está prohibido'],
      ['Flip-flop SR', 'Igual, pero solo cambia mientras CK = 1'],
      ['Flip-flop D', 'Copia D en Q con el pulso: no tiene estado prohibido'],
      ['Maestro-esclavo', 'Cambia una sola vez por pulso'],
      ['Registro de n bits', 'n flip-flops D con la misma señal de carga'],
    ])),
    ancho(bloque('Señales de la Unidad de Control', tabla(['Señal', 'Qué decide'], [
      ['RegDst / WAddrSrc', 'Qué campo del IR es el registro de escritura'],
      ['RegWrite', 'Si el banco de registros escribe'],
      ['ALUSrc', 'Si el segundo operando de la ALU es un registro o el inmediato'],
      ['ALUOp', '2 bits: 00 suma, 01 resta, 10 según funct5. El Control de ALU genera los 4 de ALU Sel'],
      ['MemRead / MemWrite', 'Si la memoria de datos lee o escribe'],
      ['MemToReg', 'Si al registro va el resultado de la ALU o el dato de memoria'],
      ['PCSrc', 'De dónde sale el próximo PC: +4, salto, registro…'],
      ['FlagWr', 'Si se actualizan las banderas NZCV'],
    ]), h('p', { class: 'machete-pie' }, 'Las cinco etapas: IF (buscar), ID (decodificar y leer registros), EX (ALU), MEM (memoria) y WB (escribir el registro). En STW, MemToReg no importa porque RegWrite = 0.'))),
  ]],
  ['4', 'Alrededor de la CPU', () => [
    ancho(bloque('Caché', tabla(['Concepto', 'Fórmula o idea'], [
      ['RAM', '2ⁿ palabras en M = 2ⁿ ÷ K bloques de K palabras'],
      ['Caché', 'C líneas de K palabras, cada una con su etiqueta y su bit de validez'],
      ['Dirección, correspondencia directa', 'etiqueta | línea | palabra; la línea es el bloque módulo C'],
      ['Asociativa', 'etiqueta | palabra; el bloque va a cualquier línea'],
      ['Asociativa por conjuntos', 'etiqueta | conjunto | palabra'],
      ['Reemplazo', 'LRU, FIFO, LFU o al azar (en la directa no hay opción)'],
      ['Escritura', 'Inmediata (caché y RAM) o diferida (RAM al reemplazar)'],
      ['Tasa de aciertos', 'aciertos ÷ accesos'],
    ]), h('p', { class: 'machete-pie' }, 'Funciona por localidad: temporal (lo recién usado se vuelve a usar) y espacial (lo cercano también). La jerarquía va de más rápida y cara a más lenta y barata: registros, caché, RAM, disco.'))),
    bloque('Entrada/salida', tabla(['Técnica', 'Cómo trabaja la CPU'], [
      ['Programada', 'Consulta el estado en un bucle: espera activa'],
      ['Por interrupciones', 'Hace otra cosa y atiende cuando le avisan'],
      ['DMA', 'Programa la transferencia; el módulo mueve los datos y le roba ciclos al bus'],
    ])),
    bloque('Discos magnéticos', tabla(['Concepto', 'Fórmula o idea'], [
      ['Capacidad', 'C = N × S × T × P (bytes/sector × sectores/pista × pistas/cara × caras)'],
      ['Búsqueda (seek)', 'Tiempo que tarda el brazo en ubicar el cabezal sobre la pista'],
      ['Latencia rotacional', 'Media vuelta promedio: 1 / (2 × RPM / 60)'],
      ['Transferencia', 'Bytes a transferir ÷ velocidad de transferencia'],
      ['Tiempo de acceso', 'búsqueda + latencia rotacional + transferencia'],
    ])),
    bloque('RAID', tabla(['Nivel', 'Qué hace'], [
      ['0', 'Reparte los datos (striping): más velocidad, sin redundancia'],
      ['1', 'Espejo: cada dato en dos discos, la mitad de capacidad útil'],
      ['3', 'Paridad en un disco dedicado, acceso en paralelo'],
      ['4 y 5', 'Paridad en un disco dedicado (4) o repartida (5)'],
      ['6', 'Doble paridad: aguanta que fallen dos discos'],
    ])),
  ]],
];

// Cada panel toma la tinta de su tramo (data-tramo, como el recorrido y el índice).
const ID_TRAMO = { 1: 'informacion', 2: 'programa', 3: 'cpu', 4: 'sistema' };

function machete() {
  // ?t=3 abre un tramo directo (sirve para las capturas de prueba).
  const pedido = new URLSearchParams(location.search).get('t');
  const paneles = MACHETE.map(([n, titulo, hacer]) => h('div', { class: 'machete-panel', dataset: { n, tramo: ID_TRAMO[n] }, role: 'tabpanel', 'aria-label': `Tramo ${n}: ${titulo}`, hidden: n !== (pedido ?? '1') }, hacer()));
  const selector = segmentado(MACHETE.map(([n, titulo]) => [n, `${n} · ${titulo}`]), pedido ?? '1',
    (n) => paneles.forEach((p) => { p.hidden = p.dataset.n !== n; }), 'Tramo');
  selector.classList.add('machete-selector');
  selector.querySelectorAll('button').forEach((b, i) => { b.dataset.tramo = ID_TRAMO[MACHETE[i][0]]; });
  return [selector, ...paneles];
}

export function vistaNotas() {
  return [
    h('header', { class: 'cabecera-pagina' },
      h('p', { class: 'antetitulo' }, 'Para estudiar tranquilo'),
      h('h1', {}, 'Machete y notas'),
      h('p', { class: 'bajada' }, 'Los datos de la materia que conviene tener a mano, tramo por tramo. Abajo, las diferencias entre las fuentes de 2026 (los TP, las diapositivas y el libro de Hasbani) y lo que hace la guía con cada una. Ante la duda, vale lo que diga la cátedra.')),
    h('section', { class: 'notas-seccion machete', id: 'machete' }, h('h2', {}, 'Machete'), ...machete()),
    h('section', { class: 'notas-seccion' }, h('h2', {}, 'Diferencias entre las fuentes'),
      h('p', { class: 'notas-bajada' }, `${NOTAS.length} detalles en los que el material no coincide. Tocá uno para leerlo.`),
      h('div', { class: 'notas-plegables' }, NOTAS.map((n) => h('details', { class: 'nota-plegable' },
        h('summary', {}, h('span', { class: 'nota-titulo' }, n.titulo)),
        h('p', {}, h('strong', {}, 'Qué dicen las fuentes. '), resaltar(n.fuentes)),
        h('p', {}, h('strong', {}, 'Qué hace la guía. '), resaltar(n.guia)))))),
    h('section', { class: 'notas-seccion' }, h('h2', {}, 'Quién la hizo'), creditos()),
  ];
}
