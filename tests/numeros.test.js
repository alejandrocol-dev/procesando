// Pruebas del TP 2 contra los ejemplos resueltos de la cátedra.

import assert from 'node:assert/strict';
import {
  valorDe, divisionesSucesivas, agrupar, sumaEnColumna, restaEnColumna,
  complemento1, complemento2, sumarComplementos, multiplicarBinario, bcd, desdeBcd, bitsParaSigno,
} from '../src/numeros/numeros.js';

// Problemas resueltos 1 a 3 del TP 2.
assert.equal(valorDe('010110101', 2).valor, 181);
assert.equal(valorDe('B5', 16).valor, 181);
assert.equal(divisionesSucesivas(1502, 2).resultado, '10111011110');
assert.equal(divisionesSucesivas(1502, 16).resultado, '5DE');
assert.deepEqual(agrupar('010110101', 4).map((g) => g.digito).join(''), '0B5');
assert.equal(valorDe('2D', 16).valor, 45);
assert.equal(valorDe('01001101', 2).valor, 77);
assert.equal(valorDe('0,101', 2).valor, 0.625);
// Ejercicio 1: base 3 con @ = 0, # = 1, * = 2.
assert.equal(valorDe('*@#@*', 3, '@#*').valor, 173);
assert.equal(valorDe('2', 2).ok, false);

// Sumas y restas en columna.
const s = sumaEnColumna('011011', '010101', 2);
assert.equal(s.resultado, '110000');
assert.equal(sumaEnColumna('FF0', '1457', 16).resultado, '2447');
assert.equal(sumaEnColumna('5C7', 'B2', 16).resultado, '679');
assert.equal(restaEnColumna('011011', '010101', 2).digitos, '000110');
assert.equal(restaEnColumna('81A', '10F', 16).digitos, '70B');

// Complementos, como en las diapositivas: +3 = 011, −3 = 100 (C1) y 101 (C2).
assert.equal(complemento1('011'), '100');
assert.equal(complemento2('011'), '101');
assert.equal(complemento2('0110'), '1010');
assert.equal(complemento2('0101101'), '1010011');

// El ejemplo A = 70, B = 80 de la cátedra.
assert.equal(bitsParaSigno(80), 8);
const desborde = sumarComplementos(70, 80, 8, 'c2');
assert.equal(desborde.overflow, true);
const corregido = sumarComplementos(70, 80, 9, 'c2');
assert.equal(corregido.overflow, false);
assert.equal(corregido.valor, 150);
for (const metodo of ['c1', 'c2']) {
  assert.equal(sumarComplementos(-70, -80, 9, metodo).valor, -150, metodo);
  assert.equal(sumarComplementos(70, -80, 9, metodo).valor, -10, metodo);
  assert.equal(sumarComplementos(-70, 80, 9, metodo).valor, 10, metodo);
  assert.equal(sumarComplementos(25, -12, 6, metodo).valor, 13, metodo);
  assert.equal(sumarComplementos(-25, -12, 7, metodo).valor, -37, metodo);
}
// C1 suma el acarreo final; C2 lo descarta.
assert.ok(sumarComplementos(-70, 80, 9, 'c1').vuelta);
assert.equal(sumarComplementos(-70, 80, 9, 'c2').vuelta, null);
// Problema complementario 5: 35 + 40 con 7 bits en C1 desborda.
assert.equal(sumarComplementos(35, 40, 7, 'c1').overflow, true);
assert.equal(sumarComplementos(-35, -40, 7, 'c1').overflow, true);

// Multiplicación y BCD.
assert.equal(multiplicarBinario('01000101', '01011').resultado, (69 * 11).toString(2));
assert.deepEqual(bcd(130), ['0001', '0011', '0000']);
assert.equal(desdeBcd('100101110010').valor, 972);
assert.equal(desdeBcd('1010').ok, false);

console.log('Numeración y complementos: todo en orden');
