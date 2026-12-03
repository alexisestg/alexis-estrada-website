// Public-facing gallery simplification. Does not change the artwork inventory or tiles.
export function cleanGalleryMarkup(html){
 const open=html.match(/<main\b[^>]*\bdata-page="gallery"[^>]*>/);
 if(!open)return html;
 const end=html.indexOf('</main>',open.index);
 if(end<0)throw Error('Gallery main is not closed');
 const a=open.index,b=end+7;
 let gallery=html.slice(a,b).replace(/<form\b[^>]*\bclass="filters"[^>]*>[\s\S]*?<\/form>/g,'').replace(/<details\b[^>]*\bclass="settings"[^>]*>[\s\S]*?<\/details>/g,'');
 let aboveFold=3;
 gallery=gallery.replace(/<article\b[^>]*\bclass="gallery-tile"[\s\S]*?<\/article>/g,
  tile=>aboveFold-->0?tile.replace('loading="lazy"','loading="eager"'):tile);
 return (html.slice(0,a)+gallery+html.slice(b)).replace(/(\/final\.(?:css|js))(?=")/g,'$1?v=galeria-r1');
}
export function cleanGalleryRuntime(source){
 const from="const form=main.querySelector('.filters');if(form){const tiles=";
 const setup="const form=main.querySelector('.filters'),area=main.querySelector('.immersive-grid');if(area){const tiles=";
 const q="],area=main.querySelector('.immersive-grid');let previousWidth=0;";
 const params="const params=loadedURL.searchParams;form.elements.q.value=";
 const done="filter(false);";
 const preload="const tiles=[...next.querySelectorAll('.gallery-tile')].filter(t=>normalize(t.dataset.search).includes(q)&&(!kind||t.dataset.kind===kind));";
 function once(s,a,b){if(s.split(a).length!==2)throw Error('Gallery runtime anchor not unique: '+a);return s.replace(a,()=>b);}
 source=once(source,from,setup);
 source=once(source,q,"];let previousWidth=0;");
 source=once(source,params,"if(form){"+params);
 source=once(source,done,done+"}else{arrange();saveGallery();}");
 return once(source,preload,"const tiles=[...next.querySelectorAll('.gallery-tile')].filter(t=>!next.querySelector('.filters')||(normalize(t.dataset.search).includes(q)&&(!kind||t.dataset.kind===kind)));");
}
export function cleanGalleryStyles(css){
 return css+"\n/* Cuaderno abierto: closer editorial spacing for galleries only. */\n"
  +"main[data-page=gallery]{padding-top:clamp(12px,2vw,24px)}\n"
  +"main[data-page=gallery]>.intro{margin-bottom:14px}\n"
  +"main[data-page=gallery]>.intro>p:first-child{margin:0}\n"
  +"main[data-page=gallery]>.intro>h1{margin:8px 0 0}\n"
  +"main[data-page=gallery]>.return-link{margin-bottom:12px;padding:8px 0}\n"
  +"main[data-home-collection][data-page=gallery]>.intro{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}\n"
  +"main[data-home-collection][data-page=gallery]>.intro>h1{display:block}\n";
}
