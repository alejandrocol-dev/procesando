// Unidad de Control de ARCH-32: tabla "Señales de control por tipo de instrucción"
// del TP 8, con ALUOp de 2 bits como en el nivel 3 de Hasbani (00 suma, 01 resta,
// 10 según funct5) y RegDst como en el ejercicio resuelto (1 = Rd).

import { FUNCT5 } from './isa.js';

export const SENALES = ['RegWrite', 'RegDst', 'ALUSrc', 'ALUOp', 'MemRead', 'MemWrite', 'MemToReg', 'PCSrc', 'FlagWr'];

export const DESCRIPCION_SENAL = {
  RegWrite: { bits: 1, va: 'bank', texto: 'Habilita la escritura en el banco de registros.' },
  RegDst: { bits: 1, va: 'muxwa', texto: 'Elige en el MUX WA qué campo indica el registro destino: 1 = Rd, 0 = Rs2.' },
  ALUSrc: { bits: 1, va: 'muxb', texto: 'Elige en el MUX B la entrada B de la ALU: 0 = registro, 1 = inmediato extendido.' },
  ALUOp: { bits: 2, va: 'aluctl', texto: 'Le dice al Control de ALU qué hace falta: 00 suma, 01 resta, 10 según funct5.' },
  MemRead: { bits: 1, va: 'dmem', texto: 'Habilita la lectura de la memoria de datos. Solo vale 1 en LDW.' },
  MemWrite: { bits: 1, va: 'dmem', texto: 'Habilita la escritura en la memoria de datos. Solo vale 1 en STW.' },
  MemToReg: { bits: 1, va: 'muxwd', texto: 'Elige en el MUX WD qué vuelve al banco: 0 = resultado de la ALU, 1 = dato de memoria.' },
  PCSrc: { bits: 2, va: 'pcnext', texto: 'Elige el próximo PC: 00 = PC + 4, 01 = salto condicional, 10 = J/JAL, 11 = JR/JALR/RET.' },
  FlagWr: { bits: 1, va: 'alu', texto: 'Habilita la actualización de las banderas. Solo vale 1 en CMP y CMPI; el PSR separado aparece recién en el nivel 4.' },
};

export const ALUOP = { '00': 'suma', '01': 'resta', '10': 'según funct5' };

const TABLA = {
  R: { RegWrite: '1', RegDst: '1', ALUSrc: '0', ALUOp: '10', MemRead: '0', MemWrite: '0', MemToReg: '0', PCSrc: '00', FlagWr: '0' },
  I: { RegWrite: '1', RegDst: '1', ALUSrc: '1', ALUOp: '10', MemRead: '0', MemWrite: '0', MemToReg: '0', PCSrc: '00', FlagWr: '0' },
  LDW: { RegWrite: '1', RegDst: '1', ALUSrc: '1', ALUOp: '00', MemRead: '1', MemWrite: '0', MemToReg: '1', PCSrc: '00', FlagWr: '0' },
  STW: { RegWrite: '0', RegDst: 'X', ALUSrc: '1', ALUOp: '00', MemRead: '0', MemWrite: '1', MemToReg: 'X', PCSrc: '00', FlagWr: '0' },
  B: { RegWrite: '0', RegDst: 'X', ALUSrc: '0', ALUOp: '01', MemRead: '0', MemWrite: '0', MemToReg: 'X', PCSrc: '01', FlagWr: '0' },
  J: { RegWrite: '0', RegDst: 'X', ALUSrc: '0', ALUOp: '00', MemRead: '0', MemWrite: '0', MemToReg: 'X', PCSrc: '10', FlagWr: '0' },
  JAL: { RegWrite: '1', RegDst: '1', ALUSrc: '0', ALUOp: '00', MemRead: '0', MemWrite: '0', MemToReg: '0', PCSrc: '10', FlagWr: '0' },
  JR: { RegWrite: '0', RegDst: 'X', ALUSrc: '0', ALUOp: '00', MemRead: '0', MemWrite: '0', MemToReg: 'X', PCSrc: '11', FlagWr: '0' },
  JALR: { RegWrite: '1', RegDst: '1', ALUSrc: '0', ALUOp: '00', MemRead: '0', MemWrite: '0', MemToReg: '0', PCSrc: '11', FlagWr: '0' },
  CMP: { RegWrite: '0', RegDst: 'X', ALUSrc: '0', ALUOp: '01', MemRead: '0', MemWrite: '0', MemToReg: 'X', PCSrc: '00', FlagWr: '1' },
};

export const TIPOS = {
  R: 'Tipo R (ADD, SUB…)', I: 'Tipo I aritmético (ADDI…)', LDW: 'LOAD (LDW)', STW: 'STORE (STW)',
  B: 'Salto condicional (Bcc)', J: 'Salto incondicional (J)', JAL: 'Llamada a subrutina (JAL)',
  JR: 'Salto por registro (JR / RET)', JALR: 'Llamada por registro (JALR)', CMP: 'CMP / CMPI',
};

export function senalesDe(instr) {
  const fila = { ...TABLA[instr.tipo] };
  if (instr.tipo === 'CMP' && instr.formato === 'I') fila.ALUSrc = '1';
  return fila;
}

const SEL_DE_FUNCT5 = {
  [FUNCT5.ADD]: 0b0000, [FUNCT5.SUB]: 0b0001, [FUNCT5.AND]: 0b0010, [FUNCT5.OR]: 0b0011,
  [FUNCT5.XOR]: 0b0100, [FUNCT5.NOT]: 0b0101, [FUNCT5.MOV]: 0b0110, [FUNCT5.SHL]: 0b0111,
  [FUNCT5.SHR]: 0b1000, [FUNCT5.SAR]: 0b1001, [FUNCT5.CMP]: 0b0001,
};

// Decodificador de segundo nivel: ALUOp (2 bits de la UC) + funct5 → ALU Sel (4 bits).
export function controlAlu(aluOp, funct5) {
  if (aluOp === '00') return 0b0000;
  if (aluOp === '01') return 0b0001;
  return SEL_DE_FUNCT5[funct5];
}
