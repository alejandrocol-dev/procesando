// Raíz de composición: rutas por hash, índice, tema y avance.

import { h, vaciar } from './nucleo/dom.js';
import { vistaInicio } from './vistas/inicio.js';
import { vistaUnidad } from './vistas/unidad.js';
import { montarLeccion } from './vistas/leccion.js';
import { vistaNotas } from './vistas/notas.js';
import { montarIndice } from './vistas/indice.js';
import { unidad, leccion, LECCIONES, tramoDe } from './temario/temario.js';
import * as avance from './nucleo/progreso.js';

// Perfil del equipo: con ahorro de datos, conexión lenta, poca memoria o pocos núcleos, la guía se pinta sin los efectos
// caros (desenfoques, sombras de filtro) y la vitrina late a pasos. Se recalcula si cambia la conexión.
const conexion = navigator.connection;
const perfil = () => {
  const liviano = conexion?.saveData || /2g$/.test(conexion?.effectiveType ?? '') || (navigator.deviceMemory ?? 8) <= 2 || (navigator.hardwareConcurrency ?? 8) <= 4;
  document.documentElement.toggleAttribute('data-liviano', Boolean(liviano));
};
perfil();
conexion?.addEventListener?.('change', perfil);

const principal = document.getElementById('principal');
const indice = montarIndice(document.getElementById('indice'), document.getElementById('botonMenu'), document.getElementById('velo'));
let actual = null;
let primera = true;
let turno = 0;

// El plano y la propuesta B se bajan recién cuando se entra a esas rutas: la portada y las lecciones no cargan su código.
const hojas = new Set();
const conHoja = (href) => {
  if (hojas.has(href) || document.querySelector(`link[href="${href}"]`)) return;
  hojas.add(href);
  document.head.append(h('link', { rel: 'stylesheet', href }));
};

