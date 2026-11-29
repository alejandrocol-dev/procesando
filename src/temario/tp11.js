// TP 11: tecnologías actuales en microprocesadores. La cátedra lo pide como monografía grupal;
// la lección ordena qué mirar en un procesador y lo conecta con lo visto en la materia.

import { h, vaciar } from '../nucleo/dom.js';
import { seccion, r, lista, confusion, clave, tabla, nota, widget, ayuda, definiciones } from './redaccion.js';

// Un procesador inventado: sirve para aprender a leer una ficha sin repetir datos de un modelo real.
const FICHA = [
  ['Arquitectura', 'x86-64', 'El conjunto de instrucciones: qué programas puede ejecutar. x86 viene de la familia CISC de Intel; ARM es RISC, como ARCH-32.', '#/tp/5/arquitectura', 'TP 4 y 5'],
  ['Núcleos', '8 (4 de rendimiento + 4 de eficiencia)', 'Cada núcleo es una CPU completa que ejecuta su propio programa. Mezclar núcleos grandes y chicos ahorra energía en tareas livianas.', '#/tp/1/computadora', 'TP 1'],
  ['Hilos', '12', 'Algunos núcleos ejecutan dos hilos a la vez aprovechando partes que el otro hilo deja libres. Más hilos que núcleos no es lo mismo que más núcleos.', '#/tp/1/historia', 'TP 1'],
  ['Frecuencia base / máxima', '3,2 GHz / 5,0 GHz', 'Cuántos ciclos de reloj por segundo. A 4 GHz un ciclo dura 0,25 ns. La máxima se alcanza por poco tiempo y en pocos núcleos.', '#/tp/6/secuenciales', 'TP 6 y 10'],
  ['Caché L1 / L2 / L3', '80 KB por núcleo / 2 MB por núcleo / 24 MB compartida', 'La jerarquía del TP 9: L1 dividida en datos e instrucciones en cada núcleo, L2 por núcleo y L3 compartida.', '#/tp/9/cache', 'TP 9'],
  ['Proceso de fabricación', '4 nm', 'El tamaño característico de los transistores. Más chico permite más transistores por chip y menos consumo: es la integración (LSI, VLSI) del TP 1, llevada al extremo.', '#/tp/1/historia', 'TP 1'],
  ['Consumo (TDP)', '45 W', 'El calor que el sistema de refrigeración tiene que poder sacar. Define si el procesador va en una notebook, una PC o un servidor.', null, ''],
  ['Memoria soportada', 'DDR5-5600, dos canales', 'El tipo de RAM y cuántos canales en paralelo: la velocidad de transferencia del bus del TP 9.', '#/tp/9/rom-ram', 'TP 9'],
  ['Gráficos y NPU integrados', 'Sí', 'Muchos procesadores actuales traen en el mismo chip una GPU y una unidad para inteligencia artificial (NPU).', null, ''],
];

function fichaTecnica() {
  let elegida = 0;
  const detalle = h('div', { class: 'ficha-detalle', 'aria-live': 'polite' });
  const filas = FICHA.map(([campo, valor], i) => h('button', { type: 'button', class: 'ficha-fila', onclick: () => { elegida = i; pintar(); } }, h('span', {}, campo), h('strong', {}, valor)));
  function pintar() {
    filas.forEach((f, i) => f.setAttribute('aria-pressed', String(i === elegida)));
    const [campo, valor, texto, href, tp] = FICHA[elegida];
    vaciar(detalle, h('p', { class: 'zoom-ficha-titulo' }, campo), h('p', {}, h('code', {}, valor)), h('p', {}, texto), href ? h('a', { href }, `Repasalo en el ${tp}`) : null);
  }
  pintar();
  return widget('Cómo leer la ficha técnica de un procesador',
    ayuda('Procesador de ejemplo: los valores son inventados pero realistas, para practicar. Para la monografía, sacá los datos de las páginas oficiales de los fabricantes.'),
    h('div', { class: 'ficha' }, h('div', { class: 'ficha-filas' }, h('p', { class: 'ficha-modelo' }, 'Procesador de ejemplo PX-8 (no existe)'), filas), detalle));
}

const CONTROL = [
  ['Grupo de hasta 4 integrantes, y todos saben todos los temas', 'grupo'],
  ['Procesadores de PC y servidores: fabricantes, modelos recientes y especificaciones', 'a-pc'],
  ['Procesadores de notebooks y tablets', 'a-notebook'],
  ['Procesadores de smartphones', 'a-celu'],
  ['Comparación entre los distintos tipos de procesadores', 'b'],
  ['Formato de presentación del aula virtual', 'formato'],
  ['Citas y bibliografía en normas APA', 'apa'],
  ['Archivo subido al aula virtual por todos los integrantes', 'subido'],
  ['Exposición de hasta 20 minutos, con todos participando', 'expo'],
];
const CLAVE_CONTROL = 'procesando-tp11';

