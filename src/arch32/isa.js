// Conjunto de instrucciones de ARCH-32 según el TP 5 de 2026:
// tablas de formatos, opcode, funct5 y cond.

export const OPCODE = {
  R: 0b000000, I: 0b000001, LDW: 0b000010, STW: 0b000011, B: 0b000100,
  J: 0b000101, U: 0b000110, RJ: 0b000111, PUSH: 0b001000, POP: 0b001001, SYS: 0b111111,
};

export const FUNCT5 = { ADD: 0, SUB: 1, AND: 2, OR: 3, XOR: 4, NOT: 5, MOV: 6, SHL: 7, SHR: 8, SAR: 9, CMP: 10 };

export const COND = {
  BEQ: 0, BNE: 1, BLT: 2, BLE: 3, BGT: 4, BGE: 5, BLTU: 6, BLEU: 7,
  BGTU: 8, BGEU: 9, BMI: 10, BPL: 11, BVS: 12, BVC: 13, BAL: 14,
};

export const CONDICION = {
  BEQ: 'Z = 1', BNE: 'Z = 0', BLT: 'N ≠ V', BLE: 'Z = 1 o N ≠ V', BGT: 'Z = 0 y N = V',
  BGE: 'N = V', BLTU: 'C = 0', BLEU: 'C = 0 o Z = 1', BGTU: 'C = 1 y Z = 0', BGEU: 'C = 1',
  BMI: 'N = 1', BPL: 'N = 0', BVS: 'V = 1', BVC: 'V = 0', BAL: 'siempre',
};

export function cumpleCondicion(mnem, { n, z, c, v }) {
  switch (mnem) {
    case 'BEQ': return z === 1;
    case 'BNE': return z === 0;
    case 'BLT': return n !== v;
    case 'BLE': return z === 1 || n !== v;
    case 'BGT': return z === 0 && n === v;
    case 'BGE': return n === v;
    case 'BLTU': return c === 0;
    case 'BLEU': return c === 0 || z === 1;
    case 'BGTU': return c === 1 && z === 0;
    case 'BGEU': return c === 1;
    case 'BMI': return n === 1;
    case 'BPL': return n === 0;
    case 'BVS': return v === 1;
    case 'BVC': return v === 0;
    case 'BAL': return true;
    default: return false;
  }
}

const TRES_REGISTROS = ['ADD', 'SUB', 'AND', 'OR', 'XOR', 'SHL', 'SHR', 'SAR'];
const CON_INMEDIATO = { ADDI: 'ADD', SUBI: 'SUB', ANDI: 'AND', ORI: 'OR', XORI: 'XOR', SHLI: 'SHL', SHRI: 'SHR', SARI: 'SAR' };
export const SIN_RECORRIDO = ['LUI', 'PUSH', 'POP', 'NOP', 'HALT'];
export const tieneRecorrido = (mnem) => !SIN_RECORRIDO.includes(String(mnem ?? '').toUpperCase());

export const ANCHO_INMEDIATO = { I: 13, M: 18, B: 22, J: 22, U: 22, Rj: 18 };
export const NOMBRE_INMEDIATO = { I: 'imm13', M: 'off18', B: 'off22', J: 'off22', U: 'imm22', Rj: 'off18' };

export const rango = (bits) => [-(2 ** (bits - 1)), 2 ** (bits - 1) - 1];
export const menos = (x) => String(x).replace('-', '−');

class ErrorDeSintaxis extends Error {}
const fallo = (error) => ({ ok: false, error });

function leerRegistro(texto, rol) {
  const s = String(texto ?? '').trim().toUpperCase();
  if (s === 'SP') return 14;
  if (s === 'LR') return 15;
  const m = s.match(/^R(\d{1,2})$/);
  if (m && Number(m[1]) <= 15) return Number(m[1]);
  throw new ErrorDeSintaxis(`"${String(texto ?? '').trim()}" no es un registro válido para ${rol}: usá R0 a R15.`);
}

function leerNumero(texto) {
  let s = String(texto ?? '').trim().replace(/\s+/g, '');
  if (s.startsWith('#')) s = s.slice(1);
  let signo = 1;
  if (s.startsWith('-') || s.startsWith('−')) { signo = -1; s = s.slice(1); } else if (s.startsWith('+')) s = s.slice(1);
  if (/^0x[0-9a-f]+$/i.test(s)) return signo * parseInt(s, 16);
  if (/^\d+$/.test(s)) return signo * Number(s);
  return null;
}

