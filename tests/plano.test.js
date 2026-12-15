// Integridad del plano y de los recorridos: que cada cable conecte bloques que
// existen, que los extremos toquen sus bloques y que cada paso nombre piezas reales.
import assert from 'node:assert/strict';
import { BLOQUES, CABLES, bloque, cable, cruces } from '../src/plano/modelo.js';
import { recorrido, PRESETS } from '../src/plano/recorridos.js';
import { ensamblar } from '../src/arch32/isa.js';
import { crearEstado, ejecutar } from '../src/arch32/ciclo.js';
import { SENALES } from '../src/arch32/control.js';

let fallas = 0;
const prueba = (nombre, fn) => {
  try { fn(); console.log(`  ok  ${nombre}`); } catch (e) { fallas += 1; console.error(`  MAL ${nombre}\n      ${e.message}`); }
};
const dentro = (b, [x, y], tol = 2) => x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol;
const sobre = (pts, [x, y]) => pts.some((a, i) => i > 0 && x >= Math.min(a[0], pts[i - 1][0]) && x <= Math.max(a[0], pts[i - 1][0]) && y >= Math.min(a[1], pts[i - 1][1]) && y <= Math.max(a[1], pts[i - 1][1]));
const traza = (texto, estado) => { const r = ensamblar(texto); assert.ok(r.ok, r.error); return ejecutar(r.instr, crearEstado(estado)); };

prueba('ids únicos y referencias a bloques existentes', () => {
  const ids = [...BLOQUES.map((b) => b.id), ...CABLES.map((c) => c.id)];
  assert.equal(new Set(ids).size, ids.length);
  for (const c of CABLES) {
    assert.ok(bloque(c.de[0]), `${c.id}: no existe ${c.de[0]}`);
    assert.ok(bloque(c.a[0]), `${c.id}: no existe ${c.a[0]}`);
    assert.ok(c.pts.length >= 2, `${c.id}: necesita dos puntos`);
    assert.ok(c.nombre && c.lleva, `${c.id}: falta la ficha`);
  }
});

prueba('cada cable sale de su bloque (o de una rama) y llega al bloque destino', () => {
  for (const c of CABLES) {
    const fin = c.pts.at(-1);
    const tronco = CABLES.some((o) => o !== c && o.de.join() === c.de.join() && sobre(o.pts, fin));
    assert.ok(dentro(bloque(c.a[0]), fin) || tronco, `${c.id} no llega a ${c.a[0]} (${fin})`);
    const ini = c.pts[0];
    const rama = CABLES.some((o) => o !== c && o.de.join() === c.de.join() && sobre(o.pts, ini));
    assert.ok(dentro(bloque(c.de[0]), ini) || rama, `${c.id} no sale de ${c.de[0]} (${ini})`);
  }
});

prueba('los trazos son ortogonales', () => {
  for (const c of CABLES) {
    for (let i = 1; i < c.pts.length; i += 1) {
      const [a, b] = [c.pts[i - 1], c.pts[i]];
      assert.ok(a[0] === b[0] || a[1] === b[1], `${c.id}: tramo diagonal ${a} → ${b}`);
    }
  }
});

prueba('cada señal de la UC del nivel 3 tiene su cable, salvo FlagWr (nivel 4)', () => {
  const dibujadas = CABLES.filter((c) => c.senal).map((c) => c.senal);
  assert.deepEqual(SENALES.filter((s) => !dibujadas.includes(s)), ['FlagWr']);
});

prueba('pocos cruces entre cables de datos', () => {
  const datos = cruces().filter((x) => !['ctrl', 'aluctl'].includes(cable(x.arriba).tipo) && !['ctrl', 'aluctl'].includes(cable(x.abajo).tipo));
  assert.ok(datos.length <= 5, `hay ${datos.length}: ${datos.map((x) => `${x.arriba}×${x.abajo}`).join(', ')}`);
});