function resolver(hash) {
  const [ruta, consulta = ''] = hash.replace(/^#/, '').split('?');
  const partes = ruta.split('/').filter(Boolean);
  const params = new URLSearchParams(consulta);
  if (partes[0] === 'plano') {
    // Sin nada más, el plano abre en Explorar; con un ejemplo o una instrucción, en Recorrer.
    const x = partes[1];
    const texto = params.get('i') ?? undefined;
    return {
      seccion: 'plano', titulo: 'Seguí el dato', tramo: tramoDe(8).id,
      montar: async (raiz) => {
        const [{ montarLaboratorio }, { PRESETS }] = await Promise.all([import('./plano/laboratorio.js'), import('./plano/recorridos.js')]);
        const preset = PRESETS.some((p) => p.id === x) ? x : undefined;
        const modo = ['explorar', 'recorrer', 'desafiar'].includes(x) ? x : preset || texto ? 'recorrer' : 'explorar';
        return montarLaboratorio(raiz, { modo, preset, texto });
      },
    };
  }
  // Rutas viejas: #/tema/tp5 y #/temario.
  if (partes[0] === 'tema' && /^tp\d+$/.test(partes[1] ?? '')) return { redirigir: `#/tp/${partes[1].slice(2)}` };
  if (partes[0] === 'temario') return { redirigir: '#/', ancla: 'recorrido' };
  if (partes[0] === 'tp' && unidad(partes[1])) {
    const u = unidad(partes[1]);
    const l = partes[2] && leccion(u.n, partes[2]);
    if (l) return { seccion: 'leccion', titulo: `${l.titulo} · TP ${u.n}`, actual: l.clave, tramo: tramoDe(u.n).id, montar: (raiz) => montarLeccion(raiz, l) };
    return { seccion: 'unidad', titulo: `TP ${u.n} · ${u.titulo}`, actual: `tp${u.n}`, tramo: tramoDe(u.n).id, montar: (raiz) => vaciar(raiz, vistaUnidad(u)) };
  }
  // Propuesta B de la portada, aparte de la actual para compararlas.
  if (partes[0] === 'portada-b') {
    return {
      seccion: 'inicio', titulo: 'Portada, propuesta B',
      montar: async (raiz) => { conHoja('styles/portada-b.css'); const { montarPortadaB } = await import('./vistas/portada-b.js'); return montarPortadaB(raiz); },
    };
  }
  if (partes[0] === 'notas') return { seccion: 'notas', titulo: 'Machete y notas', montar: (raiz) => vaciar(raiz, vistaNotas()) };
  return { seccion: 'inicio', titulo: null, ancla: params.get('ir'), montar: (raiz) => vaciar(raiz, vistaInicio()) };
}

function navegar() {
  const destino = resolver(location.hash);
  if (destino.redirigir) { history.replaceState(null, '', destino.ancla ? `${destino.redirigir}?ir=${destino.ancla}` : destino.redirigir); navegar(); return; }
  actual?.destruir?.();
  actual = null;
  principal.replaceChildren();
  const raiz = h('div', { class: `vista vista-${destino.seccion}` });
  principal.append(raiz);
  const yo = ++turno;
  const montado = destino.montar(raiz);
  const fijar = (vista) => {
    // Si mientras se bajaba el código ya se fue a otra página, esta vista se descarta.
    if (yo !== turno) { vista?.destruir?.(); return; }
    actual = vista && typeof vista.destruir === 'function' ? vista : null;
  };
  if (montado instanceof Promise) {
    montado.then((vista) => { fijar(vista); if (yo === turno) enfocar(raiz, destino); })
      .catch(() => { if (yo === turno) vaciar(raiz, h('p', { class: 'bajada-chica' }, 'No se pudo cargar esta página. Revisá la conexión y recargá.')); });
  } else fijar(montado);
  document.title = destino.titulo ? `${destino.titulo} · Procesando` : 'Procesando · Arquitectura de Computadores (UTN-FRT)';
  document.body.dataset.seccion = destino.seccion;
  if (destino.tramo) document.body.dataset.tramo = destino.tramo; else delete document.body.dataset.tramo;
  document.querySelectorAll('.navegacion a').forEach((a) => {
    const activa = a.dataset.seccion === destino.seccion || (a.dataset.seccion === 'inicio' && ['unidad', 'leccion'].includes(destino.seccion));
    if (activa) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  indice.marcar(destino.actual ?? null);
  indice.cerrar();
  if (!(montado instanceof Promise)) enfocar(raiz, destino);
  pintarPista();
}

function enfocar(raiz, destino) {
  const ancla = destino.ancla && raiz.querySelector(`#${CSS.escape(destino.ancla)}`);
  if (ancla) ancla.scrollIntoView({ block: 'start' });
  else if (!primera) {
    window.scrollTo({ top: 0 });
    const foco = raiz.querySelector('h1') ?? principal;
    foco.setAttribute('tabindex', '-1');
    foco.focus({ preventScroll: true });
  }
  primera = false;
  pintarPista();
}

function pintarAvance() {
  const vistas = LECCIONES.filter((l) => avance.vista(l.clave)).length;
  const porcentaje = (100 * vistas) / LECCIONES.length;
  const barra = document.getElementById('avanceBarra');
  barra.replaceChildren(
    h('span', { class: 'avance-anillo', style: `--p:${porcentaje}`, 'aria-hidden': 'true' }),
    h('span', { class: 'avance-numero' }, `${vistas}/${LECCIONES.length}`), h('span', { class: 'avance-etq' }, ' lecciones'));
  barra.title = `Viste ${vistas} de ${LECCIONES.length} lecciones (se guarda en este navegador)`;
  porcentajeMateria = porcentaje;
  pintarPista();
}

// La pista del borde de la barra: en la portada sigue el scroll (cuánto falta para el final);
// en el resto de las páginas muestra el avance de la materia.
let porcentajeMateria = 0;
function pintarPista() {
  const barra = document.querySelector('.barra');
  const portada = document.body.dataset.seccion === 'inicio';
  const recorrido = document.documentElement.scrollHeight - innerHeight;
  const p = portada ? (recorrido > 0 ? Math.min(100, (100 * scrollY) / recorrido) : 0) : porcentajeMateria;
  barra.classList.toggle('pista-scroll', portada);
  barra.style.setProperty('--avance', `${p}%`);
}
let pistaPendiente = false;
const alMover = () => {
  if (pistaPendiente) return;
  pistaPendiente = true;
  requestAnimationFrame(() => { pistaPendiente = false; pintarPista(); });
};

document.getElementById('botonTema').addEventListener('click', () => {
  const oscuro = document.documentElement.dataset.tema
    ? document.documentElement.dataset.tema === 'oscuro'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  const nuevo = oscuro ? 'claro' : 'oscuro';
  document.documentElement.dataset.tema = nuevo;
  try { localStorage.setItem('procesando-tema', nuevo); } catch { /* sin almacenamiento */ }
});

// Estilo: «Tinta a color, neutro» (data-estilo='color-neutro', el predeterminado) o «Tinta a color» (data-estilo='color').
// Solo cambia cómo se pinta la guía; cada estilo respeta el tema claro u oscuro. El <head> lo pone antes de pintar.
const botonEstilo = document.getElementById('botonEstilo');
const menuEstilo = document.getElementById('menuEstilo');
const abrirEstilos = (abrir) => { menuEstilo.hidden = !abrir; botonEstilo.setAttribute('aria-expanded', String(abrir)); };
const pintarEstilo = () => {
  const actual = document.documentElement.dataset.estilo ?? '';
  menuEstilo.querySelectorAll('[data-valor]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.valor === actual)));
};
botonEstilo.addEventListener('click', () => abrirEstilos(menuEstilo.hidden));
menuEstilo.addEventListener('click', (e) => {
  const opcion = e.target.closest('[data-valor]');
  if (!opcion) return;
  document.documentElement.dataset.estilo = opcion.dataset.valor;
  try { localStorage.setItem('procesando-estilo', opcion.dataset.valor); } catch { /* sin almacenamiento */ }
  pintarEstilo();
  abrirEstilos(false);
  botonEstilo.focus();
});
addEventListener('click', (e) => { if (!menuEstilo.hidden && !e.target.closest('.estilos')) abrirEstilos(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menuEstilo.hidden) { abrirEstilos(false); botonEstilo.focus(); } });
pintarEstilo();

avance.alCambiar(() => { pintarAvance(); indice.refrescar(); });
pintarAvance();
addEventListener('scroll', alMover, { passive: true });
addEventListener('resize', alMover);
window.addEventListener('hashchange', navegar);
navegar();
