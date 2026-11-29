// Plano del camino de datos de ARCH-32, nivel 3 (ciclo único, sin pipeline).
// Dibujo propio a partir de las figuras del TP 8 v4 y de Hasbani, capítulo 4:
// misma ubicación relativa de los bloques y la misma leyenda de colores.

export const LIENZO = { ancho: 1420, alto: 840 };

export const TIPOS_DE_CABLE = {
  datos: { nombre: 'Datos / operandos', trazo: 'continuo' },
  wb: { nombre: 'Write-Back / PC[t+1]', trazo: 'continuo grueso' },
  instr: { nombre: 'Flujo de instrucción / decodificación', trazo: 'continuo fino' },
  inm: { nombre: 'Inmediato / extensión / desplazamiento', trazo: 'continuo' },
  res: { nombre: 'Resultado de la ALU / dirección', trazo: 'continuo' },
  store: { nombre: 'Dato STORE', trazo: 'guiones largos' },
  flags: { nombre: 'Banderas Zero / NZCV', trazo: 'punteado' },
  aluctl: { nombre: 'Control de ALU (ALU Sel)', trazo: 'guiones cortos' },
  ctrl: { nombre: 'Señales de control', trazo: 'guiones' },
};

// forma: rect | mux | alu. tono: color de la cabecera, como en la figura de la cátedra.
export const BLOQUES = [
  {
    id: 'pcnext', nombre: 'PC Siguiente', sub: 'PC+4 · Branch · Jump · JR', tono: 'wb', x: 40, y: 70, w: 170, h: 96,
    que: 'Calcula la dirección de la próxima instrucción. Si no hay salto suma 4 al PC, porque cada instrucción ocupa 4 bytes. En un salto condicional suma a PC + 4 el desplazamiento ya multiplicado por 4, si la condición se cumple.',
    tp: 'TP 8, niveles 2 y 3. TP 8 ej. 7 pide sus orígenes y destinos.',
  },
  {
    id: 'pc', nombre: 'PC', sub: '32 bits', tono: 'datos', x: 65, y: 236, w: 120, h: 64,
    que: 'Registro de 32 bits con la dirección de la instrucción que se ejecuta. Al terminar el ciclo toma el valor que calculó PC Siguiente.',
    tp: 'TP 5 (registros de la CPU) y TP 8 (nivel 2).',
  },
  {
    id: 'imem', nombre: 'Memoria de instrucciones', sub: 'e IR [31:0]', tono: 'instr', x: 250, y: 60, w: 220, h: 430,
    que: 'Recibe la dirección que manda el PC y entrega la instrucción de 32 bits, que queda en el IR. Del IR salen los campos: números de registro hacia el banco, opcode hacia la UC, funct5 hacia el Control de ALU y el inmediato hacia el extensor de signo. El TP 8 aclara que el dibujo superpone la memoria y el IR.',
    tp: 'TP 8: memoria separada (Harvard lógica) y la gráfica que rectifica las salidas del nivel 3.',
  },
  {
    id: 'muxwa', nombre: 'MUX WA', sub: 'RegDst', forma: 'mux', tono: 'mux', x: 505, y: 300, w: 40, h: 90,
    que: 'Elige qué campo de la instrucción indica el registro que se va a escribir. Como un número de registro tiene 4 bits, son 4 MUX 2×1 con la misma selección.',
    tp: 'TP 7 ej. 8 C (armarlo con MUX 2×1) y TP 8, nivel 3.',
  },
  {
    id: 'bank', nombre: 'Banco de registros', sub: '16 × 32 bits', tono: 'datos', x: 590, y: 60, w: 200, h: 430,
    que: 'Los 16 registros de propósito general (R0 a R15). Tiene dos puertos de lectura, RA y RB, porque instrucciones como ADD R3, R1, R2 leen dos operandos a la vez, y un puerto de escritura (WA elige el registro, WD trae el dato). R0 vale siempre 0, R14 es SP y R15 es LR.',
    tp: 'TP 5 ej. 4 y TP 8 ej. 6 y 10.',
  },
  {
    id: 'ext', nombre: 'Extensor de signo', sub: 'inmediato → 32 bits', tono: 'inm', x: 590, y: 500, w: 200, h: 50,
    que: 'La ALU trabaja con 32 bits y el inmediato de la instrucción es más corto: 13 bits en tipo I, 18 en LDW y STW, 22 en los saltos. Lo completa a 32 bits copiando el bit más significativo, así un número negativo sigue siendo negativo.',
    tp: 'TP 8, nivel 2. TP 5 ej. 10 (imm13 y off18).',
  },
  {
    id: 'sl2', nombre: 'Shift Left 2', sub: '× 4', tono: 'inm', x: 590, y: 565, w: 200, h: 40,
    que: 'Corre el desplazamiento 2 bits a la izquierda, o sea lo multiplica por 4. En un salto, el desplazamiento se cuenta en palabras pero el PC cuenta bytes: saltar 3 palabras son 12 bytes.',
    tp: 'TP 8, nivel 3, y TP 8 ej. 9 c.',
  },
  {
    id: 'muxb', nombre: 'MUX B', sub: 'ALUSrc', forma: 'mux', tono: 'mux', x: 840, y: 250, w: 44, h: 110,
    que: 'Decide qué llega a la entrada B de la ALU: el registro leído por el puerto B o el inmediato extendido. Son 32 MUX 2×1 con la misma señal ALUSrc: con 0 pasa el registro, con 1 el inmediato.',
    tp: 'TP 7, punto 3 (Multiplexor B) y ej. 8 A.',
  },
  {
    id: 'aluctl', nombre: 'Control de ALU', sub: 'ALUOp + funct5 → ALU Sel', tono: 'aluctl', x: 915, y: 540, w: 180, h: 56,
    que: 'Decodificador de segundo nivel. La UC solo le dice qué tipo de operación hace falta con ALUOp: 00 suma, 01 resta, 10 la que indique funct5. Con eso y el campo funct5 genera los 4 bits de ALU Sel.',
    tp: 'TP 8, nivel 3 (Hasbani, capítulo 4).',
  },
  {
    id: 'alu', nombre: 'ALU', sub: 'Unidad aritmético-lógica', forma: 'alu', tono: 'wb', x: 930, y: 110, w: 150, h: 300,
    que: 'Opera A con B según ALU Sel (32 bits) y entrega el resultado F. También produce Zero (vale 1 si el resultado es cero) y las banderas NZCV. Según la instrucción, F es un dato (ADD) o una dirección de memoria (LDW, STW).',
    tp: 'TP 7 (ALU de 1 bit) y TP 8 (tabla de operaciones). TP 8 ej. 5 y 9 b.',
  },
  {
    id: 'dmem', nombre: 'Memoria de datos', sub: 'LOAD · STORE', tono: 'instr', x: 1130, y: 110, w: 170, h: 280,
    que: 'Solo la usan LDW y STW, las únicas instrucciones que acceden a memoria. Recibe la dirección que calculó la ALU. Con MemRead = 1 entrega la palabra guardada; con MemWrite = 1 guarda el dato que llega por Dato STORE.',
    tp: 'TP 8: interfaz de memoria y ej. 4 y 8.',
  },
  {
    id: 'muxwd', nombre: 'MUX WD', sub: 'MemToReg', forma: 'mux', tono: 'mux', x: 1330, y: 190, w: 40, h: 130,
    que: 'Elige qué vuelve al banco por WD: el resultado de la ALU (MemToReg = 0) o el dato leído de memoria (MemToReg = 1). Existe porque LDW escribe en el registro el dato de memoria y no lo que calculó la ALU.',
    tp: 'TP 7 ej. 8 B y TP 8 ej. 9 a.',
  },
  {
    id: 'uc', nombre: 'Unidad de Control (UC)', sub: 'decodifica el opcode y genera las señales', tono: 'aluctl', x: 250, y: 740, w: 1130, h: 80,
    que: 'Mira el opcode y activa las señales que configuran el camino para esa instrucción: qué entra a cada MUX, si se escribe el banco, si se lee o escribe la memoria y de dónde sale el próximo PC. No transporta datos: abre y cierra caminos.',
    tp: 'TP 8: señales de la UC y señales por tipo de instrucción (ej. 11 a 13).',
  },
];

