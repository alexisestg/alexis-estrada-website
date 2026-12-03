import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {cleanGalleryMarkup,cleanGalleryRuntime,cleanGalleryStyles} from './gallery-clean.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src=path.join(root,'cuaderno-publico'),dest=path.join(root,'_site');
const base=new URL((process.env.SITE_URL || 'https://alexisestg.github.io/alexis-estrada-website/').replace(/\/$/,'')+'/');
const prefix=base.pathname.replace(/\/$/,'');
if(!/^https?:$/.test(base.protocol)||!/^([/][a-zA-Z0-9_-]+)*$/.test(prefix))throw Error('Invalid Pages base');
const roots='assets/|obra/|archivo/|coleccion/|proyectos/|sobre-mi/|cv/|contacto/|piloto/|index\\.html|404\\.html|final\\.(?:css|js)|cinema\\.(?:css|js)|group-viewer\\.js|robots\\.txt';
const refs=new RegExp('(?<=[\\s"\x27(,])/(?=(?:'+roots+'))','g');
const valid=/^(?:(?:index|404)\.html|robots\.txt|final\.(?:css|js)|cinema\.(?:css|js)|group-viewer\.js|assets\/favicon\.svg|assets\/(?:web|catalog)\/[\w.-]+\.jpg|(?:obra|archivo|coleccion|proyectos|sobre-mi|cv|contacto|piloto)\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.html)$/i;
async function files(dir,sub=''){
 const out=[];
 for(const e of await fs.readdir(path.join(dir,sub),{withFileTypes:true})){
  const rel=sub+e.name;
  if(e.isDirectory())out.push(...await files(dir,rel+'/'));
  else {if(!e.isFile()||!valid.test(rel))throw Error('Unexpected file: '+rel);out.push(rel)}
 }
 return out;
}
const set=new Set(await files(src));
for(const f of ['index.html','404.html','obra/azteconas/index.html','proyectos/las-cosas/index.html','final.js','final.css','cinema.js','group-viewer.js','assets/web/obra-a44-2400.jpg','assets/web/obra-a44-detail-2351.jpg'])if(!set.has(f))throw Error('Missing '+f);
const rew=(s)=>s.replace(refs,prefix+'/');
const canonical=(f)=>new URL(f==='index.html'?'':f.replace(/\/index\.html$/,'/'),base).href;
const unsafe=/__editor|local-editor|assets\/raw|originals-private|127\.0\.0\.1|[A-Z]:\\\\Users\\\\|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|github_pat_|href=["']tel:/i;
const audit=process.argv.includes('--audit');
if(dest!==path.join(root,'_site')||path.dirname(dest)!==root)throw Error('Unsafe output directory');
if(!audit){
 const old=await fs.lstat(dest).catch(e=>{if(e.code!=='ENOENT')throw e;return null});
 if(old&&!old.isDirectory())throw Error('Unsafe existing Pages output');
 if(old)await fs.rm(dest,{recursive:true});
}else{
 const stack=[''];let total=0;
 while(stack.length){
  const dir=stack.pop();
  for(const entry of await fs.readdir(path.join(dest,dir),{withFileTypes:true})){
   const f=dir+entry.name;
   if(entry.isDirectory())stack.push(f+'/');
   else if(!entry.isFile()||(f!=='.nojekyll'&&!set.has(f)))throw Error('Unexpected build output: '+f);
   else total++;
  }
 }
 if(total!==set.size+1)throw Error('Unexpected build output count');
}
let count=0,bytes=0,max=0,missing=new Set();
for(const f of [...set].sort()){
 const file=path.join(audit?dest:src,f),out=path.join(dest,f);
 let b=await fs.readFile(file);
 if(/\.(html|css|js)$/.test(f)){
  let s=b.toString('utf8');
  if(unsafe.test(s))throw Error('Unsafe content: '+f);
  if(!audit){
   if(f.endsWith('.html'))s=cleanGalleryMarkup(s);
   if(f==='final.js')s=cleanGalleryRuntime(s);
   if(f==='final.css')s=cleanGalleryStyles(s);
   s=rew(s);
   if(f.endsWith('.html')&&!/location\.replace\(/.test(s)){
    s=s.replace(/<link\s+rel="canonical"[^>]*>/g,'');
    s=s.replace('</head>', '<link rel="canonical" href="'+canonical(f)+'"></head>');
    s=s.replace(/(<meta property="og:image" content=")(\/[^"]+)"/g,(_,p,u)=>p+new URL(u,base).href+'"');
   }
   if(f==='final.js')s=s.replace('.includes(url.pathname);}',".includes(url.pathname.replace(/\\/$/,'/index.html'));}");
   b=Buffer.from(s);
  }
  if(f.endsWith('.html')){
   const a=[...s.matchAll(/(?:href|src|data-src|data-full|data-thumb)="([^"]+)"/g)].map(m=>m[1]);
   for(const m of s.matchAll(/srcset="([^"]+)"/g))for(const t of m[1].split(','))a.push(t.trim().split(/\s+/)[0]);
   for(const m of s.matchAll(/"(?:src|full|thumb)"\s*:\s*"([^"]+)"/g))a.push(m[1]);
   for(const u of a){
    if(!u||u[0]==='#')continue;
    const link=new URL(u.replaceAll('&amp;','&'),new URL(f,base));
    if(link.origin!==base.origin)continue;
    if(!link.pathname.startsWith(base.pathname))throw Error('Link escaped Pages prefix in '+f+': '+u);
    const target=decodeURIComponent(link.pathname.slice(base.pathname.length)).replace(/\/$/,'/index.html')||'index.html';
    if(!set.has(target))missing.add(f+' -> '+target);
   }
  }
 }
 bytes+=b.length; max=Math.max(max,b.length);count++;
 if(!audit){await fs.mkdir(path.dirname(out),{recursive:true});await fs.writeFile(out,b);}
}
if(missing.size)throw Error('Missing links ('+missing.size+'): '+[...missing].slice(0,25).join('; '));
if(bytes>1e9||max>50*1024**2)throw Error('Artifact exceeds publishing limits');
const az=await fs.readFile(path.join(dest,'obra/azteconas/index.html'),'utf8');
if((az.match(/"id":"a44-view-/g)||[]).length!==2||!az.includes(prefix+'/assets/web/obra-a44-detail-2351.jpg'))throw Error('Azteconas audit');
if(audit){await fs.access(path.join(dest,'.nojekyll'))}else{await fs.writeFile(path.join(dest,'.nojekyll'),'')};
console.log(JSON.stringify({count,bytes,max,base:base.href,mode:audit?'audit':'build'}));
