// Pruebas del modelo ARCH-32 contra los ejemplos del material 2026.
import assert from 'node:assert/strict';
import { ensamblar, codificar, tieneRecorrido } from '../src/arch32/isa.js';
import { operar } from '../src/arch32/alu.js';
import { senalesDe, controlAlu } from '../src/arch32/control.js';
import { crearEstado, ejecutar } from '../src/arch32/ciclo.js';

let fallas = 0;
const prueba = (nombre, fn) => {
  try { fn(); console.log(`  ok  ${nombre}`); } catch (e) { fallas += 1; console.error(`  MAL ${nombre}\n      ${e.message}`); }
};
const instr = (t) => { const r = ensamblar(t); assert.ok(r.ok, r.error); return r.instr; };

prueba('LDW del ejercicio resuelto (Hasbani): codificación campo por campo', () => {
  const c = codificar(instr('LDW R9, [R0, #24000]'));
  assert.deepEqual(c.campos.map((x) => x.bits), ['000010', '1001', '0000', '000101110111000000']);
});

prueba('LDW se acepta en las tres sintaxis del material', () => {
  const a = codificar(instr('LDW R9, [R0+#24000]')).palabra;
  assert.equal(codificar(instr('LDW R9, R0, #24000')).palabra, a);
  assert.equal(codificar(instr('ldw r9, [r0 + #24000] ; comentario')).palabra, a);
});

prueba('LDW R9, [R0, #24000] en #8000 con M[24000] = #20: R9 = #20, PC = #8004', () => {
  const t = ejecutar(instr('LDW R9, [R0, #24000]'), crearEstado({ pc: 8000, mem: { 24000: 20 } }));
  assert.equal(t.dir, 24000);
  assert.equal(t.datoLeido, 20);
  assert.equal(t.despues.regs[9], 20);
  assert.equal(t.despues.pc, 8004);
  assert.equal(t.senales.MemRead, '1');
  assert.equal(t.senales.MemToReg, '1');
  assert.equal(t.senales.RegWrite, '1');
  assert.equal(t.senales.ALUSrc, '1');
  assert.equal(t.aluSel, 0b0000);
});

prueba('ADD R4, R12, R5: formato R y escritura de la suma', () => {
  const i = instr('ADD R4, R12, R5');
  assert.deepEqual(codificar(i).campos.map((x) => x.bits), ['000000', '0100', '1100', '0101', '00000', '000000000']);
  const t = ejecutar(i, crearEstado({ pc: 8004, regs: { 12: 30, 5: 12 } }));
  assert.equal(t.despues.regs[4], 42);
  assert.equal(t.senales.ALUSrc, '0');
  assert.equal(t.senales.MemToReg, '0');
  assert.equal(t.dir, null);
});

prueba('STW R10, [R1+#32000]: escribe memoria y no el banco', () => {
  const t = ejecutar(instr('STW R10, R1, #32000'), crearEstado({ pc: 8008, regs: { 1: 100, 10: 77 } }));
  assert.equal(t.dir, 32100);
  assert.equal(t.despues.mem.get(32100), 77);
  assert.equal(t.senales.RegWrite, '0');
  assert.equal(t.senales.MemWrite, '1');
  assert.deepEqual(t.despues.regs, t.antes.regs);
});

prueba('TP 8 ej. 12: SUBI R5, R9, #16000 no entra en imm13', () => {
  const r = ensamblar('SUBI R5, R9, #16000');
  assert.equal(r.ok, false);
  assert.match(r.error, /imm13/);
  assert.ok(ensamblar('SUBI R5, R9, #4095').ok);
  assert.equal(ensamblar('SUBI R5, R9, #4096').ok, false);
});

prueba('TP 5 ej. 11 H: BEQ 12 en la dirección 4000 salta a 4052 si Z = 1', () => {
  const i = instr('BEQ 12');
  assert.equal(ejecutar(i, crearEstado({ pc: 4000, flags: { z: 1 } })).despues.pc, 4052);
  assert.equal(ejecutar(i, crearEstado({ pc: 4000, flags: { z: 0 } })).despues.pc, 4004);
});

prueba('Shift Left 2 (Hasbani): saltar #3 palabras son 12 bytes desde PC + 4', () => {
  const t = ejecutar(instr('BEQ #3'), crearEstado({ pc: 8012, flags: { z: 1 } }));
  assert.equal(t.destino - t.pc4, 12);
  assert.equal(t.senales.PCSrc, '01');
});

prueba('CMP actualiza NZCV y no escribe registros', () => {
  const t = ejecutar(instr('CMP R1, R2'), crearEstado({ regs: { 1: 7, 2: 7 } }));
  assert.deepEqual(t.despues.flags, { n: 0, z: 1, c: 1, v: 0 });
  assert.equal(t.senales.FlagWr, '1');
  assert.deepEqual(t.despues.regs, t.antes.regs);
  assert.equal(senalesDe(instr('CMPI R1, #3')).ALUSrc, '1');
});

