import JSZip from 'jszip';
export const SECTIONS=[['practice','Practice sheet','Practice_Sheets'],['concept','Concept PDF','Concept_PDF'],['notes','Digital notes','Class_Notes'],['century','Century PDF','Century_PDF'],['tests','Lecture tests','Test']];
const uid=()=>crypto.randomUUID(), today=()=>new Date().toISOString().slice(0,10);
const q=(text,options,right)=>({text,options,right});
const BANK={
Percentage:[q('What is 35% of 240?',['72','84','96','104'],1),q('A number raised by 20% becomes 360. What was it?',['288','300','320','340'],1),q('A price rises 25%. By what percent must it fall to return?',['25%','20%','15%','30%'],1)],
'Profit & Loss':[q('Cost 400, sale 460. Profit percent?',['12%','15%','18%','60%'],1),q('Sale 270 at a 10% loss. Cost price?',['297','300','243','280'],1)],
'Ratio & Proportion':[q('Divide 120 in the ratio 3:5. Larger share?',['45','75','72','80'],1),q('If 4:7 = x:35, find x.',['16','20','24','28'],1)]};
export const makeItem=(name,extra={})=>({id:uid(),name,date:today(),...extra});
export const makeTopic=(name,sample)=>({id:uid(),name,items:Object.fromEntries(SECTIONS.map(([k,label])=>[k,!sample?[]:k==='tests'?[makeItem(`${name} lecture test 1`,{questions:BANK[name]})]:[makeItem(`${name} ${label.toLowerCase()}`,{sample:true,size:1024,pages:1})]]))});
export const seed=()=>Object.keys(BANK).map(n=>makeTopic(n,true));
const db=new Promise((ok,no)=>{const r=indexedDB.open('taxelea-web',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,fn)=>{const d=await db;return new Promise((ok,no)=>{const t=d.transaction('files',mode),r=fn(t.objectStore('files'));t.oncomplete=()=>ok(r.result);t.onabort=t.onerror=()=>no(t.error)})};
export const putFile=(id,blob)=>tx('readwrite',s=>s.put(blob,id));
export const getFile=id=>tx('readonly',s=>s.get(id));
export function samplePdf(title){
 const text=`BT /F1 18 Tf 50 780 Td (${title.replace(/[^\w &]/g,'')} - sample) Tj ET`;
 const objs=['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Kids[3 0 R]/Count 1>>','<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',`<</Length ${text.length}>>stream\n${text}\nendstream`,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
 let out='%PDF-1.4\n';const at=objs.map((o,i)=>{const p=out.length;out+=`${i+1} 0 obj${o}endobj\n`;return p});
 const x=out.length;out+=`xref\n0 6\n0000000000 65535 f \n${at.map(p=>String(p).padStart(10,'0')+' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
 return new Blob([out],{type:'application/pdf'});
}
function readQuiz(html){
 const s=html.search(/\[\s*\{\s*"q_no"/);if(s<0)return [];
 let depth=0,str=false;
 for(let i=s;i<html.length;i++){const c=html[i];
  if(str){if(c==='\\')i++;else if(c==='"')str=false}
  else if(c==='"')str=true;else if(c==='['||c==='{')depth++;
  else if((c===']'||c==='}')&&!--depth){try{return JSON.parse(html.slice(s,i+1)).map(x=>q(x.question_text_html,x.options.map(o=>o.text_html),x.options.findIndex(o=>o.index===x.correct_indexes?.[0]))).filter(x=>x.text&&x.right>=0)}catch{return []}}}
 return [];
}
export async function importZip(file,topics,progress){
 const next=structuredClone(topics);let added=0,skipped=0;
 for(const e of Object.values((await JSZip.loadAsync(file)).files)){
  const [,chapter,folder,name]=e.name.split('/'),section=SECTIONS.find(s=>s[2]===folder)?.[0];
  if(e.dir||!section||!name)continue;
  progress(name);
  const title=chapter.replace(/_and_/g,' & ').replace(/_/g,' ');
  let topic=next.find(t=>t.name===title);if(!topic)next.push(topic=makeTopic(title));
  const label=name.replace(/\.(pdf|html)$/i,'');
  if(topic.items[section].some(i=>i.name===label&&!i.sample))continue;
  if(section==='tests'){const questions=readQuiz(await e.async('string'));if(!questions.length){skipped++;continue}topic.items.tests.push(makeItem(label,{questions}))}
  else{if(!/\.pdf$/i.test(name))continue;const blob=new Blob([await e.async('arraybuffer')],{type:'application/pdf'}),item=makeItem(label,{size:blob.size});await putFile(item.id,blob);topic.items[section].push(item)}
  added++;
 }
 return {next,added,skipped};
}
