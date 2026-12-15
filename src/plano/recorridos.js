// Convierte la traza de una instrucción (arch32/ciclo.js) en los pasos del
// recorrido por el plano: qué se ilumina, qué valor lleva cada cable y qué
// se le pregunta al estudiante antes de mostrarlo.

import { CONDICION, NOMBRE_INMEDIATO, menos } from '../arch32/isa.js';
import { ALUOP } from '../arch32/control.js';
import { bitsSel, operacion } from '../arch32/alu.js';
import { cable } from './modelo.js';

export const FASES = [
  { id: 'IF', nombre: 'Búsqueda', sigla: 'IF', detalle: 'Instruction Fetch' },
  { id: 'ID', nombre: 'Decodificación', sigla: 'ID', detalle: 'Instruction Decode' },
  { id: 'EX', nombre: 'Ejecución', sigla: 'EX', detalle: 'Execute' },
  { id: 'MEM', nombre: 'Memoria', sigla: 'MEM', detalle: 'Memory Access' },
  { id: 'WB', nombre: 'Escritura', sigla: 'WB', detalle: 'Write Back' },
];

export const PRESETS = [
  { id: 'ldw', texto: 'LDW R9, [R0+#24000]', titulo: 'Cargar de memoria', origen: 'Ejercicio resuelto de Hasbani, capítulo 4', estado: { pc: 8000, mem: { 24000: 20 } } },
  { id: 'add', texto: 'ADD R4, R12, R5', titulo: 'Sumar dos registros', origen: 'TP 8, ejercicio 8', estado: { pc: 8004, regs: { 12: 30, 5: 12 } } },
  { id: 'stw', texto: 'STW R10, [R1+#32000]', titulo: 'Guardar en memoria', origen: 'TP 8, ejercicio 12', estado: { pc: 8008, regs: { 1: 100, 10: 77 } } },
  { id: 'subi', texto: 'SUBI R5, R9, #1600', titulo: 'Restar un inmediato', origen: 'TP 8, ejercicio 12, con #1600 porque #16000 no entra en imm13', estado: { pc: 8012, regs: { 9: 2000 } } },
  { id: 'cmp', texto: 'CMP R4, R6', titulo: 'Comparar', origen: 'Deja Z = 1 para el salto', estado: { pc: 8016, regs: { 4: 42, 6: 42 } } },
  { id: 'beq', texto: 'BEQ #3', titulo: 'Salto condicional', origen: 'TP 8, ejercicio 13, con Z = 1', estado: { pc: 8020, flags: { z: 1 } } },
  { id: 'jal', texto: 'JAL #4', titulo: 'Llamada a subrutina', origen: 'Salto incondicional con enlace en LR (R15)', estado: { pc: 8024 } },
  { id: 'ret', texto: 'RET', titulo: 'Retorno de subrutina', origen: 'Salto por registro: vuelve a la dirección en R15 (LR)', estado: { pc: 8040, regs: { 15: 8028 } } },
];

export const n = (v) => `#${menos(v | 0)}`;
export const u = (v) => `#${v >>> 0}`;
const r = (x) => `R${x}`;
const hex = (v) => `0x${(v >>> 0).toString(16).toUpperCase()}`;

const ES_CONTROL = (id) => {
  const c = cable(id);
  return c && (c.tipo === 'ctrl' || c.tipo === 'aluctl');
};

function queEs(t) {
  const { instr } = t;
  switch (instr.tipo) {
    case 'R': return `una instrucción tipo R (${instr.mnem})`;
    case 'I': return `una instrucción tipo I (${instr.mnem}, con inmediato)`;
    case 'LDW': return 'LDW: cargar una palabra de memoria';
    case 'STW': return 'STW: guardar una palabra en memoria';
    case 'CMP': return `${instr.mnem}: comparar sin guardar el resultado`;
    case 'B': return `un salto condicional (${instr.mnem}: salta si ${CONDICION[instr.mnem]})`;
    case 'J': return 'un salto incondicional (J)';
    case 'JAL': return `una llamada a subrutina (JAL: salta y guarda PC + 4 en ${r(instr.rd)})`;
    case 'JR': return instr.mnem === 'RET' ? 'un retorno de subrutina (RET: salta a R15 / LR)' : `un salto por registro (JR ${r(instr.rs1)})`;
    case 'JALR': return `una llamada por registro (JALR: salta a ${r(instr.rs1)} y guarda PC + 4 en ${r(instr.rd)})`;
    default: return instr.mnem;
  }
}

