/* Local pilot only. Newly added file: revert by removing this module and its stylesheet. */
(function (root) {
  'use strict';
  const PAGE = 12;
  const clamp = (index, length) => Math.max(0, Math.min(length - 1, index));
  const pageFor = index => Math.floor(index / PAGE);
  const selected = (photos, search) => Math.max(0, photos.findIndex(p => p.id === new URLSearchParams(search).get('foto')));
  const api = {clamp, pageFor, selected};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;
  if (root.__groupViewerInstalled) return;
  root.__groupViewerInstalled = true;
  const states = new WeakMap();
  let active = null;
  function init() {
    const main = document.querySelector('main[data-group-viewer][data-page="detail"]');
    if (active && active.main !== main) { active.token++; active.abort.abort(); active = null; }
    if (!main || states.has(main)) return;
    const source = main.querySelector('script[type="application/json"][data-group-photos]');
    let photos;
    try { photos = JSON.parse(source.textContent); } catch { return; }
    if (!Array.isArray(photos) || !photos.length || photos.some(p => !p.id || !p.src || !p.thumb)) return;
    const image = main.querySelector('.main-photo .detail-image');
    const link = main.querySelector('.main-photo');
    const thumbs = main.querySelector('[data-group-thumbs]');
    const counter = main.querySelector('[data-group-counter]');
    if (!image || !link || !thumbs || !counter) return;
    const abort = new AbortController(), opts = {signal: abort.signal};
    const s = {main, token:0, abort, index:0, intent:0, page:0};
    states.set(main,s); active=s;
    const preparedIndex=photos.findIndex(p=>p.id===main.dataset.preparedPhoto);if(preparedIndex>=0){s.index=s.intent=preparedIndex;s.page=pageFor(preparedIndex);}s.initialPending=preparedIndex<0&&selected(photos,location.search)!==0;
    if(s.initialPending){image.style.visibility='hidden';link.setAttribute('aria-disabled','true');}
    link.addEventListener('click',e=>{if(s.initialPending){e.preventDefault();e.stopImmediatePropagation();}},{...opts,capture:true});
    const status = document.createElement('p');
    status.className='group-photo-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    thumbs.before(status);
    const prev=main.querySelector('[data-group-prev]'),next=main.querySelector('[data-group-next]');
    counter.setAttribute('aria-live','polite');
    function controls() {
      if(prev)prev.disabled=s.intent<=0;
      if(next)next.disabled=s.intent>=photos.length-1;
      counter.textContent=s.initialPending?'Cargando…':(s.index+1)+' / '+photos.length;
      thumbs.querySelectorAll('[data-photo-index]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.photoIndex===s.index)));
    }
    function render() {
      const focused=thumbs.contains(document.activeElement)?document.activeElement.dataset.photoIndex:null;
      thumbs.replaceChildren();
      const grid=document.createElement('div');grid.className='group-photo-grid';
      for(let i=s.page*PAGE;i<Math.min(photos.length,(s.page+1)*PAGE);i++){
        const p=photos[i],b=document.createElement('button'),img=document.createElement('img');
        b.type='button';b.className='group-photo-choice';b.dataset.photoIndex=String(i);
        b.setAttribute('aria-label','Ver fotografía '+(i+1)+' · '+p.label);
        b.setAttribute('aria-pressed',String(i===s.index));
        img.src=p.thumb;img.alt='';img.loading='lazy';img.decoding='async';img.width=p.width||80;img.height=p.height||80;
        b.append(img);b.addEventListener('click',()=>show(i),opts);grid.append(b);
      }
      thumbs.append(grid);
      if(photos.length>PAGE){
        const pager=document.createElement('div');pager.className='group-photo-pages';
        for(const [delta,label] of [[-1,'Miniaturas anteriores'],[1,'Más miniaturas']]){
          const b=document.createElement('button');b.type='button';b.textContent=label;
          b.disabled=delta<0?s.page===0:(s.page+1)*PAGE>=photos.length;
          b.addEventListener('click',()=>{s.page+=delta;render();thumbs.querySelector('.group-photo-choice')?.focus({preventScroll:true});},opts);pager.append(b);
        }
        thumbs.append(pager);
      }
      if(focused!==null)(thumbs.querySelector('[data-photo-index="'+focused+'"]')||thumbs.querySelector('[aria-pressed="true"]')||thumbs.querySelector('.group-photo-choice'))?.focus({preventScroll:true});
    }
    async function show(index, write=true) {
      index=clamp(index,photos.length);s.intent=index;const token=++s.token,p=photos[index];
      controls();status.textContent='Cargando fotografía…';link.setAttribute('aria-busy','true');
      try{
        const ready=new Image();ready.decoding='async';ready.src=p.src;
        if(ready.decode)await ready.decode();
        else await new Promise((resolve,reject)=>{if(ready.complete)return ready.naturalWidth?resolve():reject(Error('image'));ready.onload=resolve;ready.onerror=reject;});
        if(token!==s.token||!main.isConnected||active!==s)return;
        if(!ready.naturalWidth)throw Error('image');
        image.removeAttribute('srcset');image.removeAttribute('sizes');
        image.src=p.src;image.alt='Fotografía '+(index+1)+' · '+p.label;
        image.width=ready.naturalWidth;image.height=ready.naturalHeight;
        image.style.setProperty('--art-ratio',String(image.width/image.height));image.style.aspectRatio=image.width+' / '+image.height;image.dataset.currentOriginal=String(index===0);
        image.style.viewTransitionName='none';link.href=p.full||p.src;
        s.initialPending=false;document.documentElement.classList.remove('opening-specific-view');image.style.visibility='';link.removeAttribute('aria-disabled');
        s.index=index;s.page=pageFor(index);status.textContent='';render();controls();
        if(write){const url=new URL(location.href);url.searchParams.set('foto',p.id);history.replaceState(history.state,'',url);}
      }catch{
        if(token!==s.token||!main.isConnected||active!==s)return;
        s.initialPending=false;document.documentElement.classList.remove('opening-specific-view');image.style.visibility='';link.removeAttribute('aria-disabled');
        s.intent=s.index;controls();status.textContent='No se pudo cargar esta fotografía. Se conserva la anterior; puedes reintentar o elegir otra.';
      }finally{if(token===s.token&&main.isConnected)link.removeAttribute('aria-busy');}
    }
    prev?.addEventListener('click',()=>show(s.intent-1),opts);
    next?.addEventListener('click',()=>show(s.intent+1),opts);
    document.addEventListener('keydown',e=>{
      if(active!==s||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable="true"]'))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(s.intent+(e.key==='ArrowLeft'?-1:1));}
    },opts);
    let touch=null,swiped=false;
    link.addEventListener('touchstart',e=>{touch=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;swiped=false;},{...opts,passive:true});
    link.addEventListener('touchend',e=>{if(!touch||!e.changedTouches.length)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){e.preventDefault();swiped=true;show(s.intent+(dx<0?1:-1));}},{...opts,passive:false});
    link.addEventListener('click',e=>{if(swiped){e.preventDefault();e.stopImmediatePropagation();swiped=false;}},{...opts,capture:true});
    render();controls();const initialIndex=selected(photos,location.search);if(initialIndex!==0&&preparedIndex<0)show(initialIndex,false);else document.documentElement.classList.remove('opening-specific-view');
  }
  const start=()=>{init();new MutationObserver(init).observe(document.body,{childList:true,subtree:true});};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(typeof window==='undefined'?globalThis:window);