// Campos del IR que salen de la memoria de instrucciones (rectificación del TP 8 v4).
export const CAMPOS_IR = [
  { id: 'rs1', nombre: 'Ra · Rs1', bits: '[21:18]', x: 262, y: 186, w: 196, h: 28, lado: 'der' },
  { id: 'rs2', nombre: 'Rb · Rs2', bits: '[17:14]', x: 262, y: 236, w: 196, h: 28, lado: 'der' },
  { id: 'rd', nombre: 'Rd · Rx', bits: '[25:22]', x: 262, y: 351, w: 196, h: 28, lado: 'der' },
  { id: 'op', nombre: 'opcode', bits: '[31:26]', x: 262, y: 430, w: 74, h: 44, lado: 'abajo' },
  { id: 'funct', nombre: 'funct5', bits: 'R [13:9]\nI [17:13]', x: 342, y: 430, w: 58, h: 44, lado: 'abajo' },
  { id: 'imm', nombre: 'imm', bits: '13/18/22', x: 406, y: 430, w: 56, h: 44, lado: 'abajo' },
];

// Cada cable: de → a (bloque y puerto), puntos del trazo, tipo, ancho en bits,
// etiqueta fija y dónde se muestra su valor durante un recorrido.
export const CABLES = [
  { id: 'pc-imem', de: ['pc', 'salida'], a: ['imem', 'dirección'], tipo: 'instr', bits: 32, pts: [[185, 268], [250, 268]], etiqueta: '@ instr.', et: [217, 258], nombre: 'Dirección de instrucción', lleva: 'La dirección guardada en el PC. Con ella la memoria de instrucciones sabe qué palabra entregar.' },
  { id: 'pc-pcnext', de: ['pc', 'salida'], a: ['pcnext', 'PC actual'], tipo: 'instr', bits: 32, pts: [[155, 236], [155, 166]], etiqueta: 'PC actual', et: [160, 204], ancla: 'start', nombre: 'PC actual', lleva: 'El PC de esta instrucción, para que PC Siguiente calcule PC + 4 y el destino de un salto.' },
  { id: 'pcnext-pc', de: ['pcnext', 'PC[t+1]'], a: ['pc', 'entrada'], tipo: 'wb', bits: 32, pts: [[95, 166], [95, 236]], etiqueta: 'PC[t+1]', et: [90, 204], ancla: 'end', nombre: 'PC[t+1]', lleva: 'La dirección de la próxima instrucción. El PC la toma al final del ciclo.' },

  { id: 'f-rs1', de: ['imem', 'Rs1'], a: ['bank', 'RA'], tipo: 'instr', bits: 4, pts: [[458, 200], [590, 200]], etiqueta: 'Rs1', et: [530, 192], nombre: 'Campo Rs1 → RA', lleva: 'El número del primer registro fuente (o la base en LDW y STW). Elige qué registro sale por A.' },
  { id: 'f-rs2', de: ['imem', 'Rs2'], a: ['bank', 'RB'], tipo: 'instr', bits: 4, pts: [[458, 250], [590, 250]], etiqueta: 'Rs2', et: [530, 242], nombre: 'Campo Rs2 → RB', lleva: 'El número del segundo registro fuente en las instrucciones tipo R. Elige qué registro sale por B.' },
  { id: 'f-rs2-wa', de: ['imem', 'Rs2'], a: ['muxwa', '0'], tipo: 'instr', bits: 4, pts: [[488, 250], [488, 315], [505, 315]], nodo: [488, 250], nombre: 'Campo Rs2 → MUX WA (0)', lleva: 'El mismo campo Rs2 llega a la entrada 0 del MUX WA: según la figura de Hasbani, con RegDst = 0 el destino sería Rs2.' },
  { id: 'f-rd', de: ['imem', 'Rd'], a: ['muxwa', '1'], tipo: 'instr', bits: 4, pts: [[458, 365], [505, 365]], etiqueta: 'Rd', et: [478, 357], nombre: 'Campo Rd → MUX WA (1)', lleva: 'El número del registro destino (Rx en LDW y STW). Con RegDst = 1 pasa al puerto de escritura WA.' },
  { id: 'muxwa-wa', de: ['muxwa', 'salida'], a: ['bank', 'WA'], tipo: 'instr', bits: 4, pts: [[545, 345], [590, 345]], etiqueta: 'WA', et: [566, 337], nombre: 'Registro destino → WA', lleva: 'El número del registro donde se va a escribir, si RegWrite = 1.' },
  { id: 'f-op', de: ['imem', 'opcode'], a: ['uc', 'opcode'], tipo: 'instr', bits: 6, pts: [[299, 474], [299, 740]], etiqueta: 'opcode', et: [306, 710], ancla: 'start', nombre: 'Opcode → UC', lleva: 'Los 6 bits más significativos de la instrucción. Con ellos la UC sabe qué instrucción es y qué señales activar.' },
  { id: 'f-funct', de: ['imem', 'funct5'], a: ['aluctl', 'funct5'], tipo: 'instr', bits: 5, pts: [[371, 474], [371, 650], [895, 650], [895, 568], [915, 568]], etiqueta: 'funct5', et: [800, 642], nombre: 'Campo funct5 → Control de ALU', lleva: 'Distingue operaciones con el mismo opcode (ADD, SUB, AND…). El Control de ALU lo usa cuando ALUOp = 10.' },
  { id: 'f-imm', de: ['imem', 'imm'], a: ['ext', 'entrada'], tipo: 'inm', bits: '13/18/22', pts: [[434, 474], [434, 525], [590, 525]], etiqueta: 'imm / off', et: [478, 517], nombre: 'Inmediato → Extensor de signo', lleva: 'El campo inmediato o desplazamiento de la instrucción: imm13 en tipo I, off18 en LDW y STW, off22 en saltos.' },

  { id: 'bank-a', de: ['bank', 'A'], a: ['alu', 'A'], tipo: 'datos', bits: 32, pts: [[790, 170], [930, 170]], etiqueta: 'Operando A', et: [860, 160], nombre: 'Operando A', lleva: 'El contenido del registro elegido por RA. Entra directo a la ALU.' },
  { id: 'bank-b', de: ['bank', 'B'], a: ['muxb', '0'], tipo: 'datos', bits: 32, pts: [[790, 300], [840, 300]], etiqueta: 'B', et: [822, 292], nombre: 'Registro B → MUX B (0)', lleva: 'El contenido del registro leído por el puerto B. Llega a la entrada 0 del MUX B.' },
  { id: 'dato-store', de: ['bank', 'B'], a: ['dmem', 'dato a escribir'], tipo: 'store', bits: 32, pts: [[805, 300], [805, 440], [1110, 440], [1110, 330], [1130, 330]], nodo: [805, 300], etiqueta: 'Dato STORE', et: [960, 432], nombre: 'Dato STORE', lleva: 'El mismo valor del puerto B viaja a la memoria de datos. Solo se guarda si MemWrite = 1, es decir en STW.' },
  { id: 'ext-muxb', de: ['ext', 'salida'], a: ['muxb', '1'], tipo: 'inm', bits: 32, pts: [[790, 525], [820, 525], [820, 340], [840, 340]], etiqueta: 'imm32', et: [797, 543], valorEn: [826, 486, 'start'], ancla: 'start', nombre: 'Inmediato extendido → MUX B (1)', lleva: 'El inmediato ya extendido a 32 bits. Llega a la entrada 1 del MUX B.' },
  { id: 'ext-sl2', de: ['ext', 'salida'], a: ['sl2', 'entrada'], tipo: 'inm', bits: 32, pts: [[690, 550], [690, 565]], nombre: 'Inmediato extendido → Shift Left 2', lleva: 'El mismo inmediato extendido, para calcular el desplazamiento de un salto.' },
  { id: 'sl2-pcnext', de: ['sl2', 'salida'], a: ['pcnext', 'offset'], tipo: 'inm', bits: 32, pts: [[590, 585], [20, 585], [20, 112], [40, 112]], etiqueta: 'offset × 4', et: [36, 420], ancla: 'start', nombre: 'Offset × 4 → PC Siguiente', lleva: 'El desplazamiento en bytes. PC Siguiente lo suma a PC + 4 si hay que saltar.' },
  { id: 'muxb-alu', de: ['muxb', 'salida'], a: ['alu', 'B'], tipo: 'datos', bits: 32, pts: [[884, 320], [930, 320]], etiqueta: 'B', et: [906, 312], nombre: 'Operando B', lleva: 'Lo que dejó pasar el MUX B: un registro o el inmediato extendido.' },

  { id: 'alu-f', de: ['alu', 'F'], a: ['dmem', 'dirección'], tipo: 'res', bits: 32, pts: [[1080, 260], [1100, 260], [1100, 180]], sinPunta: true, etiqueta: 'F', et: [1088, 252], nombre: 'Resultado F', lleva: 'El resultado de la ALU. Se reparte hacia la memoria de datos (como dirección) y hacia el MUX WD.' },
  { id: 'f-dir', de: ['alu', 'F'], a: ['dmem', 'dirección'], tipo: 'res', bits: 32, pts: [[1100, 180], [1130, 180]], nodo: [1100, 180], et: [1114, 172], nombre: 'F como dirección', lleva: 'El resultado de la ALU como dirección de memoria. Importa en LDW y STW.' },
  { id: 'f-bypass', de: ['alu', 'F'], a: ['muxwd', '0'], tipo: 'res', bits: 32, pts: [[1100, 180], [1100, 90], [1310, 90], [1310, 225], [1330, 225]], etiqueta: 'Resultado ALU (bypass)', et: [1205, 82], nombre: 'F como dato (bypass)', lleva: 'El resultado de la ALU rodea la memoria y llega a la entrada 0 del MUX WD. Es lo que se escribe en ADD, SUB, ADDI…' },
  { id: 'dmem-muxwd', de: ['dmem', 'dato leído'], a: ['muxwd', '1'], tipo: 'datos', bits: 32, pts: [[1300, 285], [1330, 285]], et: [1315, 305], nombre: 'Dato leído (LOAD)', lleva: 'La palabra que entregó la memoria de datos. Llega a la entrada 1 del MUX WD.' },
  { id: 'muxwd-wd', de: ['muxwd', 'salida'], a: ['bank', 'WD'], tipo: 'wb', bits: 32, pts: [[1370, 255], [1400, 255], [1400, 24], [690, 24], [690, 60]], etiqueta: 'Write-Back → WD', et: [1040, 16], nombre: 'Write-Back', lleva: 'El dato que se escribe en el banco, en el registro que indica WA, si RegWrite = 1.' },
  { id: 'alu-flags', de: ['alu', 'Zero/NZCV'], a: ['pcnext', 'banderas'], tipo: 'flags', bits: '1 / 4', pts: [[1005, 140], [1005, 42], [125, 42], [125, 70]], etiqueta: 'Zero / NZCV', et: [400, 36], nombre: 'Zero / NZCV → PC Siguiente', lleva: 'Las banderas que salen de la ALU. PC Siguiente las usa para decidir un salto condicional: BEQ salta si Z = 1.' },
  { id: 'aluctl-alu', de: ['aluctl', 'ALU Sel'], a: ['alu', 'ALU Sel'], tipo: 'aluctl', bits: 4, pts: [[1005, 540], [1005, 380]], etiqueta: 'ALU Sel', et: [1012, 520], ancla: 'start', nombre: 'ALU Sel', lleva: 'Los 4 bits que eligen la operación de la ALU (tabla 4-17 del TP 8).' },

  { id: 'c-pcsrc', de: ['uc', 'PCSrc'], a: ['pcnext', 'PCSrc'], tipo: 'ctrl', bits: 2, senal: 'PCSrc', pts: [[250, 790], [30, 790], [30, 138], [40, 138]], etiqueta: 'PCSrc', et: [36, 770], valorEn: [36, 226, 'start'], ancla: 'start', nombre: 'PCSrc', lleva: 'Elige el próximo PC: 00 = PC + 4, 01 = salto condicional, 10 = J/JAL, 11 = JR/JALR/RET.' },
  { id: 'c-regdst', de: ['uc', 'RegDst'], a: ['muxwa', 'selección'], tipo: 'ctrl', bits: 1, senal: 'RegDst', pts: [[525, 740], [525, 384]], etiqueta: 'RegDst', et: [519, 720], valorEn: [492, 412, 'start'], ancla: 'end', nombre: 'RegDst', lleva: 'Selección del MUX WA: 1 = Rd, 0 = Rs2.' },
  { id: 'c-regwrite', de: ['uc', 'RegWrite'], a: ['bank', 'RegWrite'], tipo: 'ctrl', bits: 1, senal: 'RegWrite', pts: [[568, 740], [568, 470], [590, 470]], etiqueta: 'RegWrite', et: [574, 720], valorEn: [598, 478, 'start'], ancla: 'start', nombre: 'RegWrite', lleva: 'Habilita la escritura en el banco. Vale 0 en STW, saltos y CMP.' },
  { id: 'c-alusrc', de: ['uc', 'ALUSrc'], a: ['muxb', 'selección'], tipo: 'ctrl', bits: 1, senal: 'ALUSrc', pts: [[862, 740], [862, 353]], etiqueta: 'ALUSrc', et: [868, 720], valorEn: [862, 386, 'middle'], ancla: 'start', nombre: 'ALUSrc', lleva: 'Selección del MUX B: 0 = registro, 1 = inmediato extendido.' },
  { id: 'c-aluop', de: ['uc', 'ALUOp'], a: ['aluctl', 'ALUOp'], tipo: 'ctrl', bits: 2, senal: 'ALUOp', pts: [[1005, 740], [1005, 596]], etiqueta: 'ALUOp', et: [1011, 720], valorEn: [1011, 626, 'start'], ancla: 'start', nombre: 'ALUOp', lleva: 'Le indica al Control de ALU: 00 suma, 01 resta, 10 según funct5.' },
  { id: 'c-memread', de: ['uc', 'MemRead'], a: ['dmem', 'MemRead'], tipo: 'ctrl', bits: 1, senal: 'MemRead', pts: [[1180, 740], [1180, 390]], etiqueta: 'MemRead', et: [1174, 720], valorEn: [1174, 420, 'end'], ancla: 'end', nombre: 'MemRead', lleva: 'Habilita la lectura de la memoria de datos. Solo vale 1 en LDW.' },
  { id: 'c-memwrite', de: ['uc', 'MemWrite'], a: ['dmem', 'MemWrite'], tipo: 'ctrl', bits: 1, senal: 'MemWrite', pts: [[1250, 740], [1250, 390]], etiqueta: 'MemWrite', et: [1256, 720], valorEn: [1256, 420, 'start'], ancla: 'start', nombre: 'MemWrite', lleva: 'Habilita la escritura en la memoria de datos. Solo vale 1 en STW.' },
  { id: 'c-memtoreg', de: ['uc', 'MemToReg'], a: ['muxwd', 'selección'], tipo: 'ctrl', bits: 1, senal: 'MemToReg', pts: [[1350, 740], [1350, 313]], etiqueta: 'MemToReg', et: [1344, 600], valorEn: [1345, 470, 'middle'], ancla: 'end', nombre: 'MemToReg', lleva: 'Selección del MUX WD: 0 = resultado de la ALU, 1 = dato de memoria.' },
];

