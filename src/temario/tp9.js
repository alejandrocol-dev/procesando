// TP 9: características y jerarquía de las memorias, ROM y RAM, y memoria caché.

import { h, vaciar } from '../nucleo/dom.js';
import { seccion, r, lista, confusion, clave, tabla, nota, widget, ayuda, definiciones, formula } from './redaccion.js';
import { segmentado, campo, numero, pasos, fmt } from '../widgets/comunes.js';
import { campos, dividir, simular } from '../memoria/cache.js';

// ——— Lección 1: características y jerarquía ———

const NIVELES = [
  ['Registros', 'Adentro de la CPU', 'menos de 1 ns', 'unos pocos bytes por registro', 'el más caro por bit'],
  ['Caché', 'En el chip del procesador (L1, L2, L3)', 'unos pocos ns', 'de KB a decenas de MB', 'muy caro'],
  ['Memoria principal (RAM)', 'En la placa, cerca de la CPU', 'decenas de ns (unos 70 ns en DRAM)', 'GB', 'intermedio'],
  ['Memoria secundaria', 'Discos rígidos y SSD', 'de microsegundos (SSD) a milisegundos (disco)', 'cientos de GB a TB', 'barato'],
  ['Almacenamiento fuera de línea', 'Cintas, discos externos, la nube', 'segundos o más', 'sin límite práctico', 'el más barato por bit'],
];

function piramide() {
  let elegido = 0;
  const detalle = h('div', { class: 'escalera-detalle', 'aria-live': 'polite' });
  const botones = NIVELES.map(([nombre], i) => h('button', { type: 'button', class: 'piramide-nivel', style: `--i:${i}`, onclick: () => { elegido = i; pintar(); } }, nombre));
  function pintar() {
    botones.forEach((b, i) => b.setAttribute('aria-pressed', String(i === elegido)));
    const [nombre, donde, tiempo, capacidad, costo] = NIVELES[elegido];
    vaciar(detalle, h('h3', {}, nombre), definiciones([['Dónde', donde], ['Tiempo de acceso', tiempo], ['Capacidad', capacidad], ['Costo por bit', costo]]));
  }
  pintar();
  return widget('La jerarquía de memorias',
    ayuda('Hacia arriba: más rápida, más cara por bit y más chica. Hacia abajo: más lenta, más barata y más grande. Los tiempos son órdenes de magnitud, no valores exactos.'),
    h('div', { class: 'escalera' }, h('div', { class: 'piramide' }, h('span', { class: 'escalera-eje' }, '↑ más rápida y cara'), botones, h('span', { class: 'escalera-eje' }, '↓ más grande y barata')), detalle));
}

const ORDEN_CORRECTO = ['Registro del CPU', 'Caché L1', 'RAM', 'SSD', 'Disco duro'];

function ordenar() {
  let orden = ['Disco duro', 'Caché L1', 'RAM', 'Registro del CPU', 'SSD'];
  const lista = h('ol', { class: 'ordenar' });
  const devolucion = h('div', { 'aria-live': 'polite' });
  const mover = (i, d) => { const j = i + d; if (j < 0 || j >= orden.length) return; [orden[i], orden[j]] = [orden[j], orden[i]]; devolucion.replaceChildren(); pintar(); };
  function pintar() {
    lista.replaceChildren(...orden.map((x, i) => h('li', {}, h('span', {}, x),
      h('button', { type: 'button', class: 'boton-icono', 'aria-label': `Subir ${x}`, disabled: i === 0, onclick: () => mover(i, -1) }, '↑'),
      h('button', { type: 'button', class: 'boton-icono', 'aria-label': `Bajar ${x}`, disabled: i === orden.length - 1, onclick: () => mover(i, 1) }, '↓'))));
  }
  pintar();
  return widget('De la más rápida a la más lenta (ejercicio 3)', lista,
    h('button', { type: 'button', class: 'boton chico', onclick: () => {
      const bien = orden.every((x, i) => x === ORDEN_CORRECTO[i]);
      vaciar(devolucion, h('p', { class: `devolucion ${bien ? 'ok' : 'mal'}` }, bien
        ? [h('strong', {}, 'Bien. '), 'Los registros están adentro de la CPU; la caché L1, en su núcleo; la RAM, afuera pero cerca; el SSD no tiene partes móviles y el disco tiene que mover el cabezal y esperar que gire el plato.']
        : [h('strong', {}, 'Todavía no. '), 'Pensá dónde está cada una: cuanto más cerca de la CPU, más rápida.']));
    } }, 'Comprobar'), devolucion);
}