function inmediato(texto, formato) {
  const n = leerNumero(texto);
  if (n === null) throw new ErrorDeSintaxis(`"${String(texto ?? '').trim()}" no es un número: escribilo como #24000 (decimal) o 0x5DC0 (hexadecimal).`);
  const bits = ANCHO_INMEDIATO[formato];
  const [lo, hi] = formato === 'U' ? [-(2 ** (bits - 1)), 2 ** bits - 1] : rango(bits);
  if (n < lo || n > hi) {
    const detalle = formato === 'U' ? `en ${bits} bits va de ${menos(lo)} a ${hi}` : `con ${bits} bits con signo va de ${menos(lo)} a ${hi}`;
    throw new ErrorDeSintaxis(`#${menos(n)} no entra en ${NOMBRE_INMEDIATO[formato]}: ${detalle}.`);
  }
  return n;
}

function operandos(resto, cantidad, sintaxis) {
  const partes = resto.split(',').map((p) => p.trim()).filter(Boolean);
  if (partes.length !== cantidad) throw new ErrorDeSintaxis(`Se esperaba: ${sintaxis}`);
  return partes;
}

function operandoDeMemoria(resto, mnem) {
  const sintaxis = mnem === 'LDW' ? 'LDW Rd, [Rb+#off]' : 'STW Rs, [Rb+#off]';
  const coma = resto.indexOf(',');
  if (coma < 0) throw new ErrorDeSintaxis(`Se esperaba: ${sintaxis}`);
  const rx = leerRegistro(resto.slice(0, coma), mnem === 'LDW' ? 'el destino' : 'el dato a guardar');
  const despues = resto.slice(coma + 1).trim();
  let base;
  let desplazamiento = '#0';
  let negativo = false;
  const corchetes = despues.match(/^\[(.*)\]$/);
  if (corchetes) {
    const m = corchetes[1].match(/^\s*([A-Za-z]+\d{0,2})\s*(?:([+,\-−])\s*(.+?))?\s*$/);
    if (!m) throw new ErrorDeSintaxis(`Se esperaba: ${sintaxis}`);
    base = m[1];
    if (m[3] !== undefined) { desplazamiento = m[3]; negativo = m[2] === '-' || m[2] === '−'; }
  } else {
    const partes = despues.split(',').map((p) => p.trim());
    if (partes.length !== 2) throw new ErrorDeSintaxis(`Se esperaba: ${sintaxis} (también vale ${mnem} R${rx}, Rb, #off)`);
    [base, desplazamiento] = partes;
  }
  const rb = leerRegistro(base, 'la base');
  const n = leerNumero(desplazamiento);
  const off = inmediato(n === null ? desplazamiento : `#${negativo ? -n : n}`, 'M');
  return { rx, rb, off };
}

function textoCanonico(i) {
  const r = (n) => `R${n}`;
  const num = (n) => `#${menos(n)}`;
  switch (i.formato) {
    case 'R':
      if (i.mnem === 'CMP') return `CMP ${r(i.rs1)}, ${r(i.rs2)}`;
      if (i.mnem === 'NOT' || i.mnem === 'MOV') return `${i.mnem} ${r(i.rd)}, ${r(i.rs1)}`;
      return `${i.mnem} ${r(i.rd)}, ${r(i.rs1)}, ${r(i.rs2)}`;
    case 'I':
      if (i.mnem === 'CMPI') return `CMPI ${r(i.rs1)}, ${num(i.imm)}`;
      return `${i.mnem} ${r(i.rd)}, ${r(i.rs1)}, ${num(i.imm)}`;
    case 'M':
      return `${i.mnem} ${r(i.rd)}, [${r(i.rs1)}+${num(i.imm)}]`;
    case 'B':
      return `${i.mnem} ${num(i.imm)}`;
    case 'J':
      if (i.mnem === 'J' || i.rd === 15) return `${i.mnem} ${num(i.imm)}`;
      return `${i.mnem} ${r(i.rd)}, ${num(i.imm)}`;
    case 'U':
      return `${i.mnem} ${r(i.rd)}, ${num(i.imm)}`;
    case 'Rj':
      if (i.mnem === 'RET') return 'RET';
      if (i.mnem === 'JR') return i.imm === 0 ? `JR ${r(i.rs1)}` : `JR ${r(i.rs1)}, ${num(i.imm)}`;
      return i.imm === 0 ? `JALR ${r(i.rd)}, ${r(i.rs1)}` : `JALR ${r(i.rd)}, ${r(i.rs1)}, ${num(i.imm)}`;
    case 'S':
      return `${i.mnem} ${r(i.rd)}`;
    case 'SYS':
      return i.mnem;
    default:
      return i.mnem;
  }
}