export const bloque = (id) => BLOQUES.find((b) => b.id === id);
export const cable = (id) => CABLES.find((c) => c.id === id);

export const entradasDe = (id) => CABLES.filter((c) => c.a[0] === id);
export const salidasDe = (id) => CABLES.filter((c) => c.de[0] === id);
export const controlesDe = (id) => CABLES.filter((c) => c.a[0] === id && (c.tipo === 'ctrl' || c.tipo === 'aluctl'));

export function longitud(pts) {
  let l = 0;
  for (let i = 1; i < pts.length; i += 1) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
}

export function cajaDe(pts) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

// Cruces entre cables que no comparten origen: el dibujo los marca con un puente.
export function cruces() {
  const segs = [];
  for (const c of CABLES) {
    for (let i = 1; i < c.pts.length; i += 1) segs.push({ c, p: c.pts[i - 1], q: c.pts[i] });
  }
  const resultado = [];
  for (let i = 0; i < segs.length; i += 1) {
    for (let j = i + 1; j < segs.length; j += 1) {
      const s = segs[i];
      const t = segs[j];
      if (s.c === t.c || s.c.de.join() === t.c.de.join()) continue;
      const sv = s.p[0] === s.q[0];
      const tv = t.p[0] === t.q[0];
      if (sv === tv) continue;
      const v = sv ? s : t;
      const h = sv ? t : s;
      const x = v.p[0];
      const y = h.p[1];
      const dentro = (a, b, z) => z > Math.min(a, b) + 1 && z < Math.max(a, b) - 1;
      if (dentro(h.p[0], h.q[0], x) && dentro(v.p[1], v.q[1], y)) resultado.push({ x, y, arriba: v.c.id, abajo: h.c.id });
    }
  }
  return resultado;
}