function listaDeControl() {
  let hechas = new Set();
  try { hechas = new Set(JSON.parse(localStorage.getItem(CLAVE_CONTROL) ?? '[]')); } catch { /* sin almacenamiento */ }
  const resumen = h('p', { class: 'cod-resumen', 'aria-live': 'polite' });
  const pintarResumen = () => { resumen.textContent = `${hechas.size} de ${CONTROL.length} listos.`; };
  const lista = h('ul', { class: 'lista-control' }, CONTROL.map(([texto, id]) => {
    const casilla = h('input', { type: 'checkbox', id: `tp11-${id}`, checked: hechas.has(id) });
    casilla.addEventListener('change', () => {
      if (casilla.checked) hechas.add(id); else hechas.delete(id);
      try { localStorage.setItem(CLAVE_CONTROL, JSON.stringify([...hechas])); } catch { /* sin almacenamiento */ }
      pintarResumen();
    });
    return h('li', {}, casilla, h('label', { for: `tp11-${id}` }, texto));
  }));
  pintarResumen();
  return widget('Antes de entregar', ayuda('Lo que pide el TP 11, para ir tildando. Se guarda en este navegador.'), lista, resumen);
}

export const lecciones = [
  {
    id: 'procesadores', titulo: 'Qué mirar en un procesador actual',
    resumen: 'El TP 11 es una monografía grupal sobre los procesadores que se venden hoy. Casi todo lo que dice una ficha técnica ya lo viste en la materia: núcleos, frecuencia, caché, conjunto de instrucciones, integración.',
    objetivos: ['Leer una ficha técnica y explicar cada dato con lo visto en la materia.', 'Distinguir los procesadores de PC, servidores, notebooks, tablets y smartphones.', 'Organizar la monografía y la exposición que pide la cátedra.'],
    previas: ['tp9/cache', 'tp5/arquitectura'],
    contenido: () => [
      seccion('ficha', 'Una ficha técnica, dato por dato',
        r('Las fichas de los fabricantes están llenas de siglas, pero cada dato responde a algo de la materia. Tocá cada línea:'),
        fichaTecnica(),
        confusion('Más GHz no siempre es más rápido',
          r('El TP pide “la velocidad con la que el procesador hace una tarea”. Eso depende de la frecuencia, pero también de cuántas instrucciones hace por ciclo (las técnicas superescalares que trajo el Pentium), de la caché y de cuántos núcleos puede aprovechar el programa. Dos procesadores con la misma frecuencia pueden rendir muy distinto.'))),
      seccion('segmentos', 'Un procesador para cada equipo',
        tabla(['Equipo', 'Qué se prioriza', 'Típicamente'], [
          ['PC de escritorio', 'Rendimiento; el consumo importa menos', 'x86-64 de Intel o AMD, con refrigeración grande'],
          ['Servidores', 'Muchos núcleos, mucha caché, mucha memoria y que no falle', 'x86-64 o ARM, con decenas de núcleos o más'],
          ['Notebooks', 'Equilibrio entre rendimiento y batería', 'x86-64 de bajo consumo o ARM'],
          ['Tablets y smartphones', 'Consumo mínimo y todo integrado', 'ARM, en un SoC'],
        ]),
        definiciones([
          ['SoC', 'System on a chip: CPU, GPU, controlador de memoria, módem y otras unidades en un mismo chip. Es lo habitual en celulares y tablets.'],
          ['x86 y ARM', 'Los dos conjuntos de instrucciones más usados. x86 viene de una tradición CISC (TP 4); ARM es RISC, como ARCH-32 (TP 5). ARM no fabrica chips: licencia la arquitectura a otras empresas.'],
        ]),
        nota('Fabricantes para investigar: Intel y AMD (x86); Apple, Qualcomm, MediaTek y Samsung (SoC ARM). Usá sus páginas oficiales como fuente.')),
      seccion('monografia', 'La monografía y la exposición',
        r('Se hace en grupos de hasta 4 integrantes y tiene dos etapas:'),
        lista([
          'Una monografía sobre las tecnologías actuales de procesadores de PC y servidores, de tablets y notebooks y de smartphones (fabricantes, modelos más modernos, núcleos, caché, velocidad), con una comparación entre los distintos tipos. Formato del aula virtual y normas APA; la suben todos los integrantes.',
          'Una exposición oral de hasta 20 minutos en la que participan todos. Hay que saber todos los temas: clara y concisa.',
        ], true),
        listaDeControl(),
        clave('Un orden que funciona',
          r('Para cada segmento: quién fabrica, dos o tres modelos recientes, una tabla con sus datos (núcleos, hilos, frecuencia, caché, proceso, consumo) y qué conclusión sacás. Cerrá con la comparación entre segmentos: así la exposición se arma sola.'))),
    ],
    comprobar: [
      { p: '¿Qué conjunto de instrucciones usan casi todos los smartphones?', o: ['x86', 'ARM', 'IAS'], c: 1, e: 'ARM es RISC y consume poco.' },
      { p: 'La caché L3 de un procesador suele ser…', o: ['por núcleo y la más rápida', 'compartida entre los núcleos y la más grande', 'parte de la RAM'], c: 1, e: 'L1 es por núcleo y la más rápida; L3, compartida y más grande (TP 9).' },
      { p: '¿Qué es un SoC?', o: ['Un tipo de caché', 'Un chip que integra CPU, GPU y otras unidades', 'Un núcleo de eficiencia'], c: 1, e: 'System on a chip: todo en un chip.' },
    ],
  },
];