export function recorrido(t) {
  const { instr, senales: s } = t;
  const campos = Object.fromEntries(t.cod.campos.map((c) => [c.rol, c]));
  const pasos = [];
  const paso = (p) => pasos.push({ bloques: [], cables: [], valores: {}, descartados: [], apagados: [], ...p });
  const op = t.alu ? operacion(t.aluSel) : null;
  const esMemoria = instr.tipo === 'LDW' || instr.tipo === 'STW';
  const escribe = s.RegWrite === '1';

  paso({
    fase: 'IF', clave: 'pc', titulo: 'El PC apunta a la instrucción',
    texto: `El PC vale ${u(t.pc)}. Esa dirección viaja a la memoria de instrucciones para buscar la palabra que hay ahí.`,
    bloques: ['pc', 'imem'], cables: ['pc-imem'], valores: { 'pc-imem': u(t.pc) },
  });
  paso({
    fase: 'IF', clave: 'ir', titulo: 'La instrucción queda en el IR',
    texto: `La memoria entrega ${t.cod.hex}, que es ${instr.texto}, y queda en el IR. Desde ahí cada campo sale por su propio cable.`,
    bloques: ['imem'], ir: true,
  });
  paso({
    fase: 'IF', clave: 'pc4', titulo: 'PC Siguiente ya calcula PC + 4',
    texto: `Al mismo tiempo, PC Siguiente recibe ${u(t.pc)} y calcula ${u(t.pc4)}: la próxima instrucción está 4 bytes más adelante.`,
    bloques: ['pcnext'], cables: ['pc-pcnext'], valores: { 'pc-pcnext': u(t.pc) }, ir: true,
  });

  paso({
    fase: 'ID', clave: 'opcode', titulo: 'La UC lee el opcode',
    texto: `El opcode ${campos.opcode.bits} llega a la UC: es ${queEs(t)}. Con eso la UC fija todas las señales de control de este ciclo (las ves en la tabla de señales).`,
    bloques: ['uc'], cables: ['f-op'], valores: { 'f-op': campos.opcode.bits }, ir: true, senales: true,
  });

  if (instr.tipo === 'B') {
    paso({
      fase: 'ID', clave: 'cond', titulo: 'El campo cond dice qué condición mirar',
      texto: `En el formato B, los bits [25:22] no son un registro: son cond = ${campos.cond.bits}, que para la UC significa ${instr.mnem} (salta si ${CONDICION[instr.mnem]}). Un salto no lee registros ni escribe en el banco.`,
      bloques: ['uc', 'imem'], ir: true, senales: true,
    });
  } else if (instr.tipo === 'J' || instr.tipo === 'JAL') {
    if (instr.tipo === 'J') {
      paso({
        fase: 'ID', clave: 'salto-incond', titulo: 'Un salto directo no lee operandos',
        texto: 'J no lee registros fuente ni escribe en el banco: solo usa el desplazamiento off22 de la propia instrucción.',
        bloques: ['uc', 'imem'], ir: true, senales: true,
      });
    }
  } else {
    const leidos = [t.ra, t.rb].filter((x) => x !== null);
    const cables = ['f-rs1', 'bank-a'];
    const valores = { 'f-rs1': r(t.ra), 'bank-a': n(t.a) };
    let texto;
    if (instr.formato === 'R') {
      cables.push('f-rs2', 'bank-b');
      Object.assign(valores, { 'f-rs2': r(t.rb), 'bank-b': n(t.bReg) });
      texto = `Rs1 = ${r(t.ra)} va al puerto RA y Rs2 = ${r(t.rb)} al puerto RB. El banco lee los dos a la vez: sale ${n(t.a)} por A y ${n(t.bReg)} por B.`;
    } else if (instr.tipo === 'STW') {
      cables.push('bank-b');
      valores['bank-b'] = n(t.bReg);
      texto = `Se leen dos registros: la base Rb = ${r(t.ra)} por RA (sale ${n(t.a)} por A) y Rx = ${r(t.rb)}, el dato a guardar, por el puerto B (sale ${n(t.bReg)}). El dibujo del nivel 3 no muestra cómo llega el campo Rx al puerto RB: tomalo como dado.`;
    } else if (instr.tipo === 'LDW') {
      texto = `El campo Rb = ${r(t.ra)} es la base: va al puerto RA y el banco entrega ${n(t.a)} por A.`;
    } else if (instr.formato === 'Rj') {
      valores['bank-a'] = u(t.a);
      texto = `${instr.mnem === 'RET' ? 'RET lee R15 (LR)' : `Rs = ${r(t.ra)} va al puerto RA`}: el banco entrega la dirección destino ${u(t.a)} por A.`;
    } else {
      texto = `Rs1 = ${r(t.ra)} va al puerto RA y el banco entrega ${n(t.a)} por A. El segundo operando no es un registro: lo trae la propia instrucción.`;
    }
    paso({ fase: 'ID', clave: 'leer', titulo: 'El banco lee los registros fuente', texto, bloques: ['bank'], cables, valores, ir: true, leidos, fantasma: instr.tipo === 'STW' });
  }

  if (escribe) {
    paso({
      fase: 'ID', clave: 'destino', titulo: 'Se prepara el registro destino',
      texto: `El campo Rd = ${r(instr.rd)} llega al MUX WA. Con RegDst = 1 pasa al puerto WA: el resultado se va a escribir en ${r(instr.rd)}, pero recién al final del ciclo.`,
      bloques: ['muxwa', 'bank'], cables: ['f-rd', 'c-regdst', 'muxwa-wa'], descartados: ['f-rs2-wa'],
      valores: { 'f-rd': r(instr.rd), 'c-regdst': '1', 'muxwa-wa': r(instr.rd) }, ir: true,
    });
  }

  if (instr.formato !== 'R' && !(instr.formato === 'Rj' && instr.imm === 0)) {
    const nombre = NOMBRE_INMEDIATO[instr.formato];
    const negativo = instr.imm < 0;
    paso({
      fase: 'ID', clave: 'ext', titulo: 'El extensor de signo completa el inmediato',
      texto: `El campo ${nombre} = ${n(instr.imm)} tiene ${campos.imm.ancho} bits y la ALU trabaja con 32. El extensor copia el bit de signo (${negativo ? '1' : '0'}) hacia la izquierda: queda ${n(t.imm32)} en 32 bits (${hex(t.imm32)}).`,
      bloques: ['ext'], cables: ['f-imm'], valores: { 'f-imm': n(instr.imm) }, ir: true,
    });
  }

  if (['B', 'J', 'JAL', 'JR', 'JALR'].includes(instr.tipo)) {
    if (instr.tipo === 'JR' || instr.tipo === 'JALR') {
      paso({
        fase: 'EX', clave: 'salto', titulo: 'El salto por registro toma el valor del banco',
        texto: `Con PCSrc = 11, PC Siguiente toma la dirección que salió del banco (${u(t.a)})${instr.imm !== 0 ? ` más ${n(instr.imm * 4)} bytes` : ''}: el destino es ${u(t.destino)}.`,
        bloques: ['bank', 'pcnext'], cables: ['bank-a', 'c-pcsrc'],
        valores: { 'bank-a': u(t.a), 'c-pcsrc': s.PCSrc }, senales: ['PCSrc'],
      });
    } else {
      const bytes = instr.imm * 4;
      paso({
        fase: 'EX', clave: 'sl2', titulo: 'Shift Left 2 pasa de palabras a bytes',
        texto: `El salto está escrito en palabras (${n(instr.imm)}) pero el PC cuenta bytes. Shift Left 2 corre el valor 2 bits a la izquierda, o sea lo multiplica por 4: ${n(bytes)} bytes.`,
        bloques: ['ext', 'sl2', 'pcnext'], cables: ['ext-sl2', 'sl2-pcnext'], valores: { 'sl2-pcnext': n(bytes) },
      });
      if (instr.tipo === 'B') {
        paso({
          fase: 'EX', clave: 'salto', titulo: '¿Hasta dónde salta?',
          texto: `PC Siguiente suma el desplazamiento a PC + 4: ${u(t.pc4)} + ${n(bytes)} = ${u(t.destino)}.`,
          bloques: ['pcnext'], cables: ['sl2-pcnext', 'pc-pcnext'], valores: { 'sl2-pcnext': n(bytes), 'pc-pcnext': u(t.pc) },
          pregunta: {
            texto: `El salto está en ${u(t.pc)} y desplaza ${n(instr.imm)} palabras. Si se cumple la condición, ¿a qué dirección va?`,
            opciones: [
              { texto: u(t.destino), correcta: true, por: `Se suma a PC + 4 (${u(t.pc4)}) el desplazamiento en bytes (${n(bytes)}).` },
              { texto: u(t.pc + bytes), correcta: false, por: 'Falta el + 4: el desplazamiento se cuenta desde la instrucción siguiente.' },
              { texto: u(t.pc4 + instr.imm), correcta: false, por: 'Falta pasar a bytes: Shift Left 2 multiplica el desplazamiento por 4.' },
            ],
          },
        });
        const { z } = t.flagsAntes;
        paso({
          fase: 'EX', clave: 'flags', titulo: 'PC Siguiente mira las banderas',
          texto: `Llega Z = ${z}, que dejó una comparación anterior. ${instr.mnem} salta si ${CONDICION[instr.mnem]}: ${t.salta ? 'la condición se cumple, salta.' : 'la condición no se cumple, sigue en secuencia.'} La tabla de la cátedra marca ALUOp = 01 (resta) para los saltos; en este dibujo la decisión se toma con las banderas que llegan a PC Siguiente.`,
          bloques: ['pcnext'], cables: ['alu-flags', 'c-pcsrc'],
          valores: { 'alu-flags': `N${t.flagsAntes.n} Z${z} C${t.flagsAntes.c} V${t.flagsAntes.v}`, 'c-pcsrc': s.PCSrc }, senales: ['PCSrc'],
        });
      } else {
        paso({
          fase: 'EX', clave: 'salto', titulo: 'Salto incondicional al destino',
          texto: `Con PCSrc = 10, PC Siguiente no mira las banderas: suma ${u(t.pc4)} + ${n(bytes)} = ${u(t.destino)} y salta siempre.`,
          bloques: ['pcnext'], cables: ['sl2-pcnext', 'pc-pcnext', 'c-pcsrc'],
          valores: { 'sl2-pcnext': n(bytes), 'pc-pcnext': u(t.pc), 'c-pcsrc': s.PCSrc }, senales: ['PCSrc'],
        });
      }
    }
    paso({
      fase: 'MEM', clave: 'mem', titulo: 'Un salto no usa la memoria de datos',
      texto: 'MemRead = 0 y MemWrite = 0: la memoria de datos no hace nada en este ciclo.',
      bloques: ['dmem'], apagados: ['c-memread', 'c-memwrite'], valores: { 'c-memread': '0', 'c-memwrite': '0' },
    });
    if (escribe) {
      paso({
        fase: 'WB', clave: 'fin', titulo: 'Se guarda el enlace y salta el PC',
        texto: `RegWrite = 1: guarda la dirección de retorno ${u(t.wd)} (PC + 4) en ${r(instr.rd)} para poder volver después. Con PCSrc = ${s.PCSrc}, el PC toma ${u(t.pcNuevo)}.`,
        bloques: ['bank', 'pcnext', 'pc'], cables: ['c-regwrite', 'pcnext-pc', 'c-pcsrc'],
        valores: { 'c-regwrite': '1', 'pcnext-pc': u(t.pcNuevo), 'c-pcsrc': s.PCSrc }, senales: ['RegWrite', 'PCSrc'], despues: true, escrito: instr.rd,
      });
    } else {
      paso({
        fase: 'WB', clave: 'fin', titulo: 'El PC toma el nuevo valor',
        texto: instr.tipo === 'B'
          ? `RegWrite = 0: no se escribe ningún registro. Con PCSrc = 01 el PC toma ${u(t.pcNuevo)}${t.salta ? ', el destino del salto.' : ', PC + 4, porque no se cumplió la condición.'}`
          : `RegWrite = 0: no se escribe ningún registro. Con PCSrc = ${s.PCSrc} el PC toma ${u(t.pcNuevo)}.`,
        bloques: ['pcnext', 'pc'], cables: ['pcnext-pc', 'c-pcsrc'], apagados: ['c-regwrite'],
        valores: { 'pcnext-pc': u(t.pcNuevo), 'c-pcsrc': s.PCSrc, 'c-regwrite': '0' }, despues: true,
      });
    }
    return terminar(pasos, t);
  }

  const muxB = s.ALUSrc === '1'
    ? { entra: 'ext-muxb', sale: 'bank-b', valor: n(t.imm32), que: 'el inmediato extendido' }
    : { entra: 'bank-b', sale: 'ext-muxb', valor: n(t.bReg), que: `el registro que sale por B (${r(t.rb)})` };
  paso({
    fase: 'EX', clave: 'muxb', titulo: 'El MUX B elige el segundo operando',
    texto: `ALUSrc = ${s.ALUSrc}: el MUX B deja pasar ${muxB.que}, ${muxB.valor}, hacia la entrada B de la ALU.`,
    bloques: ['muxb'], cables: [muxB.entra, 'c-alusrc', 'muxb-alu'], descartados: [muxB.sale],
    valores: { [muxB.entra]: muxB.valor, 'c-alusrc': s.ALUSrc, 'muxb-alu': muxB.valor }, senales: ['ALUSrc'],
    pregunta: {
      texto: `¿Qué deja pasar el MUX B hacia la ALU en ${instr.mnem}? Elegí una opción o tocá el cable en el plano.`,
      opciones: [
        { texto: 'El registro que sale por B', cable: 'bank-b', correcta: s.ALUSrc === '0', por: s.ALUSrc === '0' ? 'Las instrucciones tipo R operan con dos registros: ALUSrc = 0.' : `${instr.mnem} trae el segundo operando en la instrucción: ALUSrc = 1.` },
        { texto: 'El inmediato extendido', cable: 'ext-muxb', correcta: s.ALUSrc === '1', por: s.ALUSrc === '1' ? `${instr.mnem} usa el inmediato de la instrucción como segundo operando: ALUSrc = 1.` : 'En tipo R no hay inmediato: el segundo operando es el registro Rs2 (ALUSrc = 0).' },
      ],
    },
  });

  const conFunct = s.ALUOp === '10';
  paso({
    fase: 'EX', clave: 'aluctl', titulo: 'El Control de ALU elige la operación',
    texto: conFunct
      ? `ALUOp = 10 (${ALUOP['10']}) y funct5 = ${campos.funct5.bits}: el Control de ALU genera ALU Sel = ${bitsSel(t.aluSel)}, que es ${op.nombre}.`
      : `ALUOp = ${s.ALUOp} (${ALUOP[s.ALUOp]}): el Control de ALU genera ALU Sel = ${bitsSel(t.aluSel)}, que es ${op.nombre}, sin mirar funct5.${esMemoria ? ' LDW y STW siempre suman base + desplazamiento.' : ''}`,
    bloques: ['aluctl'], cables: ['c-aluop', 'aluctl-alu', ...(conFunct ? ['f-funct'] : [])],
    valores: { 'c-aluop': s.ALUOp, 'aluctl-alu': bitsSel(t.aluSel), ...(conFunct ? { 'f-funct': campos.funct5.bits } : {}) }, senales: ['ALUOp'],
  });

  const cuenta = op.nombre === 'NOT' ? `NOT ${n(t.a)}` : op.nombre === 'PASS_A' ? `${n(t.a)} (pasa A)` : `${n(t.a)} ${op.rtl.split(' ')[1]} ${n(t.b)}`;
  let sobreF = '';
  if (esMemoria) sobreF = ' Ese número es una dirección de memoria, no un dato.';
  if (instr.tipo === 'CMP') sobreF = ` No se guarda: solo importan las banderas N = ${t.alu.n}, Z = ${t.alu.z}, C = ${t.alu.c}, V = ${t.alu.v}.`;
  paso({
    fase: 'EX', clave: 'alu', titulo: 'La ALU calcula',
    texto: `La ALU hace ${cuenta} = ${esMemoria ? u(t.alu.f) : n(t.alu.f)}.${sobreF}`,
    bloques: ['alu'], cables: ['bank-a', 'muxb-alu', 'alu-f', ...(instr.tipo === 'CMP' ? ['alu-flags'] : [])],
    valores: {
      'bank-a': n(t.a), 'muxb-alu': n(t.b), 'alu-f': esMemoria ? u(t.alu.f) : n(t.alu.f),
      ...(instr.tipo === 'CMP' ? { 'alu-flags': `N${t.alu.n} Z${t.alu.z} C${t.alu.c} V${t.alu.v}` } : {}),
    },
  });

  if (instr.tipo === 'LDW') {
    paso({
      fase: 'MEM', clave: 'mem', titulo: 'La memoria de datos entrega la palabra',
      texto: `La dirección ${u(t.dir)} llega a la memoria de datos con MemRead = 1. La memoria entrega lo que hay guardado ahí: M[${u(t.dir)}] = ${n(t.datoLeido)}.`,
      bloques: ['dmem'], cables: ['alu-f', 'f-dir', 'c-memread', 'dmem-muxwd'],
      valores: { 'f-dir': u(t.dir), 'c-memread': '1', 'dmem-muxwd': n(t.datoLeido) }, senales: ['MemRead'], mem: true,
    });
  } else if (instr.tipo === 'STW') {
    paso({
      fase: 'MEM', clave: 'mem', titulo: 'La memoria guarda el dato',
      texto: `A la memoria llegan dos cosas: la dirección ${u(t.dir)}, que calculó la ALU, y ${n(t.datoStore)}, el contenido de ${r(t.rb)}, por Dato STORE. Con MemWrite = 1 queda M[${u(t.dir)}] = ${n(t.datoStore)}.`,
      bloques: ['dmem'], cables: ['alu-f', 'f-dir', 'dato-store', 'c-memwrite'],
      valores: { 'f-dir': u(t.dir), 'dato-store': n(t.datoStore), 'c-memwrite': '1' }, senales: ['MemWrite'], mem: true, despues: true,
      pregunta: {
        texto: '¿Por qué cable llega a la memoria el valor que se va a guardar? Elegí una opción o tocá el cable.',
        opciones: [
          { texto: 'Dato STORE, que sale del puerto B del banco', cable: 'dato-store', correcta: true, por: `El dato es el contenido de ${r(t.rb)}: sale del banco y va directo a la memoria.` },
          { texto: 'La dirección que sale de la ALU', cable: 'f-dir', correcta: false, por: 'La ALU calcula dónde guardar, no qué guardar.' },
          { texto: 'El bypass hacia el MUX WD', cable: 'f-bypass', correcta: false, por: 'El bypass lleva el resultado de la ALU al MUX WD, no a la memoria.' },
        ],
      },
    });
  } else {
    paso({
      fase: 'MEM', clave: 'mem', titulo: 'La memoria de datos no participa',
      texto: `${instr.mnem} no accede a memoria: MemRead = 0 y MemWrite = 0. El resultado de la ALU sigue de largo por el bypass hacia el MUX WD.`,
      bloques: ['dmem'], cables: ['alu-f', 'f-bypass'], apagados: ['c-memread', 'c-memwrite'],
      valores: { 'f-bypass': n(t.alu.f), 'c-memread': '0', 'c-memwrite': '0' },
    });
  }

  if (escribe) {
    const deMemoria = s.MemToReg === '1';
    const elegido = deMemoria ? 'dmem-muxwd' : 'f-bypass';
    const otro = deMemoria ? 'f-bypass' : 'dmem-muxwd';
    const delAlu = esMemoria ? u(t.alu.f) : n(t.alu.f);
    paso({
      fase: 'WB', clave: 'muxwd', titulo: 'El MUX WD elige qué vuelve al banco',
      texto: deMemoria
        ? `MemToReg = 1: el MUX WD elige el dato de memoria, ${n(t.datoLeido)}. El ${delAlu} de la ALU también llega por el bypass, pero se descarta: era la dirección.`
        : `MemToReg = 0: el MUX WD elige el resultado de la ALU, ${n(t.alu.f)}. La salida de la memoria se descarta: MemRead = 0, no se leyó nada.`,
      bloques: ['muxwd'], cables: [elegido, 'c-memtoreg', 'muxwd-wd'], descartados: [otro],
      valores: { [elegido]: n(t.wd), 'c-memtoreg': s.MemToReg, 'muxwd-wd': n(t.wd), ...(deMemoria ? { 'f-bypass': delAlu } : {}) }, senales: ['MemToReg'],
      pregunta: {
        texto: deMemoria
          ? `La ALU entregó ${delAlu} y la memoria entregó ${n(t.datoLeido)}. ¿Cuál llega a ${r(instr.rd)}? Tocá el cable por donde vuelve.`
          : `¿Por qué cable vuelve al banco el resultado de ${instr.mnem}? Elegí una opción o tocá el cable.`,
        opciones: [
          { texto: `${delAlu}, el resultado de la ALU (bypass)`, cable: 'f-bypass', correcta: !deMemoria, por: deMemoria ? `${delAlu} es la dirección que calculó la ALU: con MemToReg = 1 se descarta.` : `${instr.mnem} escribe lo que calculó la ALU: MemToReg = 0.` },
          { texto: deMemoria ? `${n(t.datoLeido)}, el dato leído de memoria` : 'La salida de la memoria de datos', cable: 'dmem-muxwd', correcta: deMemoria, por: deMemoria ? 'LDW escribe en el registro el dato de memoria: MemToReg = 1.' : `${instr.mnem} no lee memoria (MemRead = 0): esa salida no trae nada útil.` },
        ],
      },
    });
    paso({
      fase: 'WB', clave: 'fin', titulo: 'Se escribe el registro destino',
      texto: `${instr.rd === 0 ? 'RegWrite = 1, pero R0 está cableado a 0: la escritura se pierde.' : `RegWrite = 1: el banco guarda ${n(t.wd)} en ${r(instr.rd)}.`} El PC toma ${u(t.pcNuevo)} y el ciclo de la próxima instrucción empieza de nuevo.`,
      bloques: ['bank', 'pc'], cables: ['muxwd-wd', 'c-regwrite', 'pcnext-pc'],
      valores: { 'muxwd-wd': n(t.wd), 'c-regwrite': '1', 'pcnext-pc': u(t.pcNuevo) }, senales: ['RegWrite'], despues: true, escrito: instr.rd,
    });
  } else {
    paso({
      fase: 'WB', clave: 'fin', titulo: 'Nada vuelve al banco',
      texto: instr.tipo === 'CMP'
        ? `RegWrite = 0: CMP no escribe registros. Con FlagWr = 1 quedan N = ${t.alu.n}, Z = ${t.alu.z}, C = ${t.alu.c}, V = ${t.alu.v} para el próximo salto (el nivel 4 las guarda en el PSR). El PC toma ${u(t.pcNuevo)}.`
        : `RegWrite = 0: STW no escribe registros, ya dejó el dato en memoria. El PC toma ${u(t.pcNuevo)}.`,
      bloques: ['pc', 'bank'], cables: ['pcnext-pc'], apagados: ['c-regwrite'],
      valores: { 'c-regwrite': '0', 'pcnext-pc': u(t.pcNuevo) }, senales: ['RegWrite', 'FlagWr'], despues: true,
    });
  }
  return terminar(pasos, t);
}

// Valor que lleva un cable aunque el paso todavía no lo muestre (para las preguntas).
export function valorDeCable(t, id) {
  const memoria = t.instr.tipo === 'LDW' || t.instr.tipo === 'STW';
  const v = { 'bank-b': t.bReg, 'ext-muxb': t.imm32, 'f-bypass': t.alu?.f, 'dmem-muxwd': t.datoLeido, 'f-dir': t.dir, 'dato-store': t.datoStore }[id];
  if (v === null || v === undefined) return undefined;
  return id === 'f-dir' || (id === 'f-bypass' && memoria) ? u(v) : n(v);
}

function terminar(pasos, t) {
  pasos.forEach((p, i) => { p.indice = i; });
  return { pasos, camino: caminoActivo(pasos, t) };
}

// Cables de datos que transportan algo que la instrucción usa (para el desafío
// "¿Por dónde pasa el dato?"): los recorridos menos los descartados y el control.
export function caminoActivo(pasos) {
  const usados = new Set();
  const descartados = new Set();
  for (const p of pasos) {
    p.cables.forEach((c) => usados.add(c));
    p.descartados.forEach((c) => descartados.add(c));
  }
  return [...usados].filter((c) => !ES_CONTROL(c) && !descartados.has(c));
}