const casos = [
  ...PRESETS.map((p) => [p.texto, p.estado]),
  ['ADDI R2, R1, #-1', { regs: { 1: 10 } }], ['NOT R3, R1', {}], ['CMPI R1, #3', {}], ['BNE #-2', { pc: 100 }], ['MOV R1, R2', {}],
  ['J #4', { pc: 4000 }], ['JR R2', { pc: 4000, regs: { 2: 8000 } }], ['JALR R15, R2', { pc: 4000, regs: { 2: 8000 } }],
];
for (const [texto, estado] of casos) {
  prueba(`recorrido de ${texto}: pasos consistentes`, () => {
    const t = traza(texto, estado);
    const { pasos, camino } = recorrido(t);
    assert.ok(pasos.length >= 8, 'muy pocos pasos');
    const fases = [...new Set(pasos.map((p) => p.fase))];
    assert.deepEqual(fases, ['IF', 'ID', 'EX', 'MEM', 'WB']);
    for (const p of pasos) {
      for (const id of [...p.cables, ...p.descartados, ...p.apagados]) assert.ok(cable(id), `paso "${p.titulo}": no existe el cable ${id}`);
      for (const id of p.bloques) assert.ok(bloque(id), `paso "${p.titulo}": no existe el bloque ${id}`);
      for (const id of Object.keys(p.valores)) assert.ok([...p.cables, ...p.descartados, ...p.apagados].includes(id), `paso "${p.titulo}": valor en ${id}, que no se muestra`);
      assert.ok(!/undefined|NaN|null/.test(p.texto), `paso "${p.titulo}": ${p.texto}`);
      if (p.pregunta) {
        assert.equal(p.pregunta.opciones.filter((o) => o.correcta).length, 1, `paso "${p.titulo}": una sola correcta`);
        for (const o of p.pregunta.opciones) {
          if (o.cable) assert.ok(cable(o.cable));
          assert.ok(!/undefined|NaN|null/.test(o.texto + o.por), `opción "${o.texto}"`);
        }
      }
    }
    assert.ok(camino.length >= 3);
    assert.ok(camino.every((id) => !['ctrl', 'aluctl'].includes(cable(id).tipo)));
  });
}

prueba('LDW: el dato que vuelve al banco viene de memoria y el bypass se descarta', () => {
  const { pasos, camino } = recorrido(traza('LDW R9, [R0+#24000]', { pc: 8000, mem: { 24000: 20 } }));
  const wb = pasos.find((p) => p.titulo.startsWith('El MUX WD'));
  assert.ok(wb.cables.includes('dmem-muxwd'));
  assert.ok(wb.descartados.includes('f-bypass'));
  assert.equal(wb.valores['muxwd-wd'], '#20');
  assert.ok(!camino.includes('f-bypass'));
  assert.ok(camino.includes('f-dir'));
});

prueba('ADD no pasa por la memoria de datos ni usa el inmediato', () => {
  const { camino } = recorrido(traza('ADD R4, R12, R5', { regs: { 12: 30, 5: 12 } }));
  for (const id of ['f-dir', 'dmem-muxwd', 'ext-muxb', 'dato-store']) assert.ok(!camino.includes(id), id);
  for (const id of ['bank-a', 'bank-b', 'muxb-alu', 'f-bypass', 'muxwd-wd']) assert.ok(camino.includes(id), id);
});

prueba('Saltos incondicionales: J/JAL usan PCSrc=10 y JR/JALR/RET usan PCSrc=11', () => {
  const tJal = traza('JAL #4', { pc: 8024 });
  assert.equal(tJal.senales.PCSrc, '10');
  assert.equal(tJal.senales.RegWrite, '1');
  assert.equal(tJal.despues.regs[15], 8028);
  assert.equal(tJal.despues.pc, 8044);

  const tRet = traza('RET', { pc: 8044, regs: { 15: 8028 } });
  assert.equal(tRet.senales.PCSrc, '11');
  assert.equal(tRet.senales.RegWrite, '0');
  assert.equal(tRet.despues.pc, 8028);

  const tJalr = traza('JALR R14, R2', { pc: 1000, regs: { 2: 2048 } });
  assert.equal(tJalr.senales.PCSrc, '11');
  assert.equal(tJalr.despues.regs[14], 1004);
  assert.equal(tJalr.despues.pc, 2048);
});

if (fallas) { console.error(`\n${fallas} prueba(s) fallaron`); process.exit(1); }
console.log('\nPlano y recorridos: todo en orden');