function anchoDeBanda() {
  const ancho = numero('64', { 'aria-label': 'Ancho del bus en bits', inputmode: 'numeric' });
  const frecuencia = numero('1600', { 'aria-label': 'Frecuencia en MHz', inputmode: 'numeric' });
  let porCiclo = 2;
  const salida = h('p', { class: 'cod-resumen', 'aria-live': 'polite' });
  const pintar = () => {
    const a = Number(ancho.value);
    const f = Number(frecuencia.value);
    if (!(a > 0 && f > 0)) { salida.textContent = 'Revisá los valores.'; return; }
    const bytes = (a / 8) * f * 1e6 * porCiclo;
    salida.textContent = `${a} bits ÷ 8 = ${a / 8} bytes × ${fmt(f)} MHz × ${porCiclo} transferencias por ciclo = ${fmt(bytes / 1e9, 2)} GB/s`;
  };
  [ancho, frecuencia].forEach((x) => x.addEventListener('input', pintar));
  pintar();
  return widget('Velocidad de transferencia de un bus',
    ayuda('Con 64 bits a 1600 MHz y dos transferencias por ciclo es una DDR4-3200: 25,6 GB/s, como en la tabla de las diapositivas. Acá GB son 10⁹ bytes, como los dan los fabricantes.'),
    h('div', { class: 'fila-campos' }, campo('Ancho del bus (bits)', ancho), campo('Frecuencia (MHz)', frecuencia)),
    segmentado([[1, 'Una por ciclo (SDRAM)'], [2, 'Dos por ciclo (DDR)']], porCiclo, (v) => { porCiclo = v; pintar(); }, 'Transferencias por ciclo'),
    salida);
}

// ——— Lección 2: ROM y RAM ———

const ROMS = [
  ['ROM', 'Se graba en la fábrica y no se puede cambiar.'],
  ['PROM', 'Programable una sola vez, eléctricamente y con un equipo especial, después de fabricada.'],
  ['EPROM', 'Se borra con luz ultravioleta a través de una ventanita de cristal y se vuelve a programar. Más cara que la PROM.'],
  ['EEPROM', 'Se borra y se escribe con señales eléctricas, sin sacarla de la placa: así se actualiza el BIOS (“flash BIOS”).'],
  ['Flash', 'Evolución de la EEPROM: se borra toda o por sectores a la vez. Tiene un máximo de escrituras. Está en los SSD, las tarjetas y los pendrives.'],
];

function lineaRom() {
  let elegida = 0;
  const detalle = h('p', { class: 'linea-texto', 'aria-live': 'polite' });
  const botones = ROMS.map(([n], i) => h('button', { type: 'button', class: 'linea-hito', onclick: () => { elegida = i; pintar(); } }, h('span', { class: 'linea-num' }, String(i + 1)), h('span', { class: 'linea-nombre' }, n)));
  function pintar() {
    botones.forEach((b, i) => b.setAttribute('aria-pressed', String(i === elegida)));
    vaciar(detalle, h('strong', {}, `${ROMS[elegida][0]}: `), ROMS[elegida][1]);
  }
  pintar();
  return widget('La evolución de la ROM', h('div', { class: 'linea' }, botones), detalle);
}