const OPCODE_FORMATO = { R: OPCODE.R, I: OPCODE.I, B: OPCODE.B, J: OPCODE.J, U: OPCODE.U, Rj: OPCODE.RJ, SYS: OPCODE.SYS };

function lista(i) {
  const opcode = OPCODE_FORMATO[i.formato] ?? OPCODE[i.mnem];
  const instr = { rd: null, rs1: null, rs2: null, imm: null, funct5: null, cond: null, ...i, opcode };
  instr.texto = textoCanonico(instr);
  return { ok: true, instr };
}

// Traduce una línea de ensamblador ARCH-32 a una instrucción decodificada.
// Acepta las tres maneras de escribir LDW/STW que aparecen en el material:
// [Rb+#off] (TP 5), [Rb, #off] (Hasbani) y Rb, #off (TP 8).
export function ensamblar(texto) {
  const limpio = String(texto ?? '').split(';')[0].trim();
  if (!limpio) return fallo('Escribí una instrucción, por ejemplo ADD R3, R1, R2.');
  const m = limpio.match(/^([A-Za-z]+)(?:\s+(.*))?$/);
  if (!m) return fallo('Empezá por el mnemónico, por ejemplo ADD, LDW o BEQ.');
  const mnem = m[1].toUpperCase();
  const resto = (m[2] ?? '').trim();
  try {
    if (TRES_REGISTROS.includes(mnem)) {
      const [rd, ra, rb] = operandos(resto, 3, `${mnem} Rd, Ra, Rb`);
      return lista({ mnem, tipo: 'R', formato: 'R', rd: leerRegistro(rd, 'el destino'), rs1: leerRegistro(ra, 'Ra'), rs2: leerRegistro(rb, 'Rb'), funct5: FUNCT5[mnem] });
    }
    if (mnem === 'NOT' || mnem === 'MOV') {
      const [rd, ra] = operandos(resto, 2, `${mnem} Rd, ${mnem === 'NOT' ? 'Ra' : 'Rs'}`);
      return lista({ mnem, tipo: 'R', formato: 'R', rd: leerRegistro(rd, 'el destino'), rs1: leerRegistro(ra, 'el origen'), rs2: 0, funct5: FUNCT5[mnem] });
    }
    if (mnem === 'CMP') {
      const [ra, rb] = operandos(resto, 2, 'CMP Ra, Rb');
      return lista({ mnem, tipo: 'CMP', formato: 'R', rd: 0, rs1: leerRegistro(ra, 'Ra'), rs2: leerRegistro(rb, 'Rb'), funct5: FUNCT5.CMP });
    }
    if (mnem in CON_INMEDIATO) {
      const [rd, ra, imm] = operandos(resto, 3, `${mnem} Rd, Ra, #imm`);
      return lista({ mnem, tipo: 'I', formato: 'I', rd: leerRegistro(rd, 'el destino'), rs1: leerRegistro(ra, 'Ra'), imm: inmediato(imm, 'I'), funct5: FUNCT5[CON_INMEDIATO[mnem]] });
    }
    if (mnem === 'CMPI') {
      const [ra, imm] = operandos(resto, 2, 'CMPI Ra, #imm');
      return lista({ mnem, tipo: 'CMP', formato: 'I', rd: 0, rs1: leerRegistro(ra, 'Ra'), imm: inmediato(imm, 'I'), funct5: FUNCT5.CMP });
    }
    if (mnem === 'LDW' || mnem === 'STW') {
      const { rx, rb, off } = operandoDeMemoria(resto, mnem);
      return lista({ mnem, tipo: mnem, formato: 'M', rd: rx, rs1: rb, imm: off });
    }
    if (mnem in COND) {
      if (!resto) throw new ErrorDeSintaxis(`Se esperaba: ${mnem} #palabras (cuántas palabras salta desde PC + 4)`);
      return lista({ mnem, tipo: 'B', formato: 'B', cond: COND[mnem], imm: inmediato(resto, 'B') });
    }
    if (mnem === 'J') {
      if (!resto) throw new ErrorDeSintaxis('Se esperaba: J #off22');
      return lista({ mnem, tipo: 'J', formato: 'J', rd: 0, imm: inmediato(resto, 'J') });
    }
    if (mnem === 'JAL') {
      const partes = resto.split(',').map((p) => p.trim()).filter(Boolean);
      if (partes.length === 1) return lista({ mnem, tipo: 'JAL', formato: 'J', rd: 15, imm: inmediato(partes[0], 'J') });
      if (partes.length === 2) return lista({ mnem, tipo: 'JAL', formato: 'J', rd: leerRegistro(partes[0], 'el enlace'), imm: inmediato(partes[1], 'J') });
      throw new ErrorDeSintaxis('Se esperaba: JAL #off22 (o JAL Rd, #off22)');
    }
    if (mnem === 'LUI') {
      const [rd, imm] = operandos(resto, 2, 'LUI Rd, #imm22');
      return lista({ mnem, tipo: 'U', formato: 'U', rd: leerRegistro(rd, 'el destino'), imm: inmediato(imm, 'U') });
    }
    if (mnem === 'JR') {
      const partes = resto.split(',').map((p) => p.trim()).filter(Boolean);
      if (partes.length < 1 || partes.length > 2) throw new ErrorDeSintaxis('Se esperaba: JR Rs (o JR Rs, #off18)');
      return lista({ mnem, tipo: 'JR', formato: 'Rj', rd: 0, rs1: leerRegistro(partes[0], 'el destino del salto'), imm: partes[1] !== undefined ? inmediato(partes[1], 'Rj') : 0 });
    }
    if (mnem === 'JALR') {
      const partes = resto.split(',').map((p) => p.trim()).filter(Boolean);
      if (partes.length === 1) return lista({ mnem, tipo: 'JALR', formato: 'Rj', rd: 15, rs1: leerRegistro(partes[0], 'el destino del salto'), imm: 0 });
      if (partes.length === 2) return lista({ mnem, tipo: 'JALR', formato: 'Rj', rd: leerRegistro(partes[0], 'el enlace'), rs1: leerRegistro(partes[1], 'el destino del salto'), imm: 0 });
      if (partes.length === 3) return lista({ mnem, tipo: 'JALR', formato: 'Rj', rd: leerRegistro(partes[0], 'el enlace'), rs1: leerRegistro(partes[1], 'el destino del salto'), imm: inmediato(partes[2], 'Rj') });
      throw new ErrorDeSintaxis('Se esperaba: JALR Rd, Rs (o JALR Rs)');
    }
    if (mnem === 'RET') {
      if (resto) throw new ErrorDeSintaxis('RET no lleva operandos.');
      return lista({ mnem, tipo: 'JR', formato: 'Rj', rd: 0, rs1: 15, imm: 0 });
    }
    if (mnem === 'PUSH' || mnem === 'POP') {
      const [rg] = operandos(resto, 1, `${mnem} Rg`);
      return lista({ mnem, tipo: 'S', formato: 'S', rd: leerRegistro(rg, 'el registro') });
    }
    if (mnem === 'NOP' || mnem === 'HALT') {
      if (resto) throw new ErrorDeSintaxis(`${mnem} no lleva operandos.`);
      return lista({ mnem, tipo: 'SYS', formato: 'SYS', imm: mnem === 'NOP' ? 0 : 1 });
    }
  } catch (e) {
    if (e instanceof ErrorDeSintaxis) return fallo(e.message);
    throw e;
  }
  return fallo(`No conozco la instrucción ${mnem}. Probá con ADD, SUBI, LDW, STW, CMP o BEQ.`);
}

