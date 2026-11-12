import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function mergeSelection(current, exported, approval, images, projects){
 if(exported.schema!=='art-selected-works-v1'||approval.publicationApproved!==true||!Array.isArray(approval.works))throw Error('Require selected-work export and explicit publication approval manifest');
 const result=structuredClone(current), seen=new Set();
 for(const item of approval.works){
  if(seen.has(item.id)||!/^A\d{2}$/.test(item.id)||!Array.isArray(item.images)||!item.images.length)throw Error('Invalid/duplicate approved work');seen.add(item.id);
  const work=exported.works.find(w=>w.selection_id===item.selection_id);if(!work)throw Error('Selection missing');
  if(work.requires_identity_review&&!item.identityReviewed)throw Error('Identity review required');
  for(const img of item.images)if(!work.image_ids.includes(img.image_id)||!images[img.file]||!img.alt)throw Error('Unapproved or unavailable web image');
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug))throw Error('Invalid slug');
  const technical=exported.technical_records[work.technical_record_id]||{}, dims=technical.dimensions_cm||{};
  const projectIds=item.projectIds||[];if(projectIds.some(id=>!projects.some(p=>p.id===id)))throw Error('Unknown public series');
  const previous=result.find(w=>w.id===item.id), entry={...previous,id:item.id,slug:item.slug,title:technical.title||null,year:technical.year||null,technique:technical.technique_materials||null,dimensions:['height','width','depth'].map(k=>dims[k]).filter(Boolean).join(' × ')||null,description:technical.description||null,additional:technical.additional||null,projectIds,image:{file:item.images[0].file,alt:item.images[0].alt},additionalImages:item.images.slice(1).map(i=>({file:i.file,alt:i.alt})),visible:true,placement:previous?.placement||'main',order:previous?.order??result.length+1};
  if(entry.dimensions)entry.dimensions+=' cm';
  if(previous)result[result.indexOf(previous)]=entry;else result.push(entry);
 }
 if(new Set(result.map(w=>w.slug)).size!==result.length)throw Error('Duplicate slug');
 return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [source,manifest,...flags]=process.argv.slice(2);if(!source||!manifest)throw Error('Usage: node scripts/import-selection.mjs export.json approval.json [--apply]');
 const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
 const current=await read(path.join(root,'data/works.json')), data=await read(source), approval=await read(manifest), images=await read(path.join(root,'data/images.json')), site=await read(path.join(root,'data/site.json'));
 const merged=mergeSelection(current,data,approval,images,site.projects);
 await fs.mkdir(path.join(root,'sources'),{recursive:true});
 await fs.writeFile(path.join(root,'sources/import-preview.json'),JSON.stringify(merged,null,2)+'\n');
 if(flags.includes('--apply')){
  await fs.writeFile(path.join(root,'sources/works-before-import-'+Date.now()+'.json'),JSON.stringify(current,null,2)+'\n');
  await fs.writeFile(path.join(root,'data/works.json'),JSON.stringify(merged,null,2)+'\n');
 }
 console.log(flags.includes('--apply')?'Applied explicit selection locally. Nothing published.':'Draft prepared in sources/import-preview.json. No public data changed.');
}