function dramRefresco() {
  const celdas = [1, 0, 1, 1, 0, 1, 0, 1].map((b) => ({ escrito: b, carga: b ? 1 : 0 }));
  let automatico = false;
  const fila = h('div', { class: 'dram' });
  const estado = h('p', { class: 'nota-caja', 'aria-live': 'polite' });
  const pintar = () => {
    fila.replaceChildren(...celdas.map((c, i) => {
      const leido = c.carga > 0.5 ? 1 : 0;
      return h('div', { class: `dram-celda${leido !== c.escrito ? ' perdida' : ''}` },
        h('span', { class: 'dram-cap', 'aria-hidden': 'true' }, h('span', { style: `height:${Math.round(c.carga * 100)}%` })),
        h('span', { class: 'dram-bit' }, String(leido)), h('small', {}, `celda ${i}`));
    }));
    const perdidas = celdas.filter((c) => (c.carga > 0.5 ? 1 : 0) !== c.escrito).length;
    estado.textContent = perdidas ? `Se perdieron ${perdidas} bits: el capacitor se descargó por debajo del umbral antes del refresco.` : automatico ? 'Con refresco automático, las cargas se reponen antes de cruzar el umbral.' : 'Los capacitores se van descargando. Refrescá antes de que crucen la mitad.';
  };
  const refrescar = () => { celdas.forEach((c) => { const b = c.carga > 0.5 ? 1 : 0; c.carga = b; }); pintar(); };
  const reiniciar = () => { celdas.forEach((c) => { c.carga = c.escrito; }); pintar(); };
  let tic = 0;
  const reloj = setInterval(() => {
    if (!fila.isConnected) { if (tic > 0) clearInterval(reloj); return; }
    tic++;
    celdas.forEach((c) => { c.carga = Math.max(0, c.carga - 0.035); });
    if (automatico && tic % 8 === 0) refrescar(); else pintar();
  }, 400);
  pintar();
  return widget('Por qué la DRAM se refresca',
    ayuda('Cada bit es la carga de un capacitor, que se pierde con el tiempo. El refresco lee cada celda y la vuelve a cargar con lo que leyó. Una SRAM, con flip-flops, no necesita esto.'),
    fila, estado,
    h('div', { class: 'chips' },
      h('button', { type: 'button', class: 'boton chico', onclick: refrescar }, 'Refrescar ahora'),
      h('button', { type: 'button', class: 'chip-boton', 'aria-pressed': 'false', onclick: (e) => { automatico = !automatico; e.currentTarget.setAttribute('aria-pressed', String(automatico)); pintar(); } }, 'Refresco automático'),
      h('button', { type: 'button', class: 'chip-boton', onclick: reiniciar }, 'Volver a escribir los datos')));
}

// ——— Lección 3: caché ———

const PRESETS_CACHE = [
  ['Diapositivas', { ram: 4 * 2 ** 30, palabra: 1, porBloque: 32, cache: 512 * 2 ** 10, dir: 'A035F014' }],
  ['Ejercicio 19', { ram: 16 * 2 ** 30, palabra: 4, porBloque: 8, cache: 512 * 2 ** 10, dir: '12345678' }],
];
const UNIDADES_MEM = [['B', 1], ['KB', 2 ** 10], ['MB', 2 ** 20], ['GB', 2 ** 30]];

function tamano(etiqueta, valor, unidad) {
  const n = numero(String(valor), { 'aria-label': `${etiqueta}: cantidad`, inputmode: 'numeric' });
  const u = h('select', { 'aria-label': `${etiqueta}: unidad` }, UNIDADES_MEM.map(([t]) => h('option', { value: t, selected: t === unidad }, t)));
  return { n, u, el: h('label', { class: 'widget-campo' }, h('span', {}, etiqueta), h('span', { class: 'tamano' }, n, u)), bytes: () => Number(n.value) * UNIDADES_MEM.find(([t]) => t === u.value)[1], poner: (bytes) => { const [t, f] = [...UNIDADES_MEM].reverse().find(([, f2]) => bytes % f2 === 0 && bytes / f2 >= 1); n.value = String(bytes / f); u.value = t; } };
}

