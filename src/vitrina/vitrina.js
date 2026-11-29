// Vitrina de la portada: los gráficos de la guía, uno por vez, moviéndose solos.
// Pasar el puntero por encima no cambia nada. Si alguien toca un control del gráfico, se queda quieto
// en sus manos hasta que pasa un rato sin tocarlo.

import { h, icono, ICONOS, reducido } from '../nucleo/dom.js';
import { unidad, tramoDe } from '../temario/temario.js';
import { DEMOS } from './demos.js';

const QUIETO = 7000;
const CONTROLES = 'button, a, input, select, textarea, [role="button"], [data-control]';
const TEXTO_MODO = { vivo: 'En vivo', tuyo: 'En pausa mientras lo usás', pausada: 'En pausa' };
const dos = (n) => String(n).padStart(2, '0');

export function vitrina(demos = DEMOS) {
  let actual = 0;
  let progreso = 0;
  let pausada = reducido();
  let ultimoToque = -Infinity;
  let enPantalla = false;
  let cuadro = 0;
  let anterior = null;
  let proximoLatido = 0;
  let modoPintado = null;
  const capas = new Map();

  const tp = h('span', { class: 'vitrina-tp' });
  const modo = h('span', { class: 'vitrina-modo' });
  const pausa = h('button', { type: 'button', class: 'vitrina-icono', onclick: () => { pausada = !pausada; ultimoToque = -Infinity; refrescarModo(); } });
  const titulo = h('p', { class: 'vitrina-titulo' });
  const pista = h('p', { class: 'vitrina-pista' });
  const pantalla = h('div', { class: 'vitrina-pantalla' });
  const segmentos = demos.map((d, i) => h('button', {
    type: 'button', class: 'vitrina-segmento', dataset: { tramo: tramoDe(d.tp).id }, title: `TP ${d.tp} · ${d.titulo}`, 'aria-label': `Gráfico ${i + 1} de ${demos.length}: ${d.titulo}`, onclick: () => ir(i),
  }, h('span', { class: 'vitrina-barra' }), h('span', { class: 'vitrina-segmento-tp', 'aria-hidden': 'true' }, dos(d.tp))));
  const contador = h('span', { class: 'vitrina-contador', 'aria-hidden': 'true' });
  const cta = h('a', { class: 'vitrina-cta' });
  const raiz = h('section', { class: 'vitrina', 'aria-roledescription': 'carrusel', 'aria-label': 'Los gráficos de la guía, en vivo' },
    h('div', { class: 'vitrina-segmentos' }, segmentos),
    h('div', { class: 'vitrina-cabeza' }, tp, h('span', { class: 'vitrina-estado' }, h('span', { class: 'vitrina-led', 'aria-hidden': 'true' }), modo), pausa),
    titulo, pista, pantalla,
    h('div', { class: 'vitrina-pie' },
      h('button', { type: 'button', class: 'vitrina-icono', 'aria-label': 'Gráfico anterior', onclick: () => ir(actual - 1) }, icono(ICONOS.izquierda)),
      contador,
      h('button', { type: 'button', class: 'vitrina-icono', 'aria-label': 'Gráfico siguiente', onclick: () => ir(actual + 1) }, icono(ICONOS.derecha)),
      cta));

  function ir(i) {
    const k = (i + demos.length) % demos.length;
    const d = demos[k];
    if (!capas.has(k)) {
      const demo = d.crear();
      const capa = h('div', { class: 'vitrina-capa', dataset: { tramo: tramoDe(d.tp).id }, role: 'group', 'aria-roledescription': 'gráfico', 'aria-label': `${k + 1} de ${demos.length}: ${d.titulo}` }, demo.el);
      pantalla.append(capa);
      capas.set(k, { demo, capa });
    }
    capas.forEach(({ capa }, j) => { capa.classList.toggle('activa', j === k); capa.inert = j !== k; });
    actual = k;
    raiz.dataset.tramo = tramoDe(d.tp).id;
    progreso = 0;
    capas.get(k).demo.reiniciar();
    proximoLatido = performance.now() + d.latido;
    tp.textContent = `TP ${dos(d.tp)} · ${unidad(d.tp).corto}`;
    titulo.textContent = d.titulo;
    pista.textContent = d.pista;
    pista.title = d.pista;
    cta.href = d.href;
    cta.replaceChildren(d.cta ?? 'Ir a la lección', h('span', { 'aria-hidden': 'true' }, '→'));
    contador.textContent = `${dos(k + 1)} / ${dos(demos.length)}`;
    segmentos.forEach((b, j) => {
      b.classList.toggle('actual', j === k);
      b.style.setProperty('--p', j < k ? 1 : 0);
      if (j === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    modoPintado = null;
    refrescarModo();
  }

  // Con el foco de teclado adentro del gráfico, también cuenta como que lo están usando.
  const conFoco = () => pantalla.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
  function modoActual(ahora) {
    if (pausada) return 'pausada';
    if (ahora - ultimoToque < QUIETO || conFoco()) return 'tuyo';
    return 'vivo';
  }

  function refrescarModo(ahora = performance.now()) {
    const m = modoActual(ahora);
    if (m === modoPintado) return m;
    modoPintado = m;
    raiz.dataset.modo = m;
    modo.textContent = TEXTO_MODO[m];
    pausa.setAttribute('aria-label', pausada ? 'Reanudar la vitrina' : 'Pausar la vitrina');
    pausa.replaceChildren(icono(pausada ? ICONOS.reproducir : ICONOS.pausa));
    // Mientras se mueve sola no se anuncia cada cambio; cuando la usan, sí.
    pantalla.querySelectorAll('.demo-estado').forEach((e) => e.setAttribute('aria-live', m === 'tuyo' || m === 'pausada' ? 'polite' : 'off'));
    return m;
  }

  function latir(ahora) {
    cuadro = 0;
    if (!raiz.isConnected) { limpiar(); return; }
    const dt = anterior === null ? 0 : Math.min(ahora - anterior, 120);
    anterior = ahora;
    const m = refrescarModo(ahora);
    const d = demos[actual];
    if (m === 'vivo') {
      if (ahora >= proximoLatido) { capas.get(actual).demo.latir(); proximoLatido = ahora + d.latido; }
      progreso += dt / d.duracion;
      if (progreso >= 1) ir(actual + 1);
    } else proximoLatido = Math.max(proximoLatido, ahora + d.latido);
    segmentos[actual].style.setProperty('--p', Math.min(1, progreso).toFixed(4));
    cuadro = pedir(latir);
  }

  // En pantallas táctiles o equipos modestos el reloj late 10 veces por segundo en vez de a cada cuadro
  // (60 a 120 en un celular): la barra se completa igual de suave con una transición de CSS y la batería lo agradece.
  const lento = () => matchMedia('(pointer: coarse)').matches || 'liviano' in document.documentElement.dataset;
  let conTiempo = false;
  const pedir = (fn) => (conTiempo ? setTimeout(() => fn(performance.now()), 100) : requestAnimationFrame(fn));
  function arrancar() {
    if (cuadro || !enPantalla || document.hidden) return;
    anterior = null;
    conTiempo = lento();
    raiz.classList.toggle('a-pasos', conTiempo);
    cuadro = pedir(latir);
  }
  function detener() { if (conTiempo) clearTimeout(cuadro); else cancelAnimationFrame(cuadro); cuadro = 0; }
  const alCambiarVisibilidad = () => { if (!raiz.isConnected) limpiar(); else if (document.hidden) detener(); else arrancar(); };
  // Solo se mueve cuando se ve: fuera de pantalla o en otra pestaña, se detiene.
  const observador = new IntersectionObserver(([e]) => {
    if (!raiz.isConnected) { limpiar(); return; }
    enPantalla = e.isIntersecting;
    if (enPantalla) arrancar(); else detener();
  }, { threshold: 0.25 });
  function limpiar() { detener(); observador.disconnect(); document.removeEventListener('visibilitychange', alCambiarVisibilidad); }

  // Solo cuenta tocar un control (botón, celda, fila): un clic en el fondo del gráfico no lo detiene.
  const tocar = (e) => {
    if (e.type === 'pointerdown' && !e.target.closest?.(CONTROLES)) return;
    ultimoToque = performance.now();
    refrescarModo();
  };
  ['pointerdown', 'keydown', 'input'].forEach((tipo) => pantalla.addEventListener(tipo, tocar, { passive: true }));
  pantalla.addEventListener('focusin', () => refrescarModo());
  pantalla.addEventListener('focusout', () => setTimeout(() => refrescarModo()));
  document.addEventListener('visibilitychange', alCambiarVisibilidad);
  observador.observe(raiz);

  ir(0);
  return raiz;
}