const sinSigno = (valor, ancho) => ((valor % 2 ** ancho) + 2 ** ancho) % 2 ** ancho;

// Arma la palabra de 32 bits con los campos de cada formato (tabla resumen del TP 5).
export function codificar(i) {
  const campos = [];
  const poner = (nombre, desde, hasta, valor, rol) => {
    const ancho = desde - hasta + 1;
    const v = sinSigno(valor, ancho);
    campos.push({ nombre, desde, hasta, ancho, valor: v, bits: v.toString(2).padStart(ancho, '0'), rol });
  };
  poner('opcode', 31, 26, i.opcode, 'opcode');
  if (i.formato === 'R') {
    poner('Rd', 25, 22, i.rd, 'rd');
    poner('Rs1', 21, 18, i.rs1, 'rs1');
    poner('Rs2', 17, 14, i.rs2, 'rs2');
    poner('funct5', 13, 9, i.funct5, 'funct5');
    poner('reservado', 8, 0, 0, 'reservado');
  } else if (i.formato === 'I') {
    poner('Rd', 25, 22, i.rd, 'rd');
    poner('Rs1', 21, 18, i.rs1, 'rs1');
    poner('funct5', 17, 13, i.funct5, 'funct5');
    poner('imm13', 12, 0, i.imm, 'imm');
  } else if (i.formato === 'M') {
    poner(i.mnem === 'STW' ? 'Rx (dato)' : 'Rx (destino)', 25, 22, i.rd, 'rd');
    poner('Rb (base)', 21, 18, i.rs1, 'rs1');
    poner('off18', 17, 0, i.imm, 'imm');
  } else if (i.formato === 'B') {
    poner('cond', 25, 22, i.cond, 'cond');
    poner('off22', 21, 0, i.imm, 'imm');
  } else if (i.formato === 'J') {
    poner('Rd', 25, 22, i.rd, 'rd');
    poner('off22', 21, 0, i.imm, 'imm');
  } else if (i.formato === 'U') {
    poner('Rd', 25, 22, i.rd, 'rd');
    poner('imm22', 21, 0, i.imm, 'imm');
  } else if (i.formato === 'Rj') {
    poner('Rd', 25, 22, i.rd, 'rd');
    poner('Rs', 21, 18, i.rs1, 'rs1');
    poner('off18', 17, 0, i.imm, 'imm');
  } else if (i.formato === 'S') {
    poner('Rg', 25, 22, i.rd, 'rd');
    poner('reservado', 21, 0, 0, 'reservado');
  } else if (i.formato === 'SYS') {
    poner('subcode', 25, 0, i.imm, 'subcode');
  }
  const palabra = campos.reduce((w, c) => w + c.valor * 2 ** c.hasta, 0);
  return {
    palabra,
    campos,
    hex: `0x${palabra.toString(16).toUpperCase().padStart(8, '0')}`,
    binario: campos.map((c) => c.bits).join(' '),
  };
}