function desarmadorDirecciones() {
  let tipo = 'directa';
  let vias = 2;
  const ram = tamano('RAM', 4, 'GB');
  const cache = tamano('Caché', 512, 'KB');
  const palabra = numero('1', { 'aria-label': 'Bytes por palabra', inputmode: 'numeric' });
  const porBloque = numero('32', { 'aria-label': 'Palabras por bloque', inputmode: 'numeric' });
  const dir = numero('A035F014', { 'aria-label': 'Dirección en hexadecimal' });
  const salida = h('div', { 'aria-live': 'polite' });
  const selTipo = segmentado([['directa', 'Directa'], ['asociativa', 'Asociativa'], ['conjuntos', 'Por conjuntos']], tipo, (v) => { tipo = v; pintar(); }, 'Correspondencia');
  const selVias = segmentado([[2, '2 vías'], [4, '4 vías'], [8, '8 vías']], vias, (v) => { vias = v; pintar(); }, 'Vías');
  function pintar() {
    selVias.hidden = tipo !== 'conjuntos';
    const info = campos({ ram: ram.bytes(), palabra: Number(palabra.value), porBloque: Number(porBloque.value), cache: cache.bytes(), tipo, vias });
    if (!info.ok) { vaciar(salida, h('p', { class: 'instr-error' }, info.error)); return; }
    const d = dividir(dir.value, info);
    const p2 = (x) => `2${String(Math.log2(x)).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])}`;
    vaciar(salida,
      definiciones([
        ['Palabras en la RAM', `${p2(info.palabras)}: la dirección tiene ${info.n} bits`],
        ['Bloques', `M = 2ⁿ ÷ K = ${p2(info.palabras)} ÷ ${porBloque.value} = ${p2(info.bloques)}`],
        ['Líneas de caché', `${p2(info.lineas)}${tipo === 'conjuntos' ? `, en ${p2(info.conjuntos)} conjuntos de ${vias}` : ''}${tipo === 'directa' ? `; a cada línea le tocan ${p2(info.bloquesPorLinea)} bloques` : ''}`],
      ]),
      h('div', { class: 'direccion-campos' }, info.partes.map(([nombre, ancho], i) => h('div', { class: `dir-campo c${i}`, style: `flex-grow:${Math.max(ancho, 3)}` },
        h('span', { class: 'dir-nombre' }, nombre), h('span', { class: 'dir-ancho' }, `${ancho} bits`),
        d.ok ? h('code', {}, d.partes[i].bits) : null, d.ok ? h('strong', {}, `${d.partes[i].hex}₁₆`) : null))),
      d.ok ? h('p', { class: 'cod-resumen' }, tipo === 'directa'
        ? `Si está en caché, la palabra está en la posición ${d.partes[2].hex}₁₆ de la línea ${d.partes[1].hex}₁₆, con etiqueta ${d.partes[0].hex}₁₆.`
        : tipo === 'asociativa'
          ? `Si está en caché, la palabra está en la posición ${d.partes[1].hex}₁₆ del bloque con etiqueta ${d.partes[0].hex}₁₆, en cualquier línea.`
          : `Si está en caché, la palabra está en la posición ${d.partes[2].hex}₁₆, en el conjunto ${d.partes[1].hex}₁₆, con etiqueta ${d.partes[0].hex}₁₆.`)
        : h('p', { class: 'instr-error' }, d.error));
  }
  [ram.n, ram.u, cache.n, cache.u, palabra, porBloque, dir].forEach((x) => x.addEventListener('input', pintar));
  pintar();
  return widget('Desarmar una dirección de memoria',
    ayuda('Con los datos de las diapositivas, la dirección A035F014 queda igual que en la teoría para las tres correspondencias. El ejercicio 19 usa palabras de 4 bytes.'),
    h('div', { class: 'chips' }, PRESETS_CACHE.map(([nombre, p]) => h('button', {
      type: 'button', class: 'chip-boton',
      onclick: () => { ram.poner(p.ram); cache.poner(p.cache); palabra.value = String(p.palabra); porBloque.value = String(p.porBloque); dir.value = p.dir; pintar(); },
    }, nombre))),
    h('div', { class: 'fila-campos' }, ram.el, cache.el, campo('Bytes por palabra', palabra), campo('Palabras por bloque (K)', porBloque)),
    selTipo, selVias, campo('Dirección (hexadecimal)', dir), salida);
}

