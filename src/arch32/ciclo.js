// Ciclo único de ARCH-32 (nivel 3): ejecuta una instrucción y registra qué valor
// recorre cada parte del camino de datos.

import { codificar, cumpleCondicion } from './isa.js';
import { senalesDe, controlAlu } from './control.js';
import { operar } from './alu.js';

export function crearEstado({ pc = 0, regs = {}, mem = {}, flags = {} } = {}) {
  const r = new Array(16).fill(0);
  for (const [k, v] of Object.entries(regs)) if (Number(k) !== 0) r[Number(k)] = v >>> 0;
  return {
    pc: pc >>> 0,
    regs: r,
    mem: new Map(Object.entries(mem).map(([dir, v]) => [Number(dir) >>> 0, v >>> 0])),
    flags: { n: 0, z: 0, c: 0, v: 0, ...flags },
  };
}

export const clonarEstado = (e) => ({ pc: e.pc, regs: [...e.regs], mem: new Map(e.mem), flags: { ...e.flags } });

export function ejecutar(instr, antes) {
  const despues = clonarEstado(antes);
  const cod = codificar(instr);
  const senales = senalesDe(instr);
  const avisos = [];
  const pc = antes.pc >>> 0;
  const pc4 = (pc + 4) >>> 0;
  const leer = (r) => (r === 0 ? 0 : antes.regs[r]);

  const imm32 = ['R', 'S'].includes(instr.formato) ? null : instr.imm >>> 0;
  const ra = ['B', 'J', 'U', 'SYS'].includes(instr.formato) ? null : instr.rs1;
  const rb = instr.formato === 'R' ? instr.rs2 : instr.mnem === 'STW' ? instr.rd : null;
  const a = ra === null ? null : leer(ra);
  const bReg = rb === null ? null : leer(rb);
  const b = senales.ALUSrc === '1' ? imm32 : bReg;
  const aluSel = controlAlu(senales.ALUOp, instr.funct5);
  const usaAlu = ['R', 'I', 'LDW', 'STW', 'CMP'].includes(instr.tipo);
  const alu = usaAlu ? operar(aluSel, a ?? 0, b ?? 0) : null;

  let dir = null;
  let datoLeido = null;
  let wd = null;
  if (instr.tipo === 'LDW' || instr.tipo === 'STW') {
    dir = alu.f;
    if (dir % 4 !== 0) avisos.push(`La dirección #${dir} no es múltiplo de 4: en ARCH-32 las palabras deben estar alineadas.`);
  }
  if (instr.tipo === 'LDW') {
    datoLeido = antes.mem.get(dir) ?? 0;
    wd = datoLeido;
  } else if (instr.tipo === 'R' || instr.tipo === 'I') {
    wd = alu.f;
  } else if (instr.tipo === 'JAL' || instr.tipo === 'JALR') {
    wd = pc4;
  }
  if (instr.tipo === 'STW') despues.mem.set(dir, bReg);

  const escribe = senales.RegWrite === '1';
  if (escribe && instr.rd !== 0) despues.regs[instr.rd] = wd;
  if (escribe && instr.rd === 0) avisos.push('R0 está cableado a 0: la escritura se pierde.');

  if (senales.FlagWr === '1') despues.flags = { n: alu.n, z: alu.z, c: alu.c, v: alu.v };

  let salta = false;
  let destino = null;
  let pcNuevo = pc4;
  if (instr.tipo === 'B') {
    destino = (pc4 + instr.imm * 4) >>> 0;
    salta = cumpleCondicion(instr.mnem, antes.flags);
    if (salta) pcNuevo = destino;
  } else if (instr.tipo === 'J' || instr.tipo === 'JAL') {
    destino = (pc4 + instr.imm * 4) >>> 0;
    salta = true;
    pcNuevo = destino;
  } else if (instr.tipo === 'JR' || instr.tipo === 'JALR') {
    destino = (a + instr.imm * 4) >>> 0;
    salta = true;
    pcNuevo = destino;
  }
  despues.pc = pcNuevo;

  return {
    instr, cod, senales, avisos,
    pc, pc4, pcNuevo, salta, destino,
    ra, rb, a, bReg, b, imm32, aluSel, alu,
    dir, datoLeido, datoStore: instr.tipo === 'STW' ? bReg : null,
    wd, escribe, wa: escribe ? instr.rd : null,
    flagsAntes: { ...antes.flags }, flagsDespues: { ...despues.flags },
    antes, despues,
  };
}
