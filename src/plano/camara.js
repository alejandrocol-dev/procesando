// Cámara del plano: maneja el viewBox para acercar, alejar, arrastrar y
// encuadrar las piezas de cada paso (con o sin animación).

export function crearCamara(svg, lienzo) {
  let vista = { x: 0, y: 0, w: lienzo.ancho, h: lienzo.alto };
  let animando = 0;
  const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const aspecto = () => {
    const r = svg.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r.width / r.height : lienzo.ancho / lienzo.alto;
  };

  const poner = (v) => {
    vista = v;
    svg.setAttribute('viewBox', `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}`);
    svg.dispatchEvent(new CustomEvent('camara', { detail: escala() }));
  };
  const escala = () => lienzo.ancho / vista.w;

  function ajustar(c) {
    const a = aspecto();
    let { x, y, w, h } = c;
    if (w / h > a) { const nh = w / a; y -= (nh - h) / 2; h = nh; } else { const nw = h * a; x -= (nw - w) / 2; w = nw; }
    const maxW = lienzo.ancho * 1.25;
    if (w > maxW) { const k = maxW / w; x += (w - maxW) / 2; y += (h - h * k) / 2; w = maxW; h *= k; }
    const margen = 120;
    // Si la vista es más grande que el dibujo (un lienzo angosto y alto, como en un celular), el dibujo va centrado;
    // si no, la vista no se aleja más que el margen de los bordes.
    const limitar = (v, largo, total) => (largo >= total + 2 * margen ? (total - largo) / 2 : Math.min(Math.max(v, -margen), total + margen - largo));
    x = limitar(x, w, lienzo.ancho);
    y = limitar(y, h, lienzo.alto);
    return { x, y, w, h };
  }

  function ir(destino, animado = true) {
    animando += 1;
    const turno = animando;
    const desde = { ...vista };
    if (!animado || reducido()) { poner(destino); return; }
    const t0 = performance.now();
    const dur = 520;
    const paso = (ahora) => {
      if (turno !== animando) return;
      const k = Math.min(1, (ahora - t0) / dur);
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      poner({ x: desde.x + (destino.x - desde.x) * e, y: desde.y + (destino.y - desde.y) * e, w: desde.w + (destino.w - desde.w) * e, h: desde.h + (destino.h - desde.h) * e });
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  const todo = (animado = true) => ir(ajustar({ x: -10, y: -6, w: lienzo.ancho + 20, h: lienzo.alto + 12 }), animado);

  function encuadrar(caja, { margen = 70, minimo = 460, animado = true } = {}) {
    if (!caja) { todo(animado); return; }
    let { x, y, w, h } = caja;
    x -= margen; y -= margen; w += margen * 2; h += margen * 2;
    if (w < minimo) { x -= (minimo - w) / 2; w = minimo; }
    if (h < minimo * 0.55) { y -= (minimo * 0.55 - h) / 2; h = minimo * 0.55; }
    ir(ajustar({ x, y, w, h }), animado);
  }

  function zoom(factor, centro) {
    const cx = centro?.x ?? vista.x + vista.w / 2;
    const cy = centro?.y ?? vista.y + vista.h / 2;
    const w = Math.min(Math.max(vista.w / factor, 260), lienzo.ancho * 1.25);
    const k = w / vista.w;
    ir(ajustar({ x: cx - (cx - vista.x) * k, y: cy - (cy - vista.y) * k, w, h: vista.h * k }), false);
  }

  const aLienzo = (e) => {
    const r = svg.getBoundingClientRect();
    return { x: vista.x + ((e.clientX - r.left) / r.width) * vista.w, y: vista.y + ((e.clientY - r.top) / r.height) * vista.h };
  };

  const punteros = new Map();
  let arrastre = null;
  let movio = false;
  svg.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    arrastre = { vista: { ...vista }, punteros: new Map(punteros) };
    movio = false;
  });
  svg.addEventListener('pointermove', (e) => {
    if (!punteros.has(e.pointerId) || !arrastre) return;
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = svg.getBoundingClientRect();
    const ids = [...punteros.keys()];
    if (ids.length === 1) {
      const a = arrastre.punteros.get(ids[0]);
      if (!a) return;
      const dx = e.clientX - a.x;
      const dy = e.clientY - a.y;
      if (!movio && Math.hypot(dx, dy) < 6) return;
      if (!movio) svg.setPointerCapture(e.pointerId);
      movio = true;
      animando += 1;
      poner(ajustar({ ...arrastre.vista, x: arrastre.vista.x - (dx / r.width) * arrastre.vista.w, y: arrastre.vista.y - (dy / r.height) * arrastre.vista.h }));
    } else if (ids.length === 2) {
      const [p, q] = ids.map((id) => punteros.get(id));
      const [p0, q0] = ids.map((id) => arrastre.punteros.get(id));
      if (!p0 || !q0) { arrastre = { vista: { ...vista }, punteros: new Map(punteros) }; return; }
      movio = true;
      animando += 1;
      const k = Math.hypot(p0.x - q0.x, p0.y - q0.y) / Math.max(20, Math.hypot(p.x - q.x, p.y - q.y));
      const w = Math.min(Math.max(arrastre.vista.w * k, 260), lienzo.ancho * 1.25);
      const mx = ((p0.x + q0.x) / 2 - r.left) / r.width;
      const my = ((p0.y + q0.y) / 2 - r.top) / r.height;
      const cx = arrastre.vista.x + mx * arrastre.vista.w;
      const cy = arrastre.vista.y + my * arrastre.vista.h;
      const h = arrastre.vista.h * (w / arrastre.vista.w);
      poner(ajustar({ x: cx - mx * w, y: cy - my * h, w, h }));
    }
  });
  const soltar = (e) => {
    punteros.delete(e.pointerId);
    arrastre = punteros.size ? { vista: { ...vista }, punteros: new Map(punteros) } : null;
  };
  svg.addEventListener('pointerup', soltar);
  svg.addEventListener('pointercancel', soltar);
  svg.addEventListener('click', (e) => { if (movio) { e.stopPropagation(); e.preventDefault(); movio = false; } }, true);
  svg.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, aLienzo(e));
  }, { passive: false });

  let ultimoAspecto = aspecto();
  const observador = new ResizeObserver(() => {
    const a = aspecto();
    if (Math.abs(a - ultimoAspecto) < 0.01) return;
    ultimoAspecto = a;
    poner(ajustar(vista));
  });
  observador.observe(svg);

  return { todo, encuadrar, zoom, escala, destruir: () => observador.disconnect() };
}
