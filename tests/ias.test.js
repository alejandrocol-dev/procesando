// Pruebas del ensamblador y el simulador de la IAS con los programas del TP 4.

import assert from 'node:assert/strict';
import { ensamblar, simular, palabraHex, INSTRUCCIONES } from '../src/ias/ias.js';

// 21 instrucciones con códigos distintos.
assert.equal(INSTRUCCIONES.length, 21);
assert.equal(new Set(INSTRUCCIONES.map((i) => i.codop)).size, 21);

// Ejercicio 19 B: sumar M(867) y M(562) y guardar en M(778).
const b = ensamblar('LOAD M(867)  % al AC\nADD M(562)\nSTOR M(778)\n867: 25\n562: 17');
assert.ok(b.ok, b.error);
assert.equal(b.instrucciones[0].bits, '00000001001101100011');
assert.equal(b.palabras.length, 2);
assert.equal(palabraHex(b.palabras[0]), '01363 05232');
const pasosB = simular(b);
const finB = pasosB.at(-1);
assert.equal(finB.fase, 'fin');
assert.equal(finB.mem.get(778).valor, 42);
assert.equal(finB.regs.PC, 2);
// La instrucción derecha se ejecuta desde el IBR, sin ir a memoria.
assert.ok(pasosB.some((p) => p.titulo.startsWith('La instrucción derecha ya está en el IBR')));

// Ejercicio 19 A y C.
const a = simular(ensamblar('LOAD M(600)\nSTOR M(601)\n600: 7'));
assert.equal(a.at(-1).mem.get(601).valor, 7);
const c = simular(ensamblar('LOAD M(867)\nRSH\nRSH\nRSH\nSTOR M(778)\n867: 96'));
assert.equal(c.at(-1).mem.get(778).valor, 12);
const div = simular(ensamblar('LOAD M(867)\nDIV M(500)\nLOAD MQ\nSTOR M(778)\n867: 100\n500: 8'));
assert.equal(div.at(-1).mem.get(778).valor, 12);

// Saltos: un condicional que no salta con AC negativo.
const salto = simular(ensamblar('LOAD -M(10)\nJUMP+M(0,0:19)\nSTOR M(11)\n10: 5'));
assert.equal(salto.at(-1).mem.get(11).valor, -5);

// Errores.
assert.equal(ensamblar('LOAD M(1200)').ok, false);
assert.equal(ensamblar('MOV R1, R2').ok, false);
assert.equal(ensamblar('LOAD M(5)\n0: 3').ok, false);

console.log('IAS: todo en orden');