function simuladorCache() {
  let tipo = 'directa';
  let reemplazo = 'lru';
  const secuencia = h('input', { type: 'text', value: '0 1 2 4 0 1 2 4 8 0', spellcheck: 'false', 'aria-label': 'Bloques a leer, separados por espacios' });
  const error = h('p', { class: 'instr-error', 'aria-live': 'polite' });
  const contenedor = h('div');
  const armar = () => {
    const accesos = secuencia.value.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (!accesos.length || accesos.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) { error.textContent = 'Escribí números de bloque de 0 a 99, separados por espacios.'; return; }
    error.textContent = '';
    const lista = simular(accesos, { lineas: 4, tipo, vias: 2, reemplazo });
    contenedor.replaceChildren(pasos({
      pasos: lista.map((p) => ({
        titulo: `Bloque ${p.bloque}: ${p.acierto ? 'acierto (hit)' : 'falla (miss)'}`,
        texto: p.acierto ? `Ya estaba en la línea ${p.linea}: se lee directo de la caché.`
          : `${tipo === 'directa' ? `Le toca la línea ${p.bloque} mód 4 = ${p.linea}` : tipo === 'conjuntos' ? `Va al conjunto ${p.grupo} (${p.bloque} mód 2)` : 'Puede ir a cualquier línea'}. ${p.reemplazado !== null ? `Estaba ocupada por el bloque ${p.reemplazado}, que sale${tipo !== 'directa' ? ` (${reemplazo === 'lru' ? 'el menos recientemente usado' : 'el primero que entró'})` : ''}.` : 'Había lugar libre.'} Se trae el bloque completo desde la RAM.`,
      })),
      pintar: (i, lienzo) => {
        const p = lista[i];
        lienzo.replaceChildren(h('div', { class: 'cache-sim' },
          h('ol', { class: 'cache-accesos' }, lista.map((q, j) => h('li', { class: `${j === i ? 'actual' : ''}${j <= i ? (q.acierto ? ' hit' : ' miss') : ''}` }, String(q.bloque)))),
          h('table', { class: 'tabla mono cache-lineas' },
            h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Línea'), tipo === 'conjuntos' ? h('th', { scope: 'col' }, 'Conjunto') : null, h('th', { scope: 'col' }, 'Bloque'))),
            h('tbody', {}, p.lineas.map((b, k) => h('tr', { class: k === p.linea ? (p.acierto ? 'hit' : 'miss') : '' }, h('th', { scope: 'row' }, String(k)), tipo === 'conjuntos' ? h('td', {}, String(Math.floor(k / 2))) : null, h('td', {}, b === null ? 'vacía' : `bloque ${b}`))))),
          h('p', { class: 'cache-tasa' }, `Aciertos: ${p.aciertos} de ${i + 1} (${Math.round((100 * p.aciertos) / (i + 1))} %)`)));
      },
    }));
  };
  secuencia.addEventListener('change', armar);
  armar();
  return widget('Simulador de una caché de 4 líneas',
    ayuda('Cada número es un bloque de RAM que pide la CPU. Probá la misma secuencia con las tres correspondencias: 0 y 4 se pisan en la directa, pero conviven en la asociativa.'),
    segmentado([['directa', 'Directa'], ['asociativa', 'Asociativa'], ['conjuntos', '2 vías']], tipo, (v) => { tipo = v; armar(); }, 'Correspondencia'),
    segmentado([['lru', 'Reemplazo LRU'], ['fifo', 'Reemplazo FIFO']], reemplazo, (v) => { reemplazo = v; armar(); }, 'Reemplazo'),
    campo('Bloques que se leen (y Enter)', secuencia), error, contenedor);
}