prueba('R0 queda en 0 aunque sea destino', () => {
  const t = ejecutar(instr('ADDI R0, R0, #5'), crearEstado());
  assert.equal(t.despues.regs[0], 0);
  assert.ok(t.avisos.length > 0);
});

prueba('ALU: banderas de la resta y desplazamientos', () => {
  assert.deepEqual(operar(0b0001, 5, 3), { f: 2, n: 0, z: 0, c: 1, v: 0 });
  const r = operar(0b0001, 3, 5);
  assert.equal(r.n, 1);
  assert.equal(r.c, 0);
  assert.equal(operar(0b0111, 3, 2).f, 12);
  assert.equal(operar(0b1001, 0x80000000, 4).f, 0xf8000000);
  assert.equal(operar(0b1000, 0x80000000, 4).f, 0x08000000);
  assert.equal(operar(0b0000, 0x7fffffff, 1).v, 1);
});

prueba('Control de ALU: 00 suma, 01 resta, 10 según funct5', () => {
  assert.equal(controlAlu('00', 4), 0b0000);
  assert.equal(controlAlu('01', 0), 0b0001);
  assert.equal(controlAlu('10', 2), 0b0010);
  assert.equal(controlAlu('10', 9), 0b1001);
});

prueba('Inmediatos negativos se extienden con signo', () => {
  const t = ejecutar(instr('ADDI R2, R1, #-1'), crearEstado({ regs: { 1: 10 } }));
  assert.equal(t.imm32, 0xffffffff);
  assert.equal(t.despues.regs[2], 9);
  assert.equal(codificar(instr('ADDI R2, R1, #-1')).campos.at(-1).bits, '1111111111111');
});

prueba('Formatos J, U, Rj, S y SYS se ensamblan y codifican en 32 bits', () => {
  const j = codificar(instr('J #-2'));
  assert.deepEqual(j.campos.map((x) => x.bits), ['000101', '0000', '1111111111111111111110']);
  const jal = codificar(instr('JAL #4'));
  assert.deepEqual(jal.campos.map((x) => x.bits), ['000101', '1111', '0000000000000000000100']);
  const lui = codificar(instr('LUI R3, #0x1234'));
  assert.deepEqual(lui.campos.map((x) => x.bits), ['000110', '0011', '0000000001001000110100']);
  const jr = codificar(instr('JR R5'));
  assert.deepEqual(jr.campos.map((x) => x.bits), ['000111', '0000', '0101', '000000000000000000']);
  const ret = codificar(instr('RET'));
  assert.deepEqual(ret.campos.map((x) => x.bits), ['000111', '0000', '1111', '000000000000000000']);
  const jalr = codificar(instr('JALR R15, R2, #8'));
  assert.deepEqual(jalr.campos.map((x) => x.bits), ['000111', '1111', '0010', '000000000000001000']);
  const push = codificar(instr('PUSH R4'));
  assert.deepEqual(push.campos.map((x) => x.bits), ['001000', '0100', '0000000000000000000000']);
  const pop = codificar(instr('POP SP'));
  assert.deepEqual(pop.campos.map((x) => x.bits), ['001001', '1110', '0000000000000000000000']);
  const nop = codificar(instr('NOP'));
  assert.deepEqual(nop.campos.map((x) => x.bits), ['111111', '00000000000000000000000000']);
  const halt = codificar(instr('HALT'));
  assert.deepEqual(halt.campos.map((x) => x.bits), ['111111', '00000000000000000000000001']);
});

prueba('tieneRecorrido separa las instrucciones con plano de las que solo se codifican', () => {
  for (const m of ['LDW', 'ADD', 'BEQ', 'J', 'JAL', 'JR', 'JALR', 'RET']) assert.ok(tieneRecorrido(m), m);
  for (const m of ['LUI', 'PUSH', 'POP', 'NOP', 'HALT']) assert.equal(tieneRecorrido(m), false, m);
});

prueba('Mensajes claros para lo que está mal escrito', () => {
  assert.match(ensamblar('RET R1').error, /no lleva operandos/);
  assert.match(ensamblar('ADD R3, R1').error, /ADD Rd, Ra, Rb/);
  assert.match(ensamblar('ADD R3, R1, R16').error, /R0 a R15/);
  assert.match(ensamblar('MUL R1, R2, R3').error, /No conozco/);
});

if (fallas) { console.error(`\n${fallas} prueba(s) fallaron`); process.exit(1); }
console.log('\nModelo ARCH-32: todo en orden');
