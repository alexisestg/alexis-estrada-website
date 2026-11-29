/* Universal local cinema viewer. No artwork data or originals are modified. */
(function () {
  'use strict';
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  function fit(w, h, vw, vh) {
    const ratio = Math.min(Math.max(1, vw - 32) / Math.max(1, w), Math.max(1, vh - 32) / Math.max(1, h));
    return {width:w * ratio, height:h * ratio, ratio};
  }
  function bounds(width, height, zoom, vw, vh) {
    return {x:Math.max(0, (width * zoom - vw) / 2), y:Math.max(0, (height * zoom - vh) / 2)};
  }
  function anchoredZoom(old, next, pan, anchor) { return anchor - (anchor - pan) * next / old; }
  function outsideImage(point, rect) { return point.x < rect.left || point.x > rect.right || point.y < rect.top || point.y > rect.bottom; }
  function mayDismiss(start, end, rect) { return Boolean(start && !start.moved && start.outside && start.id === end.id && Math.hypot(end.x-start.x,end.y-start.y) <= 8 && outsideImage(end,rect)); }
  if (typeof module !== 'undefined') module.exports = {clamp, fit, bounds, anchoredZoom, outsideImage, mayDismiss};
  if (typeof document === 'undefined') return;
  if (document.documentElement.dataset.cinemaInstalled) return;
  document.documentElement.dataset.cinemaInstalled = 'true';
  const dialog = document.querySelector('dialog');
  if (!dialog) return;
  dialog.classList.add('cinema');
  dialog.setAttribute('aria-label', 'Modo cine');
  dialog.innerHTML = '<div class="cinema-top"><div class="viewer-controls"><button type="button" data-cinema-minus aria-label="Reducir imagen">−</button><button type="button" data-cinema-reset aria-label="Restablecer imagen al tamaño ajustado" title="Restablecer (0)"><output data-cinema-scale aria-live="off">100 %</output></button><button type="button" data-cinema-plus data-zoom aria-label="Ampliar imagen">+</button><button type="button" data-cinema-close data-close aria-label="Cerrar visor" title="Cerrar (Esc)"><span aria-hidden="true">&#215;</span></button></div></div><div class="viewer-stage" tabindex="0" aria-label="Fotografía: arrastra para desplazarte, usa más y menos para ampliar"><img alt="" draggable="false"></div><div class="cinema-bottom"><p data-viewer-caption></p><p data-cinema-status role="status" aria-live="polite"></p><button type="button" data-cinema-retry hidden>Reintentar alta resolución</button><p class="cinema-help">Arrastra para explorar · + / − ampliar · 0 restablecer · Esc cerrar</p></div>';
  const stage = dialog.querySelector('.viewer-stage'), picture = stage.querySelector('img');
  const closeButton = dialog.querySelector('[data-cinema-close]'), caption = dialog.querySelector('[data-viewer-caption]');
  const status = dialog.querySelector('[data-cinema-status]'), retry = dialog.querySelector('[data-cinema-retry]');
  const plus = dialog.querySelector('[data-cinema-plus]'), minus = dialog.querySelector('[data-cinema-minus]');
  const scale = dialog.querySelector('[data-cinema-scale]');
  let token = 0, opener = null, sourceURL = '', zoom = 1, panX = 0, panY = 0, naturalWidth = 1, naturalHeight = 1;
  let fitted = {width:1,height:1,ratio:1}, maxZoom = 6, saved = null, gesture = null;
  const pointers = new Map(), dismissPointers = new Set();
  let dismissStart = null, dismissClick = false;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function render() {
    if (!dialog.open) return;
    const box = stage.getBoundingClientRect();
    fitted = fit(naturalWidth, naturalHeight, box.width, box.height);
    maxZoom = Math.min(12, Math.max(6, 1 / fitted.ratio));
    zoom = clamp(zoom, 1, maxZoom);
    const limit = bounds(fitted.width, fitted.height, zoom, box.width, box.height);
    panX = clamp(panX, -limit.x, limit.x); panY = clamp(panY, -limit.y, limit.y);
    picture.style.width = fitted.width + 'px'; picture.style.height = fitted.height + 'px';
    picture.style.transform = `translate(-50%, -50%) translate(${panX}px, ${panY}px) scale(${zoom})`;
    scale.textContent = Math.round(zoom * 100) + ' %';
    minus.disabled = zoom <= 1; plus.disabled = zoom >= maxZoom;
    stage.classList.toggle('is-zoomed', zoom > 1);
    stage.dataset.zoom = String(zoom); stage.dataset.panX = String(panX); stage.dataset.panY = String(panY);
  }
  function changeZoom(value, anchor = {x:0,y:0}) {
    const next = clamp(value, 1, maxZoom);
    panX = anchoredZoom(zoom, next, panX, anchor.x); panY = anchoredZoom(zoom, next, panY, anchor.y);
    zoom = next; render();
  }
  function reset() { zoom = 1; panX = panY = 0; render(); }
  async function loadHighResolution() {
    const request = ++token; retry.hidden = true;
    status.textContent = 'Cargando alta resolución…'; dialog.setAttribute('aria-busy', 'true');
    const probe = new Image(); probe.decoding = 'async'; probe.src = sourceURL;
    try {
      await probe.decode();
      if (request !== token || !dialog.open) return;
      if (!probe.naturalWidth) throw Error('Empty image');
      picture.src = sourceURL; naturalWidth = probe.naturalWidth; naturalHeight = probe.naturalHeight;
      render(); status.textContent = 'Alta resolución lista.';
    } catch {
      if (request !== token || !dialog.open) return;
      status.textContent = 'No se pudo cargar la alta resolución. Se conserva la fotografía disponible.'; retry.hidden = false;
    } finally { if (request === token) dialog.removeAttribute('aria-busy'); }
  }
  function open(link) {
    if (dialog.open || link.getAttribute('aria-disabled') === 'true') return;
    const source = link.querySelector('img');
    if (!source || !source.complete || !source.naturalWidth) return;
    opener = link; sourceURL = link.href; naturalWidth = source.naturalWidth; naturalHeight = source.naturalHeight;
    picture.src = source.currentSrc || source.src; picture.alt = source.alt || 'Fotografía de la obra';
    caption.textContent = source.alt || document.querySelector('h1')?.textContent || '';
    saved = {x:scrollX,y:scrollY,overflow:document.documentElement.style.overflow,gutter:document.documentElement.style.scrollbarGutter};
    document.documentElement.style.scrollbarGutter = 'stable'; document.documentElement.style.overflow = 'hidden';
    document.documentElement.classList.add('cinema-open');
    dialog.classList.toggle('reduced-motion', motion.matches || document.documentElement.classList.contains('calm'));
    dialog.showModal(); reset(); closeButton.focus({preventScroll:true});
    void loadHighResolution();
  }
  function close() { if (dialog.open) dialog.close(); }
  document.addEventListener('click', event => {
    const link = event.target.closest?.('.main-photo');
    if (event.defaultPrevented || !link || !link.closest('main') || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault(); open(link);
  });
  closeButton.addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  // The image is pointer-transparent: use its transformed rectangle, not event.target.
  // Track the entire gesture so a pan out-and-back or a pinch never dismisses.
  dialog.addEventListener('pointerdown', event => {
    dismissClick = false;
    dismissPointers.add(event.pointerId);
    const point = {id:event.pointerId,x:event.clientX,y:event.clientY};
    const blank = event.target === dialog || event.target === stage || event.target.matches?.('.cinema-top,.cinema-bottom,.viewer-controls');
    if (dismissPointers.size !== 1 || event.button !== 0 || !blank) dismissStart = null;
    else dismissStart = {...point,outside:outsideImage(point,picture.getBoundingClientRect()),moved:false};
  }, true);
  dialog.addEventListener('pointermove', event => {
    if (dismissStart && Math.hypot(event.clientX-dismissStart.x,event.clientY-dismissStart.y)>8) dismissStart.moved=true;
  }, true);
  dialog.addEventListener('pointerup', event => {
    dismissClick = dismissPointers.size === 1 && mayDismiss(dismissStart,{id:event.pointerId,x:event.clientX,y:event.clientY},picture.getBoundingClientRect());
    dismissPointers.delete(event.pointerId); dismissStart=null;
  }, true);
  dialog.addEventListener('pointercancel', event => {dismissPointers.delete(event.pointerId);dismissStart=null;dismissClick=false;}, true);
  dialog.addEventListener('click', event => {
    if (dismissClick && event.detail > 0) { dismissClick=false;event.preventDefault();event.stopPropagation();close(); }
  }, true);
  dialog.addEventListener('close', () => {
    token++; pointers.clear(); dismissPointers.clear(); dismissStart=null; dismissClick=false; gesture = null; picture.removeAttribute('src'); dialog.removeAttribute('aria-busy');
    document.documentElement.classList.remove('cinema-open');
    if (saved) {
      document.documentElement.style.overflow = saved.overflow; document.documentElement.style.scrollbarGutter = saved.gutter;
      scrollTo({left:saved.x,top:saved.y,behavior:'instant'});
      if (opener?.isConnected) opener.focus({preventScroll:true});
    }
    saved = null;
  });
  plus.addEventListener('click', () => changeZoom(zoom * 1.4)); minus.addEventListener('click', () => changeZoom(zoom / 1.4));
  dialog.querySelector('[data-cinema-reset]').addEventListener('click', reset); retry.addEventListener('click', loadHighResolution);
  dialog.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    let handled = true;
    if (event.key === '+' || event.key === '=') changeZoom(zoom * 1.25);
    else if (event.key === '-') changeZoom(zoom / 1.25);
    else if (event.key === '0' || event.key === 'Home') reset();
    else if (event.key === 'ArrowLeft') { panX += 80; render(); }
    else if (event.key === 'ArrowRight') { panX -= 80; render(); }
    else if (event.key === 'ArrowUp') { panY += 80; render(); }
    else if (event.key === 'ArrowDown') { panY -= 80; render(); }
    else if (event.key === 'Escape') close();
    else handled = false;
    if (handled) { event.preventDefault(); event.stopPropagation(); }
  });
  stage.addEventListener('wheel', event => {
    event.preventDefault(); const box = stage.getBoundingClientRect();
    changeZoom(zoom * Math.exp(-event.deltaY * .002), {x:event.clientX-box.left-box.width/2,y:event.clientY-box.top-box.height/2});
  }, {passive:false});
  stage.addEventListener('dblclick', event => {
    const box = stage.getBoundingClientRect();
    if (zoom > 1) reset(); else changeZoom(2, {x:event.clientX-box.left-box.width/2,y:event.clientY-box.top-box.height/2});
  });
  function startGesture() {
    const points = [...pointers.values()];
    if (points.length >= 2) {
      const a = points[0], b = points[1]; const box = stage.getBoundingClientRect();
      gesture = {kind:'pinch',distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),zoom,x:panX,y:panY,cx:(a.x+b.x)/2-box.left-box.width/2,cy:(a.y+b.y)/2-box.top-box.height/2};
    } else if (points.length) gesture = {kind:'pan',start:points[0],x:panX,y:panY};
    else gesture = null;
  }
  stage.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault(); pointers.set(event.pointerId,{x:event.clientX,y:event.clientY}); stage.setPointerCapture(event.pointerId); startGesture();
  });
  stage.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    event.preventDefault(); pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if (gesture.kind === 'pinch' && pointers.size >= 2) {
      const [a,b] = [...pointers.values()], box = stage.getBoundingClientRect();
      const next = clamp(gesture.zoom*Math.hypot(a.x-b.x,a.y-b.y)/gesture.distance,1,maxZoom), cx=(a.x+b.x)/2-box.left-box.width/2, cy=(a.y+b.y)/2-box.top-box.height/2;
      panX = cx-(gesture.cx-gesture.x)*next/gesture.zoom; panY = cy-(gesture.cy-gesture.y)*next/gesture.zoom; zoom=next;
    } else if (gesture.kind === 'pan') { panX = gesture.x+event.clientX-gesture.start.x; panY = gesture.y+event.clientY-gesture.start.y; }
    render();
  });
  function endPointer(event) { pointers.delete(event.pointerId); startGesture(); }
  stage.addEventListener('pointerup', endPointer); stage.addEventListener('pointercancel', endPointer); stage.addEventListener('lostpointercapture', endPointer);
  new ResizeObserver(() => { if(dialog.open) render(); }).observe(stage);
  motion.addEventListener('change', () => dialog.classList.toggle('reduced-motion',motion.matches||document.documentElement.classList.contains('calm')));
  window.addEventListener('popstate', close);
})();
