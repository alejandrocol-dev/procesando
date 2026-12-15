// Temario 2026 de Arquitectura de Computadores (UTN-FRT): los 11 TP, en el orden de la cátedra.
// Cada TP es una unidad con lecciones cortas; los tramos agrupan unidades consecutivas.

import { lecciones as tp1 } from './tp1.js';
import { lecciones as tp2 } from './tp2.js';
import { lecciones as tp3 } from './tp3.js';
import { lecciones as tp4 } from './tp4.js';
import { lecciones as tp5 } from './tp5.js';
import { lecciones as tp6 } from './tp6.js';
import { lecciones as tp7 } from './tp7.js';
import { lecciones as tp8 } from './tp8.js';
import { lecciones as tp9 } from './tp9.js';
import { lecciones as tp10 } from './tp10.js';
import { lecciones as tp11 } from './tp11.js';

export const TRAMOS = [
  { id: 'informacion', numero: '1', titulo: 'La información', bajada: 'Qué es una computadora, cómo se mide y cómo representa números, letras y decisiones con solo dos símbolos.', unidades: [1, 2, 3] },
  { id: 'programa', numero: '2', titulo: 'El programa almacenado', bajada: 'La idea que cambió todo: instrucciones y datos en la misma memoria. De Von Neumann e IAS a ARCH-32 vista por el programador.', unidades: [4, 5] },
  { id: 'cpu', numero: '3', titulo: 'Adentro de la CPU', bajada: 'Con las compuertas se arman sumadores, multiplexores, memorias y la ALU; con todo eso, el camino de datos de ARCH-32.', unidades: [6, 7, 8], llegada: true },
  { id: 'sistema', numero: '4', titulo: 'Alrededor de la CPU', bajada: 'La jerarquía de memorias y la caché, la entrada/salida y los discos, y los procesadores que se venden hoy.', unidades: [9, 10, 11] },
];

const STALLINGS = 'Stallings, Organización y Arquitectura de Computadores';
const MURDOCCA = 'Murdocca y Heuring, Principios de Arquitectura de Computadoras';
const hasbani = (cap) => `Hasbani, Arquitectura de computadoras: ARCH-32, cap. ${cap}`;