export const FORMATOS = [
  { nombre: 'R', estructura: 'opcode[6] | Rd[4] | Rs1[4] | Rs2[4] | funct5[5] | reservado[9]', uso: 'ADD, SUB, AND, OR, XOR, NOT, SHL, SHR, SAR, CMP, MOV' },
  { nombre: 'I', estructura: 'opcode[6] | Rd[4] | Rs1[4] | funct5[5] | imm13[13]', uso: 'ADDI, SUBI, ANDI, ORI, XORI, SHLI, SHRI, SARI, CMPI' },
  { nombre: 'M', estructura: 'opcode[6] | Rx[4] | Rb[4] | offset18[18]', uso: 'LDW, STW' },
  { nombre: 'B', estructura: 'opcode[6] | cond[4] | offset22[22]', uso: 'Bcc (todos los saltos condicionales)' },
  { nombre: 'J', estructura: 'opcode[6] | Rd[4] | offset22[22]', uso: 'J, JAL' },
  { nombre: 'U', estructura: 'opcode[6] | Rd[4] | imm22[22]', uso: 'LUI' },
  { nombre: 'Rj', estructura: 'opcode[6] | Rd[4] | Rs[4] | offset18[18]', uso: 'JALR, JR, RET' },
  { nombre: 'S', estructura: 'opcode[6] | Rg[4] | reservado[22]', uso: 'PUSH, POP' },
  { nombre: 'SYS', estructura: 'opcode[6] | subcode[26]', uso: 'NOP, HALT' },
];