export const lecciones = [
  {
    id: 'jerarquia', titulo: 'Características y jerarquía de las memorias',
    resumen: 'Las memorias se clasifican por dónde están, cuánto guardan, cómo se accede y qué tan rápido responden. Ninguna es a la vez rápida, grande y barata: por eso se organizan en una jerarquía.',
    objetivos: ['Nombrar y explicar las características de los sistemas de memoria.', 'Explicar la jerarquía y la relación entre tiempo de acceso, costo y capacidad.', 'Calcular la velocidad de transferencia de un bus.'],
    previas: ['tp7/memorias', 'tp1/unidades'],
    contenido: () => [
      seccion('caracteristicas', 'Las características de una memoria',
        definiciones([
          ['Ubicación', 'En el procesador (registros), interna o principal (RAM y caché) o externa o secundaria (discos, pendrives).'],
          ['Capacidad', 'Tamaño de la palabra, la unidad natural de organización (por ejemplo, 32 bits), y número de palabras o bytes.'],
          ['Unidad de transferencia', 'En la memoria interna, la cantidad de líneas de datos del módulo, a menudo una palabra. En la externa se transfieren bloques. La unidad direccionable es lo más chico a lo que se accede: palabras, bytes o bloques.'],
          ['Método de acceso', 'Secuencial (en orden, como una cinta), directo (a una zona y después secuencial, como un disco), aleatorio (cualquier posición en el mismo tiempo, como la RAM y la ROM) o asociativo (por comparación con el contenido, como la caché).'],
          ['Prestaciones', 'Tiempo de acceso o latencia (de presentar la dirección a tener el dato), tiempo de ciclo (acceso más recuperación antes del siguiente) y velocidad de transferencia.'],
          ['Dispositivo físico', 'Semiconductor (RAM, ROM), magnético (discos) u óptico (CD, DVD).'],
          ['Características físicas', 'Volátil (se pierde sin alimentación) o no volátil; borrable o no borrable. Una memoria no borrable es necesariamente no volátil.'],
          ['Organización', 'Cómo se disponen físicamente los bits en palabras.'],
        ])),
      seccion('jerarquia', 'La jerarquía',
        r('Cuanto más rápida es una memoria, más cara es por bit y menos capacidad tiene. La solución es combinar varias: poca memoria rápida cerca de la CPU y mucha memoria lenta y barata más lejos.'),
        piramide(),
        ordenar()),
      seccion('bus', 'El bus, en números',
        definiciones([
          ['Ancho de bus', 'Cuántos bits transmite a la vez: un cable plano de 32 hilos lleva 32 bits en paralelo.'],
          ['Frecuencia', 'La velocidad del bus, en hercios: cuántas veces por segundo se envían o reciben datos.'],
          ['Ciclo de bus', 'Cada variación de 0 a 1 del reloj. A 100 Hz hay 100 ciclos por segundo.'],
          ['Tiempo de ciclo', 'El tiempo mínimo entre dos pedidos a la memoria.'],
          ['Tiempo de acceso', 'Lo que tarda una lectura o escritura, desde que se presenta la dirección hasta que el dato está listo.'],
          ['Velocidad de transferencia', 'Cuántos datos lleva el bus por unidad de tiempo: el ancho por la frecuencia.'],
          ['Ancho de banda', 'Lo mismo, contando también cuántas transferencias se hacen por ciclo de reloj.'],
        ]),
        anchoDeBanda()),
    ],
    comprobar: [
      { p: '¿Qué método de acceso usa la memoria caché?', o: ['Secuencial', 'Directo', 'Asociativo'], c: 2, e: 'Los datos se encuentran comparando con una parte del contenido (la etiqueta).' },
      { p: 'Al bajar en la jerarquía, ¿qué pasa?', o: ['Más rápida y más cara', 'Más lenta, más barata y más grande', 'Todo igual'], c: 1, e: 'Por eso se combinan niveles.' },
      { p: '¿Qué diferencia hay entre tiempo de acceso y tiempo de ciclo?', o: ['Ninguna', 'El de ciclo suma la recuperación antes del siguiente acceso', 'El de acceso es más largo'], c: 1, e: 'Tiempo de ciclo = tiempo de acceso + recuperación.' },
    ],
  },
  {
    id: 'rom-ram', titulo: 'ROM, RAM y sus tipos',
    resumen: 'La ROM guarda para siempre lo que la máquina necesita para arrancar; la RAM guarda lo que se está usando y lo pierde al apagarse. Cada una tiene una historia de tipos, de la PROM a la Flash y de la DRAM a la DDR5.',
    objetivos: ['Definir ROM y RAM con sus características.', 'Recorrer la evolución de los tipos de ROM.', 'Diferenciar SRAM de DRAM y conocer SDRAM y DDR.'],
    previas: ['tp9/jerarquia', 'tp6/secuenciales'],
    contenido: () => [
      seccion('rom', 'Memoria ROM',
        lista([
          'Solo permite leer datos que ya están grabados: generalmente se graban al fabricar el chip y un programa de usuario no los puede cambiar.',
          'Es hardware y software a la vez: firmware.',
          'Es de acceso aleatorio y no volátil: no necesita alimentación para conservar los bits.',
          'En la placa madre guarda el BIOS, el programa que arranca la computadora y comprueba que los componentes funcionen. Hoy muchas placas usan ROM reescribibles para poder actualizarlo.',
        ]),
        lineaRom()),
      seccion('ram', 'Memoria RAM',
        lista([
          'Guarda temporalmente las instrucciones y los datos que se están procesando.',
          'Es volátil: sin alimentación, los datos se pierden.',
          'Se lee y se escribe con señales eléctricas, con acceso aleatorio.',
          'Su celda básica guarda un bit con un flip-flop maestro-esclavo tipo D y compuertas; varias celdas forman un registro (TP 6 y 7).',
        ]),
        tabla(['', 'SRAM (estática)', 'DRAM (dinámica)'], [
          ['Guarda el bit en', 'Flip-flops', 'La carga de un capacitor'],
          ['Refresco', 'No necesita', 'Sí: los capacitores se descargan'],
          ['Velocidad', 'Más rápida', 'Más lenta'],
          ['Costo', 'Más cara', 'Más barata'],
          ['Se usa para', 'La caché', 'La memoria principal'],
        ]),
        dramRefresco()),
      seccion('ddr', 'De la SDRAM a la DDR5',
        r('La SDRAM (DRAM síncrona) intercambia datos al ritmo de un reloj externo, una vez por ciclo, sin estados de espera; el procesador puede hacer otras cosas mientras atiende el pedido. La DDR (doble velocidad de datos) envía dos veces por ciclo: en el flanco de subida y en el de bajada.'),
        tabla(['Tipo', 'Año', 'MHz', 'Transferencia', 'Voltaje', 'Pines'], [
          ['DDR1', '2000', '200-400', '1,6-3,2 GB/s', '2,5 V', '184'],
          ['DDR2', '2003', '400-1066', '3,2-8,5 GB/s', '1,8 V', '240'],
          ['DDR3', '2007', '800-2133', '6,4-17 GB/s', '1,5 V', '240'],
          ['DDR4', '2014', '1600-3200+', '12,8-25,6 GB/s', '1,2 V', '288'],
          ['DDR5', '2020', '4800-8400+', '38,4-67,2 GB/s', '1,1 V', '288'],
        ], { titulo: 'Según las diapositivas de la cátedra' }),
        nota('En esta tabla los MHz son transferencias por segundo (MT/s), como las anuncian los fabricantes. Una DDR4-3200 tiene un reloj de 1600 MHz y transfiere dos veces por ciclo.')),
    ],
    comprobar: [
      { p: '¿Qué ROM se borra con luz ultravioleta?', o: ['PROM', 'EPROM', 'EEPROM'], c: 1, e: 'La EEPROM se borra eléctricamente; la PROM no se borra.' },
      { p: '¿Por qué la DRAM necesita refresco?', o: ['Porque es volátil', 'Porque sus capacitores pierden la carga con el tiempo', 'Porque es lenta'], c: 1, e: 'Volátil también es la SRAM, y no necesita refresco.' },
      { p: '¿Qué memoria se usa para la caché?', o: ['DRAM', 'SRAM', 'Flash'], c: 1, e: 'Es más rápida, aunque más cara.' },
    ],
  },
  {
    id: 'cache', titulo: 'La memoria caché',
    resumen: 'Los programas vuelven a usar lo que usaron hace poco y lo que está al lado. La caché aprovecha esa localidad: guarda copias de bloques de la RAM en una memoria chica y rápida, y una función de correspondencia dice dónde buscar cada uno.',
    objetivos: ['Explicar la localidad temporal y la espacial.', 'Calcular bloques, líneas y los campos de una dirección en las tres correspondencias.', 'Explicar las políticas de lectura, escritura y reemplazo y la caché multinivel.'],
    previas: ['tp9/rom-ram'],
    contenido: () => [
      seccion('localidad', 'El principio de localidad',
        definiciones([
          ['Localidad temporal', 'Si un programa usó una posición de memoria, es probable que la vuelva a usar pronto: los programas tienen muchas iteraciones.'],
          ['Localidad espacial', 'Después de usar una posición, es más probable usar las cercanas que las lejanas: los datos se guardan en zonas contiguas.'],
        ]),
        r('La memoria principal es lenta comparada con la CPU: es un cuello de botella. Entre las dos se pone una caché, chica pero rápida, con el contenido de las direcciones más usadas. Hoy la caché está dentro de la CPU.'),
        r('La CPU busca primero en la caché. Si la palabra está, es un acierto (hit) y se entrega. Si no, es una falla (miss): se trae de la RAM el bloque completo que la contiene, se guarda en una línea de la caché y recién ahí se entrega.')),
      seccion('bloques', 'Bloques y líneas',
        r('La RAM tiene 2ⁿ palabras direccionables, agrupadas en bloques de K palabras: M = 2ⁿ ÷ K bloques. La caché tiene C líneas, muchas menos que M, de K palabras cada una, y en cada línea una etiqueta que dice qué bloque guarda.'),
        definiciones([['Etiqueta', 'Qué bloque está en la línea.'], ['Bit de validez', 'Si la línea contiene un bloque del programa en ejecución.'], ['Bit de suciedad', 'Si el bloque se modificó en la caché: antes de reemplazarlo hay que reescribirlo en la RAM.']])),
      seccion('correspondencia', 'Las tres correspondencias',
        definiciones([
          ['Directa', 'Cada bloque va a una línea fija. Es simple, pero si un programa alterna entre dos bloques que caen en la misma línea, se pisan todo el tiempo y la tasa de aciertos baja.'],
          ['Asociativa', 'Cada bloque puede ir a cualquier línea. Hay que comparar todas las etiquetas a la vez, que son largas (27 bits en el ejemplo): un circuito complejo.'],
          ['Asociativa por conjuntos', 'La caché se divide en v conjuntos de k líneas (k vías). Cada bloque va a un conjunto fijo, pero dentro de él a cualquier línea. Combina lo simple de la directa con la flexibilidad de la asociativa: es la que usan los procesadores actuales.'],
        ]),
        desarmadorDirecciones(),
        simuladorCache()),
      seccion('politicas', 'Políticas de lectura, escritura y reemplazo',
        tabla(['', 'El dato está en caché', 'El dato no está en caché'], [
          ['Lectura', 'Enviarlo a la CPU', 'Carga inmediata (enviar la palabra apenas llega) o completar la línea y después enviarla'],
          ['Escritura', 'Inmediata: en la caché y en la RAM. O diferida: solo en la caché, y en la RAM al reemplazar el bloque', 'Con asignación: traer la línea y actualizarla. O sin asignación: actualizar solo la RAM'],
        ]),
        r('Cuando la caché está llena (todos los bits de validez en 1) y hay que traer un bloque, se libera una línea según una política de reemplazo: la menos recientemente usada (LRU), la primera que entró (FIFO), la menos frecuentemente usada (LFU) o una al azar.')),
      seccion('multinivel', 'La caché multinivel',
        r('Al crecer la integración, la caché entró en el mismo chip que el procesador, y es más rápida que una externa. Como no entra toda, se organiza en niveles, de menor a mayor tamaño según lo lejos que está del núcleo: se busca en el primero, después en el segundo y después en el tercero.'),
        definiciones([
          ['L1', 'En el núcleo: la más rápida. Se divide en L1 DC (datos) y L1 IC (instrucciones).'],
          ['L2', 'En el procesador pero fuera del núcleo: más lenta que L1, más rápida que la RAM.'],
          ['L3', 'En algunos procesadores modernos, compartida: más lenta que L2, más rápida que la RAM.'],
        ]),
        nota('Para el ejercicio 18, buscá en la página del fabricante el tamaño de cada nivel de un procesador actual. Suele figurar sobre todo el último nivel.')),
    ],
    comprobar: [
      { p: 'Un programa recorre un arreglo de principio a fin. ¿Qué localidad aprovecha?', o: ['Temporal', 'Espacial', 'Ninguna'], c: 1, e: 'Usa posiciones contiguas, una después de la otra.' },
      { p: 'RAM de 2³² palabras con bloques de 32 palabras. ¿Cuántos bloques?', o: ['2²⁷', '2³²', '2⁵'], c: 0, e: '2³² ÷ 2⁵ = 2²⁷.' },
      { p: 'En correspondencia directa, ¿qué campo de la dirección elige la línea?', o: ['La etiqueta', 'El campo de línea', 'La palabra'], c: 1, e: 'La etiqueta se compara para saber si el bloque que está es el buscado.' },
    ],
  },
];