export const UNIDADES = [
  {
    n: 1, titulo: 'Visión general, evolución y unidades de información', corto: 'Visión general y unidades',
    detalle: 'Qué es una computadora, arquitectura frente a organización, sus componentes, las generaciones, los niveles de máquina y las unidades de información.',
    objetivos: ['Comprender la computadora como un sistema jerárquico.', 'Reconocer sus elementos principales, su estructura interna y su funcionamiento.', 'Conocer su evolución histórica.', 'Manejar las unidades de información.'],
    bibliografia: [hasbani(1), `${STALLINGS}, cap. 1 y 2`, `${MURDOCCA}, cap. 1`],
    problemas: [['1 a 4', 'Definición, arquitectura y organización, funciones, componentes de la CPU', 'computadora'], ['5', 'Informe de la evolución por generaciones', 'historia'], ['6 y 7', 'Von Neumann, IAS y buses (se profundiza en el TP 4)', 'historia'], ['8 a 11', 'Conversiones de unidades, CD, DVD y carpetas de fotos', 'unidades']],
    lecciones: tp1,
  },
  {
    n: 2, titulo: 'Sistemas de numeración, complementos y códigos', corto: 'Numeración y complementos',
    detalle: 'Sistemas posicionales, cambios de base, sumas y restas en binario y hexadecimal, complementos a 1 y a 2, overflow, BCD y ASCII.',
    objetivos: ['Aprender los sistemas de numeración que usa la computadora.', 'Entender las técnicas de cambio de base.', 'Operar con los distintos sistemas de numeración.', 'Restar como suma de números complementados y justificar por qué funciona.', 'Usar códigos de tétradas y ASCII.'],
    bibliografia: [hasbani(2), MURDOCCA, STALLINGS, 'Ginzburg, Álgebra de Boole aplicada a circuitos de computación', 'Morris Mano, Arquitectura de Computadoras'],
    problemas: [['1', 'Un sistema posicional de base 3 con @, # y *', 'posicional'], ['2 a 4', 'Cambios entre bases 2, 10 y 16', 'posicional'], ['5', 'Sumas en base 2 y 16', 'operaciones'], ['6 y 7', 'Sumas y restas en complemento a 1 y a 2', 'complementos'], ['8', 'Multiplicaciones binarias', 'operaciones'], ['9 y 10', 'Binario, BCD y ASCII', 'codigos']],
    lecciones: tp2,
  },
  {
    n: 3, titulo: 'Álgebra de Boole, compuertas y mapas de Karnaugh', corto: 'Álgebra de Boole',
    detalle: 'Compuertas, postulados y De Morgan, del circuito a la tabla y a la función, formas canónicas y simplificación con mapas de Karnaugh.',
    objetivos: ['Analizar, sintetizar e interpretar funciones booleanas y circuitos lógicos.', 'Obtener funciones canónicas.', 'Comparar funciones booleanas con circuitos lógicos.', 'Representar, expresar y simplificar funciones con mapas de Karnaugh.'],
    bibliografia: [hasbani(2), MURDOCCA, STALLINGS, 'Ginzburg, Álgebra de Boole aplicada a circuitos de computación', 'Morris Mano, Arquitectura de Computadoras'],
    problemas: [['1', 'AND, OR y XOR para n variables', 'compuertas'], ['2 y 3', 'De la función o del circuito a la tabla, canónicas y mínimas', 'canonicas'], ['4 y 5', 'Desde una tabla o un mapa, funciones mínimas', 'karnaugh'], ['6', 'Identidades por tabla de verdad (De Morgan)', 'postulados'], ['7', 'Simplificar con álgebra y comparar con Karnaugh', 'postulados']],
    lecciones: tp3,
  },
  {
    n: 4, titulo: 'Modelo de Von Neumann y computadora IAS', corto: 'Von Neumann e IAS',
    detalle: 'Del programa en alto nivel al código máquina, la máquina de Von Neumann, la IAS con sus registros e instrucciones, y el ciclo de búsqueda y ejecución.',
    objetivos: ['Describir la máquina de Von Neumann y el modelo IAS como mejora.', 'Explicar el ciclo de búsqueda y ejecución en cada modelo.', 'Establecer cómo se calcula la dirección al acceder a memoria.', 'Traducir secuencias de instrucciones a código objeto.'],
    bibliografia: [hasbani(1), `${STALLINGS}, cap. 1, 2 y 3`],
    problemas: [['1 a 8', 'Ciclo, memoria, registros, decodificador, lenguajes, compilador, CISC', 'programa'], ['9 a 12', 'Componentes, registros, formato y ciclo de Von Neumann', 'von-neumann'], ['13 a 20', 'Estructura, registros, instrucciones y programas de la IAS', 'ias'], ['21', 'Formato de instrucción de una máquina hipotética', 'programa'], ['22', 'Los seis pasos de una máquina hipotética', 'von-neumann']],
    lecciones: tp4,
  },
  {
    n: 5, titulo: 'ARCH-32: la arquitectura de programación', corto: 'ARCH-32 para el programador',
    detalle: 'La memoria y los registros de ARCH-32, el ciclo de instrucción, el conjunto de instrucciones, los formatos y el código máquina.',
    objetivos: ['Explicar el ciclo de búsqueda y ejecución.', 'Describir la arquitectura de programación ARCH-32 y clasificar sus instrucciones.', 'Convertir instrucciones entre ensamblador y binario de 32 bits.', 'Escribir programas y describir el ensamblador de dos pasadas.'],
    bibliografia: [hasbani('1 y 4'), 'Material del aula virtual de la cátedra'],
    problemas: [
      ['1 a 5 y 7', 'RISC, memoria, registros y PSR', 'arquitectura'],
      ['6 y 8', 'Ciclo de búsqueda y ejecución, categorías de instrucciones', 'instrucciones'],
      ['9 a 11', 'Ensamblador, formatos y código máquina', 'formatos'],
      ['12 a 16', 'Directivas, tabla de símbolos, dos pasadas y programas en ensamblador', 'formatos'],
    ],
    lecciones: tp5,
  },
  {
    n: 6, titulo: 'Circuitos combinacionales y secuenciales', corto: 'Combinacionales y secuenciales',
    detalle: 'Semisumador, sumador completo y de 4 bits, decodificador, multiplexor y demultiplexor; biestable, reloj, flip-flops y registros.',
    objetivos: ['Entender el funcionamiento de los circuitos combinacionales y secuenciales.', 'Diseñar estos circuitos.'],
    bibliografia: [hasbani(3), `${MURDOCCA}, apéndice A y cap. 7`, `${STALLINGS}, apéndice A`],
    problemas: [['1 a 4', 'Semisumador, sumador completo y sumadores de 4 bits', 'sumadores'], ['5 a 8', 'Decodificador, multiplexor y demultiplexor', 'selectores'], ['9 a 15', 'Biestable, reloj, flip-flops SR, D, maestro-esclavo y registro paralelo', 'secuenciales']],
    lecciones: tp6,
  },
  {
    n: 7, titulo: 'Memorias ROM y RAM, ALU y multiplexores de ARCH-32', corto: 'ROM, RAM, ALU y MUX',
    detalle: 'Cómo se construyen una ROM y una RAM, cómo funciona una ALU y para qué están los multiplexores dentro de la CPU.',
    objetivos: ['Entender y construir memorias ROM y RAM.', 'Aprender cómo funciona una ALU.', 'Comprender el uso de los multiplexores dentro de la CPU.'],
    bibliografia: [hasbani('3 y 4'), MURDOCCA],
    problemas: [['1 a 5', 'ROM con decodificador y RAM con celdas básicas', 'memorias'], ['6 y 7', 'La ALU de la figura del práctico', 'alu-mux'], ['8', 'MUX B, MUX WD y MUX WA con MUX 2×1', 'alu-mux']],
    lecciones: tp7,
  },
  {
    n: 8, titulo: 'Flujo de datos y Unidad de Control de ARCH-32', corto: 'Camino de datos y control',
    detalle: 'Los cuatro niveles del camino de datos, cada componente, las señales de la Unidad de Control y el plano completo para recorrer.',
    objetivos: ['Analizar los componentes del flujo de datos y de la Unidad de Control.', 'Comprender, a un nivel más bajo, el ciclo de búsqueda y ejecución de la CPU.'],
    bibliografia: [hasbani(4), 'Material del aula virtual de la cátedra'],
    problemas: [['1 a 7', 'Ciclo, niveles y orígenes y destinos de cada bloque', 'componentes'], ['8 a 13', 'Señales y valores para LDW, ADD, STW, SUBI, J y BEQ', 'senales']],
    lecciones: tp8,
  },
  {
    n: 9, titulo: 'Las memorias del computador', corto: 'Memorias y caché',
    detalle: 'Características y jerarquía de las memorias, ROM, RAM, DRAM y DDR, y la caché: localidad, aciertos, correspondencia y reemplazo.',
    objetivos: ['Comprender las jerarquías de memoria.', 'Conocer y diferenciar los tipos de memoria: RAM, ROM y caché.', 'Investigar la caché en procesadores reales y las tecnologías de memoria actuales.'],
    bibliografia: [hasbani(6), `${MURDOCCA}, cap. 7`, `${STALLINGS}, cap. 4 y 5`],
    problemas: [['1 a 4', 'Características, jerarquía y definiciones del bus', 'jerarquia'], ['5 a 10', 'ROM y RAM: tipos, evolución y tecnologías actuales', 'rom-ram'], ['11 a 20', 'Caché: localidad, políticas, correspondencia, multinivel', 'cache']],
    lecciones: tp9,
  },
  {
    n: 10, titulo: 'Entrada/salida: procesador y periféricos', corto: 'Entrada/salida',
    detalle: 'El módulo de E/S, E/S programada, por interrupciones y DMA, discos magnéticos y de estado sólido, y RAID.',
    objetivos: ['Entender el módulo de E/S y cómo se comunica con el procesador.', 'Comprender la E/S programada, por interrupciones y DMA.', 'Diferenciar discos magnéticos y de estado sólido.', 'Explicar el sistema RAID.'],
    bibliografia: [hasbani(7), `${MURDOCCA}, cap. 8`, `${STALLINGS}, cap. 6 y 7`],
    problemas: [['1', 'Funciones del módulo de E/S', 'modulo'], ['2', 'Las tres técnicas de E/S', 'tecnicas'], ['3 a 8', 'Discos, capacidad, SSD y RAID', 'almacenamiento']],
    lecciones: tp10,
  },
  {
    n: 11, titulo: 'Tecnologías actuales en microprocesadores', corto: 'Procesadores actuales',
    detalle: 'Qué mirar en un procesador de hoy y cómo encarar la monografía grupal y su exposición.',
    objetivos: ['Conocer las tecnologías actuales de los procesadores de PC, servidores, notebooks, tablets y smartphones.'],
    bibliografia: [hasbani(8), 'Páginas oficiales de los fabricantes', 'Material del aula virtual de la cátedra'],
    problemas: [['1', 'Monografía grupal en formato APA', 'procesadores'], ['2', 'Exposición oral de hasta 20 minutos', 'procesadores']],
    lecciones: tp11,
  },
];

export const claveDe = (n, id) => `tp${n}/${id}`;
export const unidad = (n) => UNIDADES.find((u) => u.n === Number(n));
export const tramoDe = (n) => TRAMOS.find((t) => t.unidades.includes(Number(n)));

// Todas las lecciones en orden, con su posición en la unidad y en la materia.
export const LECCIONES = UNIDADES.flatMap((u) => u.lecciones.map((l, i) => ({ ...l, unidad: u, clave: claveDe(u.n, l.id), enUnidad: i + 1, href: `#/tp/${u.n}/${l.id}` })))
  .map((l, i) => ({ ...l, global: i + 1 }));

export const leccion = (n, id) => LECCIONES.find((l) => l.unidad.n === Number(n) && l.id === id);
export const leccionPorClave = (clave) => LECCIONES.find((l) => l.clave === clave);
